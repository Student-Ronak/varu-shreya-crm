"use strict";
const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/taxiUpload");
const c = require("../controllers/taxiListingController");
router.use(auth);
router.get("/lookups", authorizeModule("taxi_listings", "can_view"), c.lookups);
router.get("/", authorizeModule("taxi_listings", "can_view"), c.list);
router.get("/:id", authorizeModule("taxi_listings", "can_view"), c.getOne);
router.post("/", authorizeModule("taxi_listings", "can_add"), upload, c.create);
router.put(
  "/:id",
  authorizeModule("taxi_listings", "can_edit"),
  upload,
  c.update,
);
router.patch(
  "/:id/status",
  authorizeModule("taxi_listings", "can_status"),
  c.status,
);
router.delete("/:id", authorizeModule("taxi_listings", "can_delete"), c.remove);
module.exports = router;
