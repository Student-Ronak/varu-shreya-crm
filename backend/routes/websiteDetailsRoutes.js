"use strict";
const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/websiteDetailsUpload");
const ctrl = require("../controllers/websiteDetailsController");
router.use(authenticateAdmin);
router.get(
  "/",
  authorizeModule("settings", "can_view"),
  ctrl.getWebsiteDetails,
);
router.get(
  "/images/:field",
  authorizeModule("settings", "can_view"),
  ctrl.getWebsiteImage,
);
router.put(
  "/",
  authorizeModule("settings", "can_edit"),
  upload.fields([
    { name: "logo", maxCount: 1 },
    { name: "footer_logo", maxCount: 1 },
    { name: "favicon", maxCount: 1 },
    { name: "about_image", maxCount: 1 },
    { name: "mission_image", maxCount: 1 },
    { name: "vision_image", maxCount: 1 },
  ]),
  ctrl.updateWebsiteDetails,
);
module.exports = router;
