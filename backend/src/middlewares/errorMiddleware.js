import { HTTP_STATUS } from "../constants/httpStatus.js";

export function notFound(req, res, next) {
  res.status(HTTP_STATUS.NOT_FOUND).json({
    success: false,
    error: {
      code: "NOT_FOUND",
      message: `Route not found: ${req.method} ${req.originalUrl}`
    }
  });
}

export function errorHandler(error, req, res, next) {
  const status =
    error.statusCode ||
    (error.name === "MulterError" && error.code === "LIMIT_FILE_SIZE" ? HTTP_STATUS.PAYLOAD_TOO_LARGE :
    error.name === "MulterError" ? HTTP_STATUS.BAD_REQUEST :
    (error.code === 11000 ? HTTP_STATUS.CONFLICT :
      error.name === "ValidationError" ? HTTP_STATUS.UNPROCESSABLE :
        error.name === "CastError" ? HTTP_STATUS.BAD_REQUEST :
          error.status === HTTP_STATUS.BAD_REQUEST ? HTTP_STATUS.BAD_REQUEST : HTTP_STATUS.INTERNAL_SERVER));

  if (status >= HTTP_STATUS.INTERNAL_SERVER && process.env.NODE_ENV !== "test") {
    console.error({
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl,
      status,
      message: error.message,
      stack: error.stack
    });
  }

  res.status(status).json({
    success: false,
    error: {
      code: error.name === "MulterError" ? "UPLOAD_ERROR" :
        error.code === 11000 ? "DUPLICATE_RESOURCE" : error.code || error.name || "INTERNAL_SERVER_ERROR",
      message: status === HTTP_STATUS.INTERNAL_SERVER ? "An unexpected server error occurred" :
        error.name === "MulterError" ? "Unable to process uploaded file" : error.message,
      details: error.details
    }
  });
}
