const crypto = require("crypto");
const logger = require("../utils/logger");

/**
 * Express middleware that attaches a request ID and logs HTTP & security events.
 */
const requestLogger = (req, res, next) => {
  const start = process.hrtime.bigint();
  const requestId = req.headers["x-request-id"] || crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const meta = {
      requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
      ip: req.ip || req.socket?.remoteAddress || "unknown",
      userId: req.user?._id?.toString() || req.user?.id || undefined
    };

    if (res.statusCode === 401 || res.statusCode === 403 || res.statusCode === 429) {
      logger.security("http_security_event", meta);
    } else if (res.statusCode >= 500) {
      logger.error("http_request_error", meta);
    } else if (res.statusCode >= 400) {
      logger.warn("http_client_error", meta);
    } else {
      logger.http("http_request", meta);
    }
  });

  next();
};

module.exports = { requestLogger };
