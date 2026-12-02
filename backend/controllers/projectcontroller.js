const Project = require("../models/project");

function handleProjectError(res, error, defaultStatus = 400) {
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid project ID format"
    });
  }
  res.status(defaultStatus).json({
    success: false,
    message: error.message
  });
}

function normalizeStatusAndDone(status, done) {
  if (status !== undefined) {
    return { status, done: status === "Completed" };
  }
  if (done !== undefined) {
    const isDone = Boolean(done);
    return { status: isDone ? "Completed" : "Todo", done: isDone };
  }
  return {};
}

// POST: Create project
const createProject = async (req, res) => {
  try {
    const { name, description, status, priority, dueDate, done } = req.body || {};
    const stateFields = normalizeStatusAndDone(status, done);

    const project = await Project.create({
      name,
      description: description || "",
      priority: priority || "Medium",
      dueDate: dueDate || "",
      status: stateFields.status || "Todo",
      done: stateFields.done ?? false
    });

    res.status(201).json({
      success: true,
      data: project
    });
  } catch (error) {
    handleProjectError(res, error, 400);
  }
};

// GET: Get all projects (supports optional ?status= and ?search=)
const getAllProjects = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};

    if (status && status !== "All") {
      filter.status = status;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const projects = await Project.find(filter).sort({ createdAt: -1 });
    res.json({
      success: true,
      data: projects
    });
  } catch (error) {
    handleProjectError(res, error, 500);
  }
};

// PUT / PATCH: Update project
const updateProject = async (req, res) => {
  try {
    const { name, description, status, priority, dueDate, done } = req.body || {};
    const updates = {
      ...normalizeStatusAndDone(status, done)
    };

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined) updates.dueDate = dueDate;

    const updated = await Project.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    handleProjectError(res, error, 400);
  }
};

// DELETE: Delete project
const deleteProject = async (req, res) => {
  try {
    const deleted = await Project.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }
    res.json({
      success: true,
      message: "Project deleted"
    });
  } catch (error) {
    handleProjectError(res, error, 400);
  }
};

module.exports = {
  createProject,
  getAllProjects,
  updateProject,
  deleteProject
};
