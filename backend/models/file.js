const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      default: ""
    },
    resourceType: {
      type: String,
      default: "image"
    },
    path: {
      type: String,
      required: true
    },
    size: Number,
    mimetype: String
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("File", fileSchema);
