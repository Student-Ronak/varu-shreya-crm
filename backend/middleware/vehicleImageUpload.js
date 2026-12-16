
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// ==========================================
// UPLOAD DIRECTORY
// ==========================================

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT ||
    path.join(__dirname, "../../uploads")
);

const uploadDir = path.join(UPLOAD_ROOT, "vehicles");

fs.mkdirSync(uploadDir, { recursive: true });

// ==========================================
// FILE STORAGE
// ==========================================

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    const safeName = path
      .basename(file.originalname, extension)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);

    const uniqueId = crypto.randomBytes(8).toString("hex");

    cb(
      null,
      `${Date.now()}-${uniqueId}-${safeName || "vehicle"}${extension}`
    );
  },
});

// ==========================================
// VALIDATE IMAGE TYPE
// ==========================================

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  const allowedExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
  ];

  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  if (
    allowedMimeTypes.includes(file.mimetype) &&
    allowedExtensions.includes(extension)
  ) {
    return cb(null, true);
  }

  return cb(
    new Error("Only JPG, PNG and WEBP images are allowed")
  );
};

// ==========================================
// MULTER UPLOAD
// ==========================================

const vehicleImageUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
});

module.exports = vehicleImageUpload;
