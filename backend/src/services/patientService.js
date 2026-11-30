import { Types } from "mongoose";
import Department from "../models/Department.js";
import Patient from "../models/Patient.js";
import PatientVisit from "../models/PatientVisit.js";
import PatientDocument from "../models/PatientDocument.js";
import Sequence from "../models/Sequence.js";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { createStorageName, inspectDocument, sanitizeOriginalName } from "../utils/documentFile.js";
import { formatUHID, getPatientSequenceKey } from "../utils/patientIdentifiers.js";
import { writeAuditLog } from "./auditService.js";

function hospital(req) {
  return req.user.hospitalId;
}

function departmentScope(req) {
  if (req.permissionScope !== "department") return null;
  if (!req.user.departmentId) throw ApiError.forbidden("No department is assigned to this account");
  return req.user.departmentId._id;
}

function patientFilter(req, additional = {}) {
  const filter = {
    hospitalId: hospital(req)._id,
    deletedAt: null,
    ...additional
  };
  const departmentId = departmentScope(req);
  if (departmentId) filter.departmentIds = departmentId;
  return filter;
}

async function validateDepartment(req, requestedDepartmentId) {
  const scopedDepartment = departmentScope(req);
  if (scopedDepartment) {
    if (requestedDepartmentId && String(requestedDepartmentId) !== String(scopedDepartment)) {
      throw ApiError.forbidden("You cannot register a patient to another department");
    }
    return scopedDepartment;
  }

  if (!requestedDepartmentId) return null;
  const department = await Department.findOne({
    _id: requestedDepartmentId,
    hospitalId: hospital(req)._id,
    isActive: true
  }).select("_id");
  if (!department) throw ApiError.badRequest("Selected department is unavailable");
  return department._id;
}

async function nextPatientSequence(key) {
  try {
    const sequence = await Sequence.findOneAndUpdate(
      { key },
      { $inc: { value: 1 }, $setOnInsert: { key } },
      { new: true, upsert: true }
    );
    return sequence.value;
  } catch (error) {
    if (error.code !== 11000) throw error;
    const sequence = await Sequence.findOneAndUpdate(
      { key },
      { $inc: { value: 1 } },
      { new: true }
    );
    if (!sequence) throw error;
    return sequence.value;
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function patientResponse(query) {
  return query
    .populate("departmentIds", "name code")
    .populate("createdBy", "firstName lastName")
    .populate("updatedBy", "firstName lastName");
}

export async function listPatients(req, query) {
  const filter = patientFilter(req);
  if (query.sexAtBirth) filter.sexAtBirth = query.sexAtBirth;
  if (query.bloodGroup) filter.bloodGroup = query.bloodGroup;
  if (query.createdFrom || query.createdTo) {
    filter.createdAt = {};
    if (query.createdFrom) filter.createdAt.$gte = new Date(`${query.createdFrom}T00:00:00.000Z`);
    if (query.createdTo) filter.createdAt.$lte = new Date(`${query.createdTo}T23:59:59.999Z`);
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [
      { uhid: pattern },
      { firstName: pattern },
      { lastName: pattern },
      { preferredName: pattern },
      { phone: pattern },
      { alternatePhone: pattern },
      { email: pattern }
    ];
  }

  const [patients, total] = await Promise.all([
    patientResponse(Patient.find(filter))
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Patient.countDocuments(filter)
  ]);
  return {
    data: patients,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

export async function getPatient(req, patientId) {
  if (!Types.ObjectId.isValid(patientId)) throw ApiError.notFound("Patient not found");
  const patient = await patientResponse(Patient.findOne(patientFilter(req, { _id: patientId })));
  if (!patient) throw ApiError.notFound("Patient not found");
  return patient;
}

export async function createPatient(req, data) {
  const assignedDepartment = await validateDepartment(req, data.departmentId);
  const now = new Date();
  const sequenceKey = getPatientSequenceKey(hospital(req)._id, now);
  const sequence = await nextPatientSequence(sequenceKey);
  const uhid = formatUHID(hospital(req).code, now, sequence);
  const { departmentId: _departmentId, ...patientData } = data;
  const patient = await Patient.create({
    ...patientData,
    hospitalId: hospital(req)._id,
    departmentIds: assignedDepartment ? [assignedDepartment] : [],
    uhid,
    createdBy: req.user._id,
    updatedBy: req.user._id
  });

  await writeAuditLog(req, {
    action: "patient.create",
    entityType: "Patient",
    entityId: patient._id,
    metadata: { uhid: patient.uhid }
  });
  return patientResponse(Patient.findById(patient._id));
}

export async function updatePatient(req, patientId, data) {
  if (!Types.ObjectId.isValid(patientId)) throw ApiError.notFound("Patient not found");
  const patient = await Patient.findOne(patientFilter(req, { _id: patientId }));
  if (!patient) throw ApiError.notFound("Patient not found");

  for (const [field, value] of Object.entries(data)) {
    patient[field] = value;
  }
  patient.updatedBy = req.user._id;
  await patient.save();
  await writeAuditLog(req, {
    action: "patient.update",
    entityType: "Patient",
    entityId: patient._id,
    metadata: { changedFields: Object.keys(data) }
  });
  return patientResponse(Patient.findById(patient._id));
}

export async function deletePatient(req, patientId) {
  if (!Types.ObjectId.isValid(patientId)) throw ApiError.notFound("Patient not found");
  const patient = await Patient.findOneAndUpdate(
    patientFilter(req, { _id: patientId }),
    {
      $set: {
        deletedAt: new Date(),
        deletedBy: req.user._id,
        updatedBy: req.user._id
      }
    },
    { new: true }
  );
  if (!patient) throw ApiError.notFound("Patient not found");

  await writeAuditLog(req, {
    action: "patient.soft_delete",
    entityType: "Patient",
    entityId: patient._id,
    metadata: { uhid: patient.uhid }
  });
  return { id: patient._id, uhid: patient.uhid, deletedAt: patient.deletedAt };
}

export async function listPatientVisits(req, patientId, query) {
  if (!Types.ObjectId.isValid(patientId)) throw ApiError.notFound("Patient not found");
  const patient = await Patient.exists(patientFilter(req, { _id: patientId }));
  if (!patient) throw ApiError.notFound("Patient not found");

  const filter = { hospitalId: hospital(req)._id, patientId };
  const departmentId = departmentScope(req);
  if (departmentId) filter.departmentId = departmentId;
  const [visits, total] = await Promise.all([
    PatientVisit.find(filter)
      .populate("departmentId", "name code")
      .sort({ startedAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    PatientVisit.countDocuments(filter)
  ]);
  return {
    data: visits,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

export async function listPatientDocuments(req, patientId) {
  await getPatient(req, patientId);
  return PatientDocument.find({
    hospitalId: hospital(req)._id,
    patientId,
    deletedAt: null
  })
    .select("originalName mimeType size uploadedBy createdAt")
    .populate("uploadedBy", "firstName lastName")
    .sort({ createdAt: -1 });
}

export async function storePatientDocument(req, patientId, file) {
  if (!file) throw ApiError.badRequest("Select a document to upload");
  const patient = await getPatient(req, patientId);
  const signature = inspectDocument(file.buffer);
  if (!signature || signature.mimeType !== file.mimetype) {
    throw ApiError.badRequest("The file content does not match an allowed document type");
  }

  const storageName = createStorageName(signature.extension);
  const directory = path.resolve(env.uploadDir);
  const filePath = path.join(directory, storageName);
  await mkdir(directory, { recursive: true });
  await writeFile(filePath, file.buffer, { flag: "wx", mode: 0o600 });

  let document;
  try {
    document = await PatientDocument.create({
      hospitalId: hospital(req)._id,
      patientId: patient._id,
      originalName: sanitizeOriginalName(file.originalname),
      storageName,
      mimeType: signature.mimeType,
      size: file.size,
      uploadedBy: req.user._id
    });
  } catch (error) {
    await unlink(filePath).catch((cleanupError) => {
      if (cleanupError.code !== "ENOENT") throw cleanupError;
    });
    throw error;
  }

  await writeAuditLog(req, {
    action: "patient.document_upload",
    entityType: "PatientDocument",
    entityId: document._id,
    metadata: { patientUhid: patient.uhid, mimeType: document.mimeType, size: document.size }
  });
  return PatientDocument.findById(document._id)
    .select("originalName mimeType size uploadedBy createdAt")
    .populate("uploadedBy", "firstName lastName");
}

export async function getPatientDocument(req, patientId, documentId) {
  if (!Types.ObjectId.isValid(documentId)) throw ApiError.notFound("Patient document not found");
  const patient = await getPatient(req, patientId);
  const document = await PatientDocument.findOne({
    _id: documentId,
    hospitalId: hospital(req)._id,
    patientId: patient._id,
    deletedAt: null
  }).select("+storageName originalName mimeType size");
  if (!document) throw ApiError.notFound("Patient document not found");
  return document;
}

export async function deletePatientDocument(req, patientId, documentId) {
  const document = await getPatientDocument(req, patientId, documentId);
  document.deletedAt = new Date();
  document.deletedBy = req.user._id;
  await document.save();
  await writeAuditLog(req, {
    action: "patient.document_soft_delete",
    entityType: "PatientDocument",
    entityId: document._id
  });
  return { id: document._id, deletedAt: document.deletedAt };
}

export function resolvePatientDocumentPath(storageName) {
  return path.join(path.resolve(env.uploadDir), path.basename(storageName));
}
