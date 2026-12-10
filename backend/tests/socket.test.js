process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-for-jest";

const http = require("http");
const jwt = require("jsonwebtoken");
const { io: Client } = require("socket.io-client");
const User = require("../models/user");
const logger = require("../utils/logger");
const { initSocket } = require("../config/socket");

describe("Socket.IO Authentication & Workspace Events", () => {
  let server;
  let ioServer;
  let baseUrl;

  beforeAll((done) => {
    server = http.createServer();
    ioServer = initSocket(server, ["http://localhost:5173"]);
    server.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      done();
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll((done) => {
    if (ioServer) {
      ioServer.close(() => {
        if (server.listening) {
          server.close(done);
        } else {
          done();
        }
      });
    } else if (server.listening) {
      server.close(done);
    } else {
      done();
    }
  });

  test("rejects connection without JWT and logs socket_auth_failed", (done) => {
    const securitySpy = jest.spyOn(logger, "security");
    const client = Client(baseUrl, {
      transports: ["websocket"],
      reconnection: false
    });

    client.on("connect_error", (err) => {
      expect(err.message).toBe("Authentication token missing");
      expect(securitySpy).toHaveBeenCalledWith(
        "socket_auth_failed",
        expect.objectContaining({ reason: "missing_token" })
      );
      client.close();
      done();
    });
  });

  test("rejects connection with invalid JWT", (done) => {
    const client = Client(baseUrl, {
      transports: ["websocket"],
      reconnection: false,
      auth: { token: "invalid.jwt.token" }
    });

    client.on("connect_error", (err) => {
      expect(err.message).toBe("Invalid or expired token");
      client.close();
      done();
    });
  });

  test("accepts valid JWT, emits socket:ready, and broadcasts chat:message", (done) => {
    const mockUser = {
      _id: "507f1f77bcf86cd799439055",
      name: "Socket Tester",
      email: "socket@example.org",
      role: "member"
    };
    jest.spyOn(User, "findById").mockResolvedValue(mockUser);

    const token = jwt.sign(
      { id: mockUser._id, email: mockUser.email, role: mockUser.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const client = Client(baseUrl, {
      transports: ["websocket"],
      reconnection: false,
      auth: { token }
    });

    client.on("socket:ready", (payload) => {
      expect(payload.user.id).toBe(mockUser._id);
      expect(payload.user.email).toBe(mockUser.email);
      client.emit("chat:send", { text: "  Hello secure socket!  " });
    });

    client.on("chat:message", (msg) => {
      expect(msg.text).toBe("Hello secure socket!");
      expect(msg.sender.id).toBe(mockUser._id);
      client.close();
      done();
    });

    client.on("connect_error", (err) => {
      client.close();
      done(err);
    });
  });
});
