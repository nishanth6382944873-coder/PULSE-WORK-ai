const Project = require("../models/project");
const User = require("../models/user");
const { recordAndEmitActivity } = require("./activitycontroller");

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
    const { name, description, status, priority, dueDate, assignedEmployee, done } = req.body || {};
    const trimmedEmployee = assignedEmployee ? String(assignedEmployee).trim() : "";
    const isAdmin = String(req.user?.role || "").toLowerCase() === "admin";
    if (trimmedEmployee && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Only admins can assign projects to employees"
      });
    }

    const stateFields = normalizeStatusAndDone(status, done);

    const project = await Project.create({
      name,
      description: description || "",
      priority: priority || "Medium",
      dueDate: dueDate || "",
      assignedEmployee: trimmedEmployee,
      status: stateFields.status || "Todo",
      done: stateFields.done ?? false
    });

    let targetUserDoc = null;
    if (project.assignedEmployee) {
      targetUserDoc = await User.findOne({ name: project.assignedEmployee }).select("_id name");
    }

    await recordAndEmitActivity({
      type: project.assignedEmployee ? "task" : "project",
      action: project.assignedEmployee ? "task_assigned" : "project_created",
      message: project.assignedEmployee
        ? `Created "${project.name}" and assigned to ${project.assignedEmployee}`
        : `Created project "${project.name}"`,
      actor: req.user,
      targetUser: targetUserDoc?._id || null,
      targetUserName: project.assignedEmployee || "",
      notifyAdmins: true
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
      filter.$or = [{ name: regex }, { description: regex }, { assignedEmployee: regex }];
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

// GET: Get single project by ID
const getProjectById = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }
    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    handleProjectError(res, error, 400);
  }
};

// PUT / PATCH: Update project
const updateProject = async (req, res) => {
  try {
    const { name, description, status, priority, dueDate, assignedEmployee, done } = req.body || {};
    const updates = {
      ...normalizeStatusAndDone(status, done)
    };

    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (assignedEmployee !== undefined) {
      const isAdmin = String(req.user?.role || "").toLowerCase() === "admin";
      if (!isAdmin) {
        return res.status(403).json({
          success: false,
          message: "Only admins can assign projects to employees"
        });
      }
      updates.assignedEmployee = String(assignedEmployee).trim();
    }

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

    let targetUserDoc = null;
    if (updated.assignedEmployee) {
      targetUserDoc = await User.findOne({ name: updated.assignedEmployee }).select("_id name");
    }

    const isTaskFieldChange =
      assignedEmployee !== undefined ||
      status !== undefined ||
      priority !== undefined ||
      dueDate !== undefined;

    await recordAndEmitActivity({
      type: isTaskFieldChange && updated.assignedEmployee ? "task" : "project",
      action: assignedEmployee !== undefined ? "task_assigned" : "project_updated",
      message: `Updated "${updated.name}" (${updated.status}, ${updated.priority}${updated.assignedEmployee ? `, assigned to ${updated.assignedEmployee}` : ""})`,
      actor: req.user,
      targetUser: targetUserDoc?._id || null,
      targetUserName: updated.assignedEmployee || "",
      notifyAdmins: true
    });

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
    await recordAndEmitActivity({
      type: "project",
      action: "project_deleted",
      message: `Deleted project "${deleted.name}"`,
      actor: req.user,
      notifyAdmins: true
    });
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
  getProjectById,
  updateProject,
  deleteProject
};
