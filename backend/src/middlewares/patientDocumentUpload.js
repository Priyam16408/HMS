import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

export const patientDocumentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 0 },
  fileFilter(req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      return callback(ApiError.badRequest("Only PDF, JPEG, and PNG documents are allowed"));
    }
    callback(null, true);
  }
});
