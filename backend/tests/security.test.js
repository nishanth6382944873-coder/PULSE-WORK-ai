process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-for-jest";
process.env.CLIENT_URL = "https://pulse-work-ai-nine.vercel.app";

const request = require("supertest");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const logger = require("../utils/logger");
const { app } = require("../server");

describe("Backend Security & Auth Middleware", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("GET /api/health returns 200 with helmet & X-Request-Id headers", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.headers["x-request-id"]).toBeTruthy();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });

  test("CORS allows configured origin and blocks disallowed origin with 403", async () => {
    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "https://pulse-work-ai-nine.vercel.app");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "https://pulse-work-ai-nine.vercel.app"
    );

    const securitySpy = jest.spyOn(logger, "security");
    const blocked = await request(app)
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(blocked.status).toBe(403);
    expect(blocked.body.message).toBe("Not allowed by CORS");
    expect(securitySpy).toHaveBeenCalledWith(
      "cors_rejected",
      expect.objectContaining({ origin: "https://evil.example.com" })
    );
  });

  test("Protected routes reject missing or invalid JWT with 401 and log security event", async () => {
    const securitySpy = jest.spyOn(logger, "security");

    const missing = await request(app).get("/api/projects");
    expect(missing.status).toBe(401);
    expect(missing.body.success).toBe(false);

    const invalid = await request(app)
      .get("/api/projects")
      .set("Authorization", "Bearer not-a-valid-jwt");
    expect(invalid.status).toBe(401);
    expect(securitySpy).toHaveBeenCalledWith(
      "http_security_event",
      expect.objectContaining({ statusCode: 401, path: "/api/projects" })
    );
  });

  test("GET /api/auth/me succeeds with valid JWT", async () => {
    const mockUser = {
      _id: "507f1f77bcf86cd799439011",
      name: "Test User",
      email: "user@example.org",
      role: "member"
    };
    jest.spyOn(User, "findById").mockResolvedValue(mockUser);

    const token = jwt.sign(
      { id: mockUser._id, email: mockUser.email, role: mockUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.user.email).toBe("user@example.org");
  });

  test("Admin-only route returns 403 for non-admin users", async () => {
    const memberUser = {
      _id: "507f1f77bcf86cd799439012",
      name: "Member User",
      email: "member@example.org",
      role: "member"
    };
    jest.spyOn(User, "findById").mockResolvedValue(memberUser);

    const token = jwt.sign(
      { id: memberUser._id, email: memberUser.email, role: memberUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const res = await request(app)
      .delete("/api/users/507f1f77bcf86cd799439099")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });
});
