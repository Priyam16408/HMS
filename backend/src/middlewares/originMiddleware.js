import { HTTP_STATUS } from "../constants/httpStatus.js";
import { env } from "../config/env.js";

const stateChangingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requireTrustedOrigin(req, res, next) {
  if (!stateChangingMethods.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (origin !== new URL(env.frontendUrl).origin) {
    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      error: { code: "UNTRUSTED_ORIGIN", message: "Request origin is not allowed" }
    });
  }

  next();
}
