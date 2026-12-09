const express = require("express");
const router = express.Router();
const { authorize } = require("../middleware/authmiddleware");

const {
  createProject,
  getAllProjects,
  getProjectById,
  updateProject,
  deleteProject
} = require("../controllers/projectcontroller");

// Project routes
router.post("/", authorize("admin"), createProject);
router.get("/", getAllProjects);
router.get("/:id", getProjectById);
router.put("/:id", updateProject);
router.patch("/:id", updateProject);
router.delete("/:id", authorize("admin"), deleteProject);

module.exports = router;
