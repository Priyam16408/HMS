import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HTTP_STATUS } from "../constants/httpStatus.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";

export async function authenticate(req, res, next) {
  const token = req.cookies?.hms_token;
  if (!token) {
    return next(ApiError.unauthorized());
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    res.clearCookie("hms_token", {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: "strict",
      path: "/api"
    });
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Session is invalid or expired" }
    });
  }

  if (typeof payload !== "object" || typeof payload.sub !== "string") {
    return next(ApiError.unauthorized("Session is invalid or expired"));
  }

  const user = await User.findById(payload.sub)
      .select("+sessionVersion")
      .populate("role", "name slug isSystemAdmin isActive permissions")
      .populate("hospitalId", "name code isActive")
      .populate("departmentId", "name code isActive")
      .populate("role.permissions", "key module action");

  if (
    !user ||
    user.status !== "active" ||
    !user.role?.isActive ||
    !user.hospitalId?.isActive ||
    user.sessionVersion !== payload.sv
  ) {
    res.clearCookie("hms_token", {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: "strict",
      path: "/api"
    });
    return res.status(HTTP_STATUS.UNAUTHORIZED).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Session is invalid or expired" }
    });
  }

  req.user = user;
  next();
}
