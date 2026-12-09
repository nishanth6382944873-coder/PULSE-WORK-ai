const fs = require("fs");
const path = require("path");
const File = require("../models/file");
const cloudinary = require("../config/cloudinaryconfig");
const { recordAndEmitActivity } = require("./activitycontroller");

function removeLocalFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

const uploadFile = async (req, res) => {
  let uploadedResult = null;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a file"
      });
    }

    // Upload local temp file to Cloudinary
    uploadedResult = await cloudinary.uploader.upload(req.file.path, {
      folder: "pulse-work",
      resource_type: "auto"
    });

    // Remove temporary local file after upload
    removeLocalFile(req.file.path);

    // Store Cloudinary file details in MongoDB
    const fileData = new File({
      filename: req.file.filename,
      originalName: req.file.originalname,
      url: uploadedResult.secure_url,
      publicId: uploadedResult.public_id,
      resourceType: uploadedResult.resource_type || "image",
      path: uploadedResult.secure_url,
      size: req.file.size,
      mimetype: req.file.mimetype
    });

    await fileData.save();

    await recordAndEmitActivity({
      type: "project",
      action: "file_uploaded",
      message: `Uploaded file "${fileData.originalName}"`,
      actor: req.user,
      notifyAdmins: true
    });

    res.status(201).json({
      success: true,
      message: "File uploaded to Cloudinary and saved successfully",
      file: fileData
    });
  } catch (error) {
    removeLocalFile(req.file?.path);
    if (uploadedResult?.public_id) {
      await cloudinary.uploader
        .destroy(uploadedResult.public_id, {
          resource_type: uploadedResult.resource_type || "image"
        })
        .catch(() => {});
    }
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getFiles = async (req, res) => {
  try {
    const files = await File.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      data: files
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getFileById = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found"
      });
    }
    res.json({
      success: true,
      data: file
    });
  } catch (error) {
    const status = error.name === "CastError" ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.name === "CastError" ? "Invalid file ID format" : error.message
    });
  }
};

const deleteFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: "File not found"
      });
    }

    if (file.publicId) {
      await cloudinary.uploader.destroy(file.publicId, {
        resource_type: file.resourceType || "image"
      });
    } else if (file.path && file.path.startsWith("/uploads/")) {
      const localPath = path.join(__dirname, "../uploads", file.filename);
      removeLocalFile(localPath);
    }

    await File.findByIdAndDelete(req.params.id);

    await recordAndEmitActivity({
      type: "project",
      action: "file_deleted",
      message: `Deleted file "${file.originalName}"`,
      actor: req.user,
      notifyAdmins: true
    });

    res.json({
      success: true,
      message: "File deleted successfully"
    });
  } catch (error) {
    const status = error.name === "CastError" ? 400 : 500;
    res.status(status).json({
      success: false,
      message: error.name === "CastError" ? "Invalid file ID format" : error.message
    });
  }
};

module.exports = { uploadFile, getFiles, getFileById, deleteFile };
