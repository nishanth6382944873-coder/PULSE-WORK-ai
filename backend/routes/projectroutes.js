const express = require("express");
const router = express.Router();

const {
  createProject,
  getAllProjects,
  updateProject,
  deleteProject
} = require("../controllers/projectcontroller");

// Project routes
router.post("/", createProject);
router.get("/", getAllProjects);
router.put("/:id", updateProject);
router.patch("/:id", updateProject);
router.delete("/:id", deleteProject);

module.exports = router;
