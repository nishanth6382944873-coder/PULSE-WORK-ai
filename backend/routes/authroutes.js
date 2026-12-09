const express = require("express");
const router = express.Router();

const { register, login, logout, getMe } = require("../controllers/authcontroller");
const { protect } = require("../middleware/authmiddleware");

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", protect, getMe);

module.exports = router;
