import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import Department from "../models/Department.js";
import Hospital from "../models/Hospital.js";
import Permission from "../models/Permission.js";
import Role from "../models/Role.js";
import User from "../models/User.js";
import LoginActivity from "../models/LoginActivity.js";
import AuditLog from "../models/AuditLog.js";
import { env } from "../config/env.js";
import { PERMISSION_CATALOG } from "../constants/rbac.js";
import { ApiError } from "../utils/ApiError.js";
import { sendPasswordResetEmail } from "./mailerService.js";

const bcryptRounds = 12;
const dummyPasswordHash = bcrypt.hashSync("invalid-account-password", bcryptRounds);

function hashResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function registerHospitalAccount(data, requestInfo) {
  await Permission.bulkWrite(
    PERMISSION_CATALOG.map((permission) => ({
      updateOne: {
        filter: { key: permission.key },
        update: { $setOnInsert: permission },
        upsert: true
      }
    }))
  );
  const permissions = await Permission.find().select("_id");

  let hospital;
  try {
    hospital = await Hospital.create({
      name: data.hospitalName,
      code: data.hospitalCode
    });
    const department = await Department.create({
      hospitalId: hospital._id,
      name: "Administration",
      code: "ADMIN"
    });
    const role = await Role.create({
      hospitalId: hospital._id,
      name: "Super Admin",
      slug: "super-admin",
      description: "Initial hospital administrator with all permissions",
      permissions: permissions.map((permission) => permission._id),
      isSystemAdmin: true
    });
    const user = await User.create({
      hospitalId: hospital._id,
      departmentId: department._id,
      role: role._id,
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      phone: data.phone,
      passwordHash: await hashPassword(data.password)
    });
    await AuditLog.create({
      hospitalId: hospital._id,
      actorId: user._id,
      action: "auth.hospital_register",
      entityType: "Hospital",
      entityId: hospital._id,
      requestId: requestInfo.requestId,
      ipAddress: requestInfo.ipAddress
    });

    return { hospitalCode: hospital.code };
  } catch (error) {
    if (hospital) {
      try {
        await Promise.all([
          User.deleteMany({ hospitalId: hospital._id }),
          Role.deleteMany({ hospitalId: hospital._id }),
          Department.deleteMany({ hospitalId: hospital._id }),
          AuditLog.deleteMany({ hospitalId: hospital._id }),
          Hospital.deleteOne({ _id: hospital._id })
        ]);
      } catch (cleanupError) {
        console.error({
          message: "Failed to clean up incomplete hospital registration",
          hospitalId: String(hospital._id),
          error: cleanupError.message
        });
      }
    }
    if (error.code === 11000) {
      throw ApiError.conflict("Hospital code is already registered");
    }
    throw error;
  }
}

export async function authenticateUser({ hospitalCode, email, password }, requestInfo) {
  const hospital = await Hospital.findOne({ code: hospitalCode, isActive: true }).select("_id");
  const user = hospital
    ? await User.findOne({ hospitalId: hospital._id, email })
        .select("+passwordHash +sessionVersion")
        .populate("role", "isActive")
    : null;

  const passwordMatches = await bcrypt.compare(password, user?.passwordHash || dummyPasswordHash);
  const succeeded = Boolean(
    user &&
    user.status === "active" &&
    user.role?.isActive &&
    passwordMatches
  );

  await LoginActivity.create({
    hospitalId: hospital?._id || null,
    departmentId: user?.departmentId || null,
    userId: user?._id,
    email,
    ipAddress: requestInfo.ipAddress,
    userAgent: requestInfo.userAgent,
    succeeded
  });

  if (!succeeded) {
    throw ApiError.unauthorized("Invalid hospital code, email, or password");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = jwt.sign(
    { sv: user.sessionVersion },
    env.jwtSecret,
    { subject: user.id, expiresIn: env.jwtExpiresIn }
  );
  const decoded = jwt.decode(token);

  return {
    token,
    expiresAt: new Date(decoded.exp * 1000),
    userId: user.id
  };
}

export async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId)
    .populate("role", "name slug isSystemAdmin isActive permissions departmentScopedModules")
    .populate("hospitalId", "name code isActive")
    .populate("departmentId", "name code")
    .populate("role.permissions", "key module action");

  if (!user || user.status !== "active") {
    throw ApiError.unauthorized("Session is no longer valid");
  }
  if (!user.role?.isActive || !user.hospitalId?.isActive) {
    throw ApiError.unauthorized("Session is no longer valid");
  }
  return user;
}

export async function invalidateUserSessions(userId) {
  await User.updateOne({ _id: userId }, { $inc: { sessionVersion: 1 } });
}

export async function requestPasswordReset({ hospitalCode, email }) {
  if (!env.smtpUrl || !env.mailFrom) {
    throw new ApiError(503, "Password reset email is not configured", {
      code: "EMAIL_NOT_CONFIGURED"
    });
  }
  const hospital = await Hospital.findOne({ code: hospitalCode, isActive: true }).select("_id");
  const user = hospital
    ? await User.findOne({ hospitalId: hospital._id, email, status: "active" })
    : null;

  if (!user) {
    return;
  }

  const token = randomBytes(32).toString("base64url");
  user.resetTokenHash = hashResetToken(token);
  user.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  try {
    await sendPasswordResetEmail({ to: user.email, token });
  } catch (error) {
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;
    await user.save();
    console.error({
      message: "Password reset email delivery failed",
      userId: String(user._id),
      error: error.message
    });
  }
}

export async function resetPassword(token, password, requestInfo) {
  const passwordHash = await bcrypt.hash(password, bcryptRounds);
  const user = await User.findOneAndUpdate({
    resetTokenHash: hashResetToken(token),
    resetTokenExpiresAt: { $gt: new Date() },
    status: "active"
  }, {
    $set: { passwordHash },
    $inc: { sessionVersion: 1 },
    $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 }
  }, { new: true }).select("hospitalId");

  if (!user) {
    throw ApiError.badRequest("Password reset link is invalid or expired");
  }

  await AuditLog.create({
    hospitalId: user.hospitalId,
    actorId: user._id,
    action: "auth.password_reset",
    entityType: "User",
    entityId: user._id,
    requestId: requestInfo.requestId,
    ipAddress: requestInfo.ipAddress
  });
}

export async function hashPassword(password) {
  return bcrypt.hash(password, bcryptRounds);
}
