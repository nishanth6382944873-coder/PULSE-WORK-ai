const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { getJwtSecret } = require("./authmiddleware");
const logger = require("../config/logger");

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

/**
 * Socket.IO JWT authentication middleware.
 */
const socketAuth = async (socket, next) => {
  try {
    const cookies = parseCookies(socket.handshake.headers?.cookie || "");
    const cookieToken = cookies.pulse_token || cookies.token;
    const authToken = socket.handshake.auth?.token;
    const headerAuth = socket.handshake.headers?.authorization || "";
    const headerMatch = headerAuth.match(/^Bearer\s+(.+)$/i);
    const headerToken = headerMatch ? headerMatch[1].trim() : "";
    const token = (cookieToken || authToken || headerToken || "").trim();

    if (!token) {
      logger.security("socket_auth_failed", {
        reason: "missing_token",
        ip: socket.handshake.address
      });
      return next(new Error("Authentication token missing"));
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id);
    if (!user) {
      logger.security("socket_auth_failed", {
        reason: "user_not_found",
        userId: decoded.id,
        ip: socket.handshake.address
      });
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
    logger.security("socket_auth_failed", {
      reason: "invalid_or_expired_token",
      ip: socket.handshake.address
    });
    next(new Error("Invalid or expired token"));
  }
};

module.exports = socketAuth;
