const http = require("http");
const path = require("path");
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const connectDB = require("./config/db");
const { initSocket } = require("./config/socket");
const authRoutes = require("./routes/authroutes");
const userRoutes = require("./routes/userroutes");
const projectRoutes = require("./routes/projectroutes");
const uploadRoutes = require("./routes/uploadrouter");
const aiRoutes = require("./routes/airoutes");
const activityRoutes = require("./routes/activityroutes");
const { protect } = require("./middleware/authmiddleware");
const { notFound, errorHandler } = require("./middleware/errormiddleware");
const { requestLogger } = require("./middleware/loggingmiddleware");
const logger = require("./utils/logger");

const app = express();
const PORT = process.env.PORT || 5000;

// Security & core middleware
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  skip: (req) => req.path === "/health",
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts, please try again later." }
});

app.use(helmet());
app.use(requestLogger);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use("/api", apiLimiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/projects", protect, projectRoutes);
app.use("/api/upload", protect, uploadRoutes);
app.use("/api/ai", protect, aiRoutes);
app.use("/api/activities", protect, activityRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("Pulse Work API is running!");
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Pulse Work backend is working"
  });
});

// Fallback 404 & error handlers
app.use(notFound);
app.use(errorHandler);

// Connect to database and start server
async function startServer() {
  await connectDB();

  const server = http.createServer(app);
  const io = initSocket(server, allowedOrigins);
  app.set("io", io);

  server.listen(PORT, () => {
    logger.info("server_started", {
      port: PORT,
      url: `http://localhost:${PORT}`,
      allowedOrigins
    });
  });
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer, allowedOrigins };
