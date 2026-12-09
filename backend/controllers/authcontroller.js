const dns = require("dns").promises;
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const { getJwtSecret } = require("../middleware/authmiddleware");

const BLOCKED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "sample.com",
  "demo.com",
  "fake.com",
  "dummy.com",
  "mailinator.com",
  "tempmail.com",
  "yopmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "trashmail.com"
]);

const BLOCKED_PASSWORDS = new Set([
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "password",
  "password123",
  "qwerty",
  "qwerty123",
  "abc123",
  "admin123",
  "test123",
  "letmein",
  "welcome"
]);

async function validateRealEmail(email) {
  if (!/^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email)) {
    return "Please enter a valid email address";
  }

  const domain = email.split("@")[1].toLowerCase();
  if (
    BLOCKED_EMAIL_DOMAINS.has(domain) ||
    /\.(test|example|invalid|local|localhost)$/i.test(domain)
  ) {
    return "Sample or disposable email addresses are not allowed. Use a real email.";
  }

  try {
    const mxRecords = await dns.resolveMx(domain);
    if (!mxRecords || mxRecords.length === 0) {
      return "Email domain cannot receive emails. Please use a real email address.";
    }
  } catch (err) {
    if (err.code === "ENOTFOUND" || err.code === "ENODATA") {
      return "Email domain does not exist or cannot receive emails. Use a real email.";
    }
  }

  return null;
}

function validateStrongPassword(password) {
  const raw = String(password);
  if (raw.length < 6) {
    return "Password must be at least 6 characters";
  }
  if (BLOCKED_PASSWORDS.has(raw.toLowerCase())) {
    return "Sample or common passwords are not allowed. Choose a stronger password.";
  }
  if (!/[a-zA-Z]/.test(raw) || !/[0-9]/.test(raw)) {
    return "Password must include at least one letter and one number";
  }
  return null;
}

function signToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    getJwtSecret(),
    { expiresIn: "7d" }
  );
}

const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function setAuthCookie(res, token) {
  res.cookie("pulse_token", token, AUTH_COOKIE_OPTIONS);
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role } = req.body || {};

    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required"
      });
    }

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
      return res.status(400).json({
        success: false,
        message: passwordError
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const emailError = await validateRealEmail(normalizedEmail);
    if (emailError) {
      return res.status(400).json({
        success: false,
        message: emailError
      });
    }
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }

    const normalizedRole = role ? String(role).trim().toLowerCase() : "user";
    if (!["user", "admin"].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: "Role must be either user or admin"
      });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: normalizedRole
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    res.status(201).json({
      success: true,
      token,
      user: formatUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = signToken(user);
    setAuthCookie(res, token);
    res.json({
      success: true,
      token,
      user: formatUser(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// POST /api/auth/logout
const logout = async (req, res) => {
  res.clearCookie("pulse_token", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production"
  });
  res.json({
    success: true,
    message: "Logged out successfully"
  });
};

// GET /api/auth/me
const getMe = async (req, res) => {
  res.json({
    success: true,
    user: formatUser(req.user)
  });
};

module.exports = { register, login, logout, getMe };
