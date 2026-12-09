const Activity = require("../models/activity");
const User = require("../models/user");
const { emitNotificationToUsers, emitWorkspaceActivity } = require("../config/socket");

/**
 * Persist an Activity record in MongoDB, broadcast to the workspace feed,
 * and deliver deduplicated notifications to relevant user rooms.
 */
async function recordAndEmitActivity({
  type,
  action,
  message,
  actor = null,
  targetUser = null,
  targetUserName = "",
  targetTeam = "",
  recipientIds = [],
  notifyAdmins = false,
  metadata = {}
}) {
  try {
    const actorId = actor?._id ? actor._id.toString() : null;
    const recipientSet = new Set(
      (recipientIds || []).map((id) => id?.toString()).filter(Boolean)
    );

    if (notifyAdmins) {
      const admins = await User.find({ role: "admin" }).select("_id");
      for (const admin of admins) {
        recipientSet.add(admin._id.toString());
      }
    }

    if (targetUser) {
      recipientSet.add(targetUser.toString());
    }

    // Never send a notification to the actor who performed the action
    if (actorId) {
      recipientSet.delete(actorId);
    }

    const finalRecipients = Array.from(recipientSet);

    const activity = await Activity.create({
      type,
      action,
      message,
      performedBy: actor?._id || null,
      performedByName: actor?.name || "System",
      targetUser: targetUser || null,
      targetUserName: targetUserName || "",
      targetTeam: targetTeam || "",
      recipients: finalRecipients,
      readBy: [],
      metadata
    });

    const payload = {
      _id: activity._id.toString(),
      type: activity.type,
      action: activity.action,
      message: activity.message,
      performedBy: activity.performedBy,
      performedByName: activity.performedByName,
      targetUser: activity.targetUser,
      targetUserName: activity.targetUserName,
      targetTeam: activity.targetTeam,
      metadata: activity.metadata,
      createdAt: activity.createdAt
    };

    emitWorkspaceActivity(payload);

    if (finalRecipients.length > 0) {
      emitNotificationToUsers(finalRecipients, actorId, "notification:new", {
        ...payload,
        read: false
      });
    }

    return activity;
  } catch (err) {
    console.error("Activity emit error:", err.message);
    return null;
  }
}

// GET /api/activities?type=all&limit=30
const getActivities = async (req, res) => {
  try {
    const { type, limit = 30 } = req.query;
    const filter = {};
    if (type && type !== "all") {
      filter.type = type;
    }

    const parsedLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
    const activities = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(parsedLimit)
      .lean();

    res.json({
      success: true,
      data: activities
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET /api/activities/notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const items = await Activity.find({ recipients: userId })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();

    const userIdStr = userId.toString();
    const notifications = items.map((item) => ({
      ...item,
      read: Array.isArray(item.readBy)
        ? item.readBy.some((id) => id.toString() === userIdStr)
        : false
    }));

    const unreadCount = notifications.filter((n) => !n.read).length;

    res.json({
      success: true,
      unreadCount,
      data: notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// PATCH /api/activities/notifications/read
const markNotificationsRead = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.body || {};

    const filter = id
      ? { _id: id, recipients: userId }
      : { recipients: userId, readBy: { $ne: userId } };

    await Activity.updateMany(filter, { $addToSet: { readBy: userId } });

    res.json({
      success: true,
      message: "Notifications marked as read"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// POST /api/activities/comment (Task / Project comment notification)
const addCommentActivity = async (req, res) => {
  try {
    const { projectId, projectName, comment, targetUserName } = req.body || {};
    if (!comment || !String(comment).trim()) {
      return res.status(400).json({
        success: false,
        message: "Comment text is required"
      });
    }

    let recipientIds = [];
    let targetUserId = null;
    if (targetUserName && String(targetUserName).trim()) {
      const target = await User.findOne({ name: String(targetUserName).trim() }).select("_id");
      if (target) {
        targetUserId = target._id;
        recipientIds.push(target._id);
      }
    } else {
      const allUsers = await User.find().select("_id");
      recipientIds = allUsers.map((u) => u._id);
    }

    const activity = await recordAndEmitActivity({
      type: "comment",
      action: "comment_added",
      message: `Commented on "${projectName || "Task"}": "${String(comment).trim().slice(0, 120)}"`,
      actor: req.user,
      targetUser: targetUserId,
      targetUserName: targetUserName || "",
      recipientIds,
      metadata: { projectId }
    });

    res.status(201).json({
      success: true,
      data: activity
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// POST /api/activities/team (Team member added / removed / updated notification)
const addTeamActivity = async (req, res) => {
  try {
    const { action = "team_updated", teamName = "Core Team", memberName = "", details = "" } =
      req.body || {};

    const allUsers = await User.find().select("_id name");
    const target = memberName
      ? allUsers.find((u) => u.name.toLowerCase() === String(memberName).trim().toLowerCase())
      : null;

    const message =
      details ||
      (action === "member_added"
        ? `Added ${memberName || "a member"} to team "${teamName}"`
        : action === "member_removed"
          ? `Removed ${memberName || "a member"} from team "${teamName}"`
          : `Updated team "${teamName}"`);

    const activity = await recordAndEmitActivity({
      type: "team",
      action,
      message,
      actor: req.user,
      targetUser: target?._id || null,
      targetUserName: memberName,
      targetTeam: teamName,
      recipientIds: allUsers.map((u) => u._id)
    });

    res.status(201).json({
      success: true,
      data: activity
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  recordAndEmitActivity,
  getActivities,
  getNotifications,
  markNotificationsRead,
  addCommentActivity,
  addTeamActivity
};
