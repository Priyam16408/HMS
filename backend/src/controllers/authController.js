import {
  authenticateUser,
  getAuthenticatedUser,
  invalidateUserSessions,
  registerHospitalAccount,
  requestPasswordReset,
  resetPassword
} from "../services/authService.js";
import { clearAuthCookie, setAuthCookie } from "../utils/authCookie.js";

export async function registerHospital(req, res) {
  const result = await registerHospitalAccount(req.validated.body, {
    requestId: req.requestId,
    ipAddress: req.ip
  });
  res.status(201).json({
    success: true,
    data: {
      message: "Hospital registered successfully. Sign in with your hospital code and administrator account.",
      hospitalCode: result.hospitalCode
    }
  });
}

export async function login(req, res) {
  const session = await authenticateUser(req.validated.body, {
    ipAddress: req.ip,
    userAgent: req.get("user-agent")
  });
  setAuthCookie(res, session.token, session.expiresAt);
  const user = await getAuthenticatedUser(session.userId);
  res.status(200).json({ success: true, data: { user } });
}

export async function logout(req, res) {
  await invalidateUserSessions(req.user._id);
  clearAuthCookie(res);
  res.status(200).json({ success: true, data: { message: "Logged out successfully" } });
}

export async function getMe(req, res) {
  const user = await getAuthenticatedUser(req.user._id);
  res.status(200).json({ success: true, data: { user } });
}

export async function forgotPassword(req, res) {
  await requestPasswordReset(req.validated.body);
  res.status(202).json({
    success: true,
    data: { message: "If the account exists, password reset instructions will be sent" }
  });
}

export async function performPasswordReset(req, res) {
  await resetPassword(req.validated.body.token, req.validated.body.password, {
    requestId: req.requestId,
    ipAddress: req.ip
  });
  res.status(200).json({
    success: true,
    data: { message: "Password reset successfully. Please sign in again." }
  });
}
