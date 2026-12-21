"use strict";

const multer = require("multer");

const expenseImageUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 1,
  },

  fileFilter(req, file, cb) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP images are allowed"));
    }

    cb(null, true);
  },
});

module.exports = (req, res, next) => {
  expenseImageUpload.single("expense_image")(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "Expense image must be less than 5 MB",
        });
      }

      return res.status(400).json({
        success: false,
        message: err.message || "Expense image upload failed",
      });
    }

    next();
  });
};
