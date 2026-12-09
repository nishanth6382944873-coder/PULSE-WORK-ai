const jwt = require("jsonwebtoken");
const User = require("../models/user");

function getJwtSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured in .env");
  }
  return process.env.JWT_SECRET;
}

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const headerToken = match ? match[1].trim() : "";
    const cookieToken = req.cookies?.pulse_token ? String(req.cookies.pulse_token).trim() : "";
    const token = headerToken || cookieToken;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, token missing"
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, user no longer exists"
      });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Not authorized, invalid or expired token"
    });
  }
};

const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "Access denied: insufficient permissions"
    });
  }
  next();
};

module.exports = { protect, authorize, getJwtSecret };
