"use strict";
const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/tourPackageUpload");
const c = require("../controllers/tourPackageController");
router.use(auth);
router.get("/lookups", authorizeModule("packages", "can_view"), c.lookups);
router.get(
  "/lookups/cities",
  authorizeModule("packages", "can_view"),
  c.cities,
);
router.get("/", authorizeModule("packages", "can_view"), c.list);
router.get("/:id", authorizeModule("packages", "can_view"), c.getOne);
router.post(
  "/",
  authorizeModule("packages", "can_add"),
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "itinerary_pdf", maxCount: 1 },
  ]),
  c.create,
);
router.put(
  "/:id",
  authorizeModule("packages", "can_edit"),
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "itinerary_pdf", maxCount: 1 },
  ]),
  c.update,
);
router.delete("/:id", authorizeModule("packages", "can_delete"), c.remove);
module.exports = router;
