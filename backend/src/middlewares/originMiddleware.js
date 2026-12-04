import { HTTP_STATUS } from "../constants/httpStatus.js";
import { env } from "../config/env.js";

const stateChangingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const viteDevPorts = new Set(Array.from({ length: 21 }, (_, index) => String(5173 + index)));
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isTrustedOrigin(origin) {
  const configuredOrigin = new URL(env.frontendUrl).origin;
  if (origin === configuredOrigin) {
    return true;
  }

  if (env.nodeEnv !== "development" || !origin) {
    return false;
  }

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.protocol === "http:" &&
      localHosts.has(parsedOrigin.hostname) &&
      viteDevPorts.has(parsedOrigin.port) &&
      parsedOrigin.origin === origin;
  } catch {
    return false;
  }
}

export function requireTrustedOrigin(req, res, next) {
  if (!stateChangingMethods.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (!isTrustedOrigin(origin)) {
    return res.status(HTTP_STATUS.FORBIDDEN).json({
      success: false,
      error: { code: "UNTRUSTED_ORIGIN", message: "Request origin is not allowed" }
    });
  }

  next();
}
