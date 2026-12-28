"use strict";
const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/taxiUpload");
const c = require("../controllers/taxiRouteController");
router.use(auth);
router.get("/lookups", authorizeModule("taxi_routes", "can_view"), c.lookups);
router.get("/", authorizeModule("taxi_routes", "can_view"), c.list);
router.get("/:id", authorizeModule("taxi_routes", "can_view"), c.getOne);
router.post("/", authorizeModule("taxi_routes", "can_add"), upload, c.create);
router.put(
  "/:id",
  authorizeModule("taxi_routes", "can_edit"),
  upload,
  c.update,
);
router.patch(
  "/:id/status",
  authorizeModule("taxi_routes", "can_status"),
  c.status,
);
router.delete("/:id", authorizeModule("taxi_routes", "can_delete"), c.remove);
module.exports = router;
