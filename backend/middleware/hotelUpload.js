"use strict";
const multer = require("multer");
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5, fields: 90, fieldSize: 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (file.fieldname === "images" && ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return cb(null,true);
    cb(Object.assign(new Error("Hotel images must be JPG, PNG or WebP"), {status:400}));
  },
});
