process.env.NODE_ENV = "test";

const fs = require("fs");
const path = require("path");
const EventEmitter = require("events");
const logger = require("../config/logger");
const { requestLogger } = require("../middleware/loggingmiddleware");

describe("Winston Security Logging & Request Logger", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("sanitizeMeta redacts sensitive keys recursively", () => {
    const sanitized = logger.sanitizeMeta({
      userId: "123",
      password: "super-secret-password",
      headers: {
        authorization: "Bearer abc.def.ghi",
        cookie: "pulse_token=xyz"
      },
      nested: [{ token: "secret-token", ok: true }]
    });

    expect(sanitized.userId).toBe("123");
    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.headers.authorization).toBe("[REDACTED]");
    expect(sanitized.headers.cookie).toBe("[REDACTED]");
    expect(sanitized.nested[0].token).toBe("[REDACTED]");
    expect(sanitized.nested[0].ok).toBe(true);
  });

  test("requestLogger sets X-Request-Id and logs http vs security events", () => {
    const httpSpy = jest.spyOn(logger, "http");
    const securitySpy = jest.spyOn(logger, "security");

    const runMiddleware = (statusCode) => {
      const req = {
        method: "GET",
        originalUrl: "/api/test",
        headers: {},
        ip: "127.0.0.1",
        user: { id: "u1" }
      };
      const res = new EventEmitter();
      res.statusCode = statusCode;
      res.headers = {};
      res.setHeader = (k, v) => {
        res.headers[k] = v;
      };
      const next = jest.fn();

      requestLogger(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(res.headers["X-Request-Id"]).toBeTruthy();
      res.emit("finish");
    };

    runMiddleware(200);
    expect(httpSpy).toHaveBeenCalledWith(
      "http_request",
      expect.objectContaining({ statusCode: 200, path: "/api/test", userId: "u1" })
    );

    runMiddleware(401);
    expect(securitySpy).toHaveBeenCalledWith(
      "http_security_event",
      expect.objectContaining({ statusCode: 401, path: "/api/test" })
    );
  });

  test("LOG_DIR points to backend/logs and Winston logger has DailyRotateFile transports", () => {
    expect(path.basename(logger.LOG_DIR)).toBe("logs");
    expect(fs.existsSync(logger.LOG_DIR)).toBe(true);
    expect(logger.winstonLogger.transports.length).toBeGreaterThanOrEqual(3);
  });
});
