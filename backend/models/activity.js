const mongoose = require("mongoose");

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["admin", "team", "project", "task", "comment"],
      required: true
    },
    action: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    performedByName: {
      type: String,
      default: "System",
      trim: true
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    targetUserName: {
      type: String,
      default: "",
      trim: true
    },
    targetTeam: {
      type: String,
      default: "",
      trim: true
    },
    recipients: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      }
    ],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  {
    timestamps: true
  }
);

activitySchema.index({ createdAt: -1 });
activitySchema.index({ recipients: 1, createdAt: -1 });

module.exports = mongoose.model("Activity", activitySchema);
