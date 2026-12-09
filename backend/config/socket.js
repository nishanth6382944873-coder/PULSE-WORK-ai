const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { getJwtSecret } = require("../middleware/authmiddleware");

let io = null;

function parseCookies(cookieHeader = "") {
  const cookies = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function broadcastPresence() {
  if (!io) return;
  const uniqueUsers = new Map();
  for (const [, socket] of io.sockets.sockets) {
    if (socket.user) {
      uniqueUsers.set(socket.user.id, socket.user);
    }
  }
  io.to("workspace").emit("presence:update", {
    onlineCount: uniqueUsers.size,
    users: Array.from(uniqueUsers.values())
  });
}

function initSocket(server, allowedOrigins = ["http://localhost:5173"]) {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true
    }
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || "");
      const cookieToken = cookies.pulse_token;
      const authToken = socket.handshake.auth?.token;
      const token = (cookieToken || authToken || "").trim();

      if (!token) {
        return next(new Error("Authentication token missing"));
      }

      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id);
      if (!user) {
        return next(new Error("User no longer exists"));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      };
      next();
    } catch {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join("workspace");
    socket.join(`user:${userId}`);
    if (socket.user.role === "admin") {
      socket.join("role:admin");
    }

    socket.emit("socket:ready", {
      user: socket.user,
      createdAt: new Date().toISOString()
    });
    broadcastPresence();

    socket.on("chat:send", (payload) => {
      const text = typeof payload?.text === "string" ? payload.text.trim().slice(0, 1000) : "";
      if (!text) return;
      io.to("workspace").emit("chat:message", {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text,
        sender: socket.user,
        createdAt: new Date().toISOString()
      });
    });

    socket.on("disconnect", () => {
      broadcastPresence();
    });
  });

  return io;
}

function getIO() {
  return io;
}

/**
 * Emit a notification event to specific user IDs (excluding the actor) without duplicates.
 */
function emitNotificationToUsers(recipientIds, actorId, eventName, payload) {
  if (!io) return;
  const actorStr = actorId ? actorId.toString() : "";
  const uniqueTargetUsers = new Set(
    (recipientIds || [])
      .map((id) => id?.toString())
      .filter((id) => id && id !== actorStr)
  );

  for (const uid of uniqueTargetUsers) {
    io.to(`user:${uid}`).emit(eventName, payload);
  }
}

function emitWorkspaceActivity(activity) {
  if (!io) return;
  io.to("workspace").emit("activity:new", activity);
}

module.exports = {
  initSocket,
  getIO,
  emitNotificationToUsers,
  emitWorkspaceActivity
};
