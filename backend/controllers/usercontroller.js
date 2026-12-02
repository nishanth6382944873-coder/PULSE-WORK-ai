const bcrypt = require("bcryptjs");
const User = require("../models/user");

function handleControllerError(res, error, defaultStatus = 400) {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Email already exists"
    });
  }
  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid user ID format"
    });
  }
  res.status(defaultStatus).json({
    success: false,
    message: error.message
  });
}

// POST: Create user
const createUser = async (req, res) => {
  try {
    const { name, email, role, password } = req.body || {};
    const payload = {
      name,
      email,
      role: role && role.trim() ? role.trim() : "user"
    };

    if (password && String(password).length >= 6) {
      payload.password = await bcrypt.hash(String(password), 10);
    }

    const created = await User.create(payload);
    const user = await User.findById(created._id);

    res.status(201).json({
      success: true,
      data: user
    });
  } catch (error) {
    handleControllerError(res, error, 400);
  }
};

// GET: Get all users (supports optional ?role= and ?search=)
const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (role && role !== "all") {
      filter.role = role;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    handleControllerError(res, error, 500);
  }
};

// GET: Get single user by ID
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    handleControllerError(res, error, 400);
  }
};

// PUT / PATCH: Update (modify) a user by ID
const updateUser = async (req, res) => {
  try {
    const { name, email, role } = req.body || {};
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (email !== undefined) updates.email = email;
    if (role !== undefined) {
      updates.role = role && role.trim() ? role.trim() : "user";
    }

    const updatedUser = await User.findByIdAndUpdate(req.params.id, updates, {
      returnDocument: "after",
      runValidators: true
    });

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      data: updatedUser
    });
  } catch (error) {
    handleControllerError(res, error, 400);
  }
};

// DELETE: Remove a user by ID
const deleteUser = async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    res.json({
      success: true,
      message: "User deleted"
    });
  } catch (error) {
    handleControllerError(res, error, 400);
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
};
