import { Types } from "mongoose";
import Department from "../models/Department.js";
import Role from "../models/Role.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { hashPassword } from "./authService.js";
import { writeAuditLog } from "./auditService.js";
import { assertPermissionDelegation } from "./delegationService.js";

function tenantId(req) {
  return req.user.hospitalId._id;
}

function addDepartmentScope(req, filter) {
  if (req.permissionScope === "department") {
    filter.departmentId = req.user.departmentId._id;
  }
  return filter;
}

async function findAssignableRole(req, roleId) {
  const role = await Role.findOne({
    _id: roleId,
    hospitalId: tenantId(req),
    isActive: true,
    isSystemAdmin: false
  }).populate("permissions", "key module action");
  if (!role) {
    throw ApiError.badRequest("Selected role is unavailable");
  }
  assertPermissionDelegation(req, role.permissions, role.departmentScopedModules);
  return role;
}

async function validateDepartment(req, departmentId) {
  if (!departmentId) {
    if (req.permissionScope === "department") {
      throw ApiError.forbidden("Department-scoped administrators must assign users to their department");
    }
    return null;
  }
  if (req.permissionScope === "department" && String(departmentId) !== String(req.user.departmentId._id)) {
    throw ApiError.forbidden("You cannot assign users to another department");
  }
  const department = await Department.findOne({
    _id: departmentId,
    hospitalId: tenantId(req),
    isActive: true
  }).select("_id");
  if (!department) {
    throw ApiError.badRequest("Selected department is unavailable");
  }
  return department._id;
}

export async function listUsers(req, query) {
  const filter = addDepartmentScope(req, { hospitalId: tenantId(req) });
  if (query.status) filter.status = query.status;
  if (query.departmentId) {
    if (req.permissionScope === "department" &&
        String(query.departmentId) !== String(req.user.departmentId._id)) {
      throw ApiError.forbidden("You cannot view users in another department");
    }
    filter.departmentId = query.departmentId;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { firstName: new RegExp(escaped, "i") },
      { lastName: new RegExp(escaped, "i") },
      { email: new RegExp(escaped, "i") }
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .select("-__v")
      .populate("role", "name slug")
      .populate("departmentId", "name code")
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    User.countDocuments(filter)
  ]);
  return {
    data: users,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  };
}

export async function getUser(req, userId) {
  if (!Types.ObjectId.isValid(userId)) throw ApiError.notFound("User not found");
  const filter = addDepartmentScope(req, {
    _id: userId,
    hospitalId: tenantId(req)
  });
  const user = await User.findOne(filter)
    .populate("role", "name slug")
    .populate("departmentId", "name code");
  if (!user) throw ApiError.notFound("User not found");
  return user;
}

export async function createUser(req, data) {
  const role = await findAssignableRole(req, data.roleId);
  const departmentId = await validateDepartment(req, data.departmentId);
  const user = await User.create({
    hospitalId: tenantId(req),
    departmentId,
    role: role._id,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    passwordHash: await hashPassword(data.password)
  });
  await writeAuditLog(req, {
    action: "user.create",
    entityType: "User",
    entityId: user._id,
    metadata: { email: user.email, roleId: String(role._id) }
  });
  return user;
}

export async function updateUser(req, userId, data) {
  if (!Types.ObjectId.isValid(userId)) throw ApiError.notFound("User not found");
  const user = await User.findOne(addDepartmentScope(req, {
    _id: userId,
    hospitalId: tenantId(req)
  }));
  if (!user) throw ApiError.notFound("User not found");
  if (String(user._id) === String(req.user._id) && data.status === "inactive") {
    throw ApiError.conflict("You cannot deactivate your own account");
  }

  if (data.roleId) {
    const role = await findAssignableRole(req, data.roleId);
    user.role = role._id;
  }
  if (Object.hasOwn(data, "departmentId")) {
    user.departmentId = await validateDepartment(req, data.departmentId);
  }
  for (const field of ["firstName", "lastName", "phone", "status"]) {
    if (data[field] !== undefined) user[field] = data[field];
  }

  await user.save();
  await writeAuditLog(req, {
    action: data.status === "inactive" ? "user.deactivate" : "user.update",
    entityType: "User",
    entityId: user._id,
    metadata: { changedFields: Object.keys(data) }
  });
  return user;
}

export async function deactivateUser(req, userId) {
  return updateUser(req, userId, { status: "inactive" });
}
