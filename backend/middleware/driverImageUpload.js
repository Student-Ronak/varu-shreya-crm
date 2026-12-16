const multer = require("multer");

// Keep original bytes in memory. Controller validates and converts to safe WebP.
const driverImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter(req, file, cb) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP photos are allowed"));
    }
    cb(null, true);
  },
});

module.exports = driverImageUpload;
