import { Types } from "mongoose";
import Department from "../models/Department.js";
import Permission from "../models/Permission.js";
import Role from "../models/Role.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { writeAuditLog } from "./auditService.js";
import { assertPermissionDelegation } from "./delegationService.js";

function hospitalId(req) {
  return req.user.hospitalId._id;
}

async function validatePermissions(permissionIds) {
  const distinctIds = [...new Set(permissionIds)];
  const permissions = await Permission.find({ _id: { $in: distinctIds } }).select("_id key module");
  if (permissions.length !== distinctIds.length) {
    throw ApiError.badRequest("One or more selected permissions are unavailable");
  }
  return { ids: distinctIds, documents: permissions };
}

function validateDepartmentModules(modules, permissions) {
  const grantedModules = new Set(permissions.map((permission) => permission.module));
  if (modules.some((module) => !grantedModules.has(module))) {
    throw ApiError.badRequest("Department scope can only be set for modules granted to the role");
  }
}

function makeSlug(value) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function listRoles(req) {
  const roles = await Role.find({ hospitalId: hospitalId(req) })
    .populate("permissions", "key module action description")
    .sort({ name: 1 });
  return roles;
}

export async function listPermissions() {
  return Permission.find().sort({ module: 1, action: 1 });
}

export async function createRole(req, data) {
  const { ids, documents } = await validatePermissions(data.permissions);
  validateDepartmentModules(data.departmentScopedModules, documents);
  assertPermissionDelegation(req, documents, data.departmentScopedModules);
  const role = await Role.create({
    hospitalId: hospitalId(req),
    name: data.name,
    slug: makeSlug(data.name),
    description: data.description,
    permissions: ids,
    departmentScopedModules: data.departmentScopedModules
  });
  await writeAuditLog(req, {
    action: "role.create",
    entityType: "Role",
    entityId: role._id,
    metadata: { name: role.name, permissionCount: ids.length }
  });
  return role.populate("permissions", "key module action description");
}

export async function updateRole(req, roleId, data) {
  if (!Types.ObjectId.isValid(roleId)) throw ApiError.notFound("Role not found");
  const role = await Role.findOne({
    _id: roleId,
    hospitalId: hospitalId(req),
    isSystemAdmin: false
  });
  if (!role) throw ApiError.notFound("Role not found");

  if (data.isActive === false) {
    const assignedUsers = await User.exists({ hospitalId: hospitalId(req), role: role._id, status: "active" });
    if (assignedUsers) {
      throw ApiError.conflict("Role cannot be disabled while active users are assigned");
    }
  }

  let permissionDocuments;
  if (data.permissions) {
    const validated = await validatePermissions(data.permissions);
    role.permissions = validated.ids;
    permissionDocuments = validated.documents;
  } else {
    permissionDocuments = await Permission.find({ _id: { $in: role.permissions } }).select("key module");
  }

  const departmentScopedModules = data.departmentScopedModules ?? role.departmentScopedModules;
  validateDepartmentModules(departmentScopedModules, permissionDocuments);
  if (data.departmentScopedModules) {
    role.departmentScopedModules = data.departmentScopedModules;
  }
  assertPermissionDelegation(req, permissionDocuments, departmentScopedModules);
  if (data.name) {
    role.name = data.name;
    role.slug = makeSlug(data.name);
  }
  if (data.description !== undefined) role.description = data.description;
  if (data.isActive !== undefined) role.isActive = data.isActive;

  await role.save();
  await writeAuditLog(req, {
    action: "role.update",
    entityType: "Role",
    entityId: role._id,
    metadata: { changedFields: Object.keys(data) }
  });
  return role.populate("permissions", "key module action description");
}

export async function listDepartments(req) {
  const filter = { hospitalId: hospitalId(req), isActive: true };
  if (req.permissionScope === "department") {
    if (!req.user.departmentId) throw ApiError.forbidden("No department is assigned to this account");
    filter._id = req.user.departmentId._id;
  }
  return Department.find(filter).sort({ name: 1 });
}
