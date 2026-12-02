const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Upload directory
const uploadPath = path.join(__dirname, "../uploads");

// Create folder if it does not exist
if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
}

// 1. Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const uniqueName = crypto.randomUUID() + extension;

        cb(null, uniqueName);
    },
});

// 2. Allowed extensions and MIME types
const allowedFiles = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".pdf": "application/pdf",
};

// 3. File validation
const fileFilter = (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const mimeType = allowedFiles[extension];

    if (mimeType && file.mimetype === mimeType) {
        cb(null, true);
    } else {
        cb(new Error("Only JPG, JPEG, PNG and PDF files are allowed!"));
    }
};

// 4. Multer configuration
const upload = multer({
    storage: storage,

    limits: {
        fileSize: 2 * 1024 * 1024, // 2 MB
    },

    fileFilter: fileFilter,
});

module.exports = upload;