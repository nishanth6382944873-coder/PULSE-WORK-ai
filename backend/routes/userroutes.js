const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authmiddleware");

const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
} = require("../controllers/usercontroller");

// User routes (authenticated; mutations restricted to admins)
router.use(protect);
router.post("/", authorize("admin"), createUser);
router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.put("/:id", authorize("admin"), updateUser);
router.patch("/:id", authorize("admin"), updateUser);
router.delete("/:id", authorize("admin"), deleteUser);

module.exports = router;
