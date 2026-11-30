import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import Hospital from "../models/Hospital.js";
import User from "../models/User.js";
import LoginActivity from "../models/LoginActivity.js";
import AuditLog from "../models/AuditLog.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { sendPasswordResetEmail } from "./mailerService.js";

const bcryptRounds = 12;
const dummyPasswordHash = bcrypt.hashSync("invalid-account-password", bcryptRounds);

function hashResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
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
    .populate("role", "name slug isSystemAdmin permissions departmentScopedModules")
    .populate("hospitalId", "name code")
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
