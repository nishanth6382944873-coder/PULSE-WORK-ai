const express = require("express");
const router = express.Router();

const {
  getActivities,
  getNotifications,
  markNotificationsRead,
  addCommentActivity,
  addTeamActivity
} = require("../controllers/activitycontroller");

router.get("/", getActivities);
router.get("/notifications", getNotifications);
router.patch("/notifications/read", markNotificationsRead);
router.post("/comment", addCommentActivity);
router.post("/team", addTeamActivity);

module.exports = router;
