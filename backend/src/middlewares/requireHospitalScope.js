import { ApiError } from "../utils/ApiError.js";

export function requireHospitalScope(req, res, next) {
  if (req.permissionScope !== "hospital") {
    return next(ApiError.forbidden("This operation requires hospital-wide access"));
  }
  next();
}
