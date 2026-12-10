const { Server } = require("socket.io");
const socketAuth = require("../middleware/socketAuth");
const logger = require("../config/logger");

let io = null;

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

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join("workspace");
    socket.join(`user:${userId}`);
    if (socket.user.role === "admin") {
      socket.join("role:admin");
    }

    logger.info("socket_connected", {
      socketId: socket.id,
      userId,
      role: socket.user.role
    });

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

    socket.on("disconnect", (reason) => {
      logger.info("socket_disconnected", {
        socketId: socket.id,
        userId,
        reason
      });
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
