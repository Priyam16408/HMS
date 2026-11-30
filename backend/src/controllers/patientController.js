import {
  createPatient,
  deletePatient,
  deletePatientDocument,
  getPatientDocument,
  getPatient,
  listPatientDocuments,
  listPatientVisits,
  listPatients,
  resolvePatientDocumentPath,
  storePatientDocument,
  updatePatient
} from "../services/patientService.js";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";

export async function getPatients(req, res) {
  const result = await listPatients(req, req.validated.query);
  res.status(200).json({ success: true, data: result.data, meta: result.meta });
}

export async function getPatientById(req, res) {
  const patient = await getPatient(req, req.params.patientId);
  res.status(200).json({ success: true, data: { patient } });
}

export async function postPatient(req, res) {
  const patient = await createPatient(req, req.validated.body);
  res.status(201).json({ success: true, data: { patient } });
}

export async function patchPatient(req, res) {
  const patient = await updatePatient(req, req.params.patientId, req.validated.body);
  res.status(200).json({ success: true, data: { patient } });
}

export async function removePatient(req, res) {
  const patient = await deletePatient(req, req.params.patientId);
  res.status(200).json({ success: true, data: { patient } });
}

export async function getPatientVisits(req, res) {
  const result = await listPatientVisits(req, req.params.patientId, req.validated.query);
  res.status(200).json({ success: true, data: result.data, meta: result.meta });
}

export async function getPatientDocuments(req, res) {
  const documents = await listPatientDocuments(req, req.params.patientId);
  res.status(200).json({ success: true, data: { documents } });
}

export async function postPatientDocument(req, res) {
  const document = await storePatientDocument(req, req.params.patientId, req.file);
  res.status(201).json({ success: true, data: { document } });
}

export async function downloadPatientDocument(req, res, next) {
  const document = await getPatientDocument(req, req.params.patientId, req.params.documentId);
  const filePath = resolvePatientDocumentPath(document.storageName);
  try {
    await stat(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.status(404).json({
        success: false,
        error: { code: "DOCUMENT_FILE_NOT_FOUND", message: "Patient document file is unavailable" }
      });
    }
    throw error;
  }
  res.attachment(document.originalName);
  res.setHeader("Content-Type", document.mimeType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "private, no-store");
  const stream = createReadStream(filePath);
  stream.on("error", (error) => {
    if (res.headersSent) {
      res.destroy(error);
      return;
    }
    next(error);
  });
  stream.pipe(res);
}

export async function removePatientDocument(req, res) {
  const document = await deletePatientDocument(req, req.params.patientId, req.params.documentId);
  res.status(200).json({ success: true, data: { document } });
}
