const express = require("express");
const router = express.Router();
const { authorize } = require("../middleware/authmiddleware");

const upload = require("../middleware/uploadmiddleware");
const { uploadFile, getFiles, getFileById, deleteFile } = require("../controllers/uploadcontroller");

// Handle Multer errors cleanly as JSON
function handleUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File too large. Maximum size is 2 MB."
          : err.message;
      return res.status(400).json({
        success: false,
        message
      });
    }
    next();
  });
}

// Upload, list, view single, and delete files
router.post("/", handleUpload, uploadFile);
router.get("/", getFiles);
router.get("/:id", getFileById);
router.delete("/:id", authorize("admin"), deleteFile);

module.exports = router;
