"use strict";
const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/hotelUpload");
const c = require("../controllers/hotelController");
router.use(auth);
router.get("/lookups", authorizeModule("hotels", "can_view"), c.lookups);
router.get("/cities", authorizeModule("hotels", "can_view"), c.cities);
router.get("/", authorizeModule("hotels", "can_view"), c.list);
router.get("/:id", authorizeModule("hotels", "can_view"), c.getOne);
router.post(
  "/",
  authorizeModule("hotels", "can_add"),
  upload.array("images", 5),
  c.create,
);
router.put(
  "/:id",
  authorizeModule("hotels", "can_edit"),
  upload.array("images", 5),
  c.update,
);
router.delete("/:id", authorizeModule("hotels", "can_delete"), c.remove);
module.exports = router;
