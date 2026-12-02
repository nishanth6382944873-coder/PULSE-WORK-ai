const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authroutes");
const userRoutes = require("./routes/userroutes");
const projectRoutes = require("./routes/projectroutes");
const uploadRoutes = require("./routes/uploadrouter");
const { protect } = require("./middleware/authmiddleware");
const { notFound, errorHandler } = require("./middleware/errormiddleware");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", protect, userRoutes);
app.use("/api/projects", protect, projectRoutes);
app.use("/api/upload", protect, uploadRoutes);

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

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
