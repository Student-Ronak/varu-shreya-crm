"use strict";
const multer = require("multer");
// In-memory upload; controller optimizes to WEBP and saves only after validation.
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter(_req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(new Error("Only JPG, PNG, or WEBP images are supported."));
    }
    callback(null, true);
  },
});
