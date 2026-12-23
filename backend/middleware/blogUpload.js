"use strict";
const multer = require("multer");
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 24, fieldSize: 2 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (file.fieldname !== "image" || !["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return cb(Object.assign(new Error("Blog image must be JPG, PNG or WEBP"), { status: 400 }));
    }
    cb(null, true);
  },
}).single("image");
