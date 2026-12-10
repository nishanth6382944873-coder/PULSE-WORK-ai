const fs = require("fs");
const path = require("path");
const winston = require("winston");
const DailyRotateFile = require("winston-daily-rotate-file");

const LOG_DIR = path.join(__dirname, "..", "logs");

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const SENSITIVE_KEYS = new Set([
  "password",
  "token",
  "pulse_token",
  "authorization",
  "cookie",
  "secret",
  "jwt_secret",
  "apikey",
  "api_key",
  "refreshtoken"
]);

/**
 * Recursively redact sensitive fields before logging.
 */
function sanitizeMeta(value, depth = 0) {
  if (depth > 4 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeMeta(item, depth + 1));
  }
  if (typeof value === "object") {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = sanitizeMeta(val, depth + 1);
      }
    }
    return out;
  }
  return value;
}

const redactFormat = winston.format((info) => {
  const sanitized = sanitizeMeta(info);
  return Object.assign(info, sanitized);
});

const logFormat = winston.format.combine(
  redactFormat(),
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const isTestSilent =
  process.env.NODE_ENV === "test" && process.env.LOG_IN_TESTS !== "true";

const winstonLogger = winston.createLogger({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  silent: isTestSilent,
  format: logFormat,
  transports: [
    new DailyRotateFile({
      filename: path.join(LOG_DIR, "combined-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "14d"
    }),
    new DailyRotateFile({
      filename: path.join(LOG_DIR, "error-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      level: "error",
      zippedArchive: true,
      maxSize: "20m",
      maxFiles: "30d"
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ],
  exceptionHandlers: [
    new DailyRotateFile({
      filename: path.join(LOG_DIR, "exceptions-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      maxFiles: "30d"
    })
  ],
  rejectionHandlers: [
    new DailyRotateFile({
      filename: path.join(LOG_DIR, "rejections-%DATE%.log"),
      datePattern: "YYYY-MM-DD",
      maxFiles: "30d"
    })
  ]
});

const logger = {
  LOG_DIR,
  winstonLogger,
  sanitizeMeta,
  http: (message, meta = {}) => winstonLogger.http(message, sanitizeMeta(meta)),
  info: (message, meta = {}) => winstonLogger.info(message, sanitizeMeta(meta)),
  warn: (message, meta = {}) => winstonLogger.warn(message, sanitizeMeta(meta)),
  error: (message, meta = {}) => winstonLogger.error(message, sanitizeMeta(meta)),
  security: (event, meta = {}) =>
    winstonLogger.warn(event, { securityEvent: true, ...sanitizeMeta(meta) })
};

module.exports = logger;
