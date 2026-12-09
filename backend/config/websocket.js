const { WebSocketServer, WebSocket } = require("ws");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { getJwtSecret } = require("../middleware/authmiddleware");

let wss = null;

function broadcast(payload) {
  if (!wss) return;
  const serialized = JSON.stringify(payload);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  }
}

function broadcastPresence() {
  if (!wss) return;
  const uniqueUsers = new Map();
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN && client.user) {
      uniqueUsers.set(client.user.id, client.user);
    }
  }
  broadcast({
    type: "presence",
    onlineCount: uniqueUsers.size,
    users: Array.from(uniqueUsers.values())
  });
}

function broadcastActivity(action, message, actor) {
  broadcast({
    type: "activity",
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    action,
    message,
    actor: actor || "System",
    createdAt: new Date().toISOString()
  });
}

function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", async (ws, req) => {
    try {
      const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
      const token = (requestUrl.searchParams.get("token") || "").trim();
      if (!token) {
        ws.close(4001, "Authentication token missing");
        return;
      }

      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.id);
      if (!user) {
        ws.close(4001, "User no longer exists");
        return;
      }

      ws.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role
      };
      ws.isAlive = true;

      ws.on("pong", () => {
        ws.isAlive = true;
      });

      ws.send(
        JSON.stringify({
          type: "connected",
          user: ws.user,
          createdAt: new Date().toISOString()
        })
      );
      broadcastPresence();

      ws.on("message", (rawData) => {
        try {
          const data = JSON.parse(rawData.toString());
          if (data?.type === "chat" && typeof data.text === "string") {
            const text = data.text.trim().slice(0, 1000);
            if (!text) return;
            broadcast({
              type: "chat",
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              text,
              sender: ws.user,
              createdAt: new Date().toISOString()
            });
          }
        } catch {
          // Ignore malformed JSON frames
        }
      });

      ws.on("close", () => {
        broadcastPresence();
      });
    } catch {
      ws.close(4001, "Invalid or expired token");
    }
  });

  const heartbeat = setInterval(() => {
    if (!wss) return;
    for (const client of wss.clients) {
      if (!client.isAlive) {
        client.terminate();
        continue;
      }
      client.isAlive = false;
      client.ping();
    }
  }, 30000);

  wss.on("close", () => {
    clearInterval(heartbeat);
  });

  return wss;
}

module.exports = { initWebSocket, broadcastActivity };
