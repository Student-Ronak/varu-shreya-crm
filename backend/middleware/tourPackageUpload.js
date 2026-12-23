"use strict";
const multer = require("multer");
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 6, fields: 70, fieldSize: 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (file.fieldname === "images" && ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) return cb(null, true);
    if (file.fieldname === "itinerary_pdf" && file.mimetype === "application/pdf") return cb(null, true);
    return cb(Object.assign(new Error("Only image or PDF uploads allowed"), {status:400}));
  },
});
