const logger = require("../utils/logger");

// 404 handler for unmatched API routes
const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
};

// Centralized Express error handler
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  const isCorsError = err.message === "Not allowed by CORS";
  const statusCode = isCorsError
    ? 403
    : res.statusCode && res.statusCode !== 200
      ? res.statusCode
      : 500;

  if (isCorsError) {
    logger.security("cors_rejected", {
      requestId: req.requestId,
      origin: req.headers.origin,
      path: req.originalUrl || req.url
    });
  } else if (statusCode >= 500) {
    logger.error("unhandled_error", {
      requestId: req.requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      error: err.message
    });
  }

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error"
  });
};

module.exports = { notFound, errorHandler };
