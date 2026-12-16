const express = require("express");
const router = express.Router();

const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const driverImageUpload = require("../middleware/driverImageUpload");
const {
  getDrivers,
  getDriverById,
  createDriver,
  updateDriver,
  deleteDriver,
} = require("../controllers/driverController");

// All routes require admin login.
router.use(authenticateAdmin);

// GET /api/drivers
router.get("/", authorizeModule("drivers", "can_view"), getDrivers);

// GET /api/drivers/:id
router.get("/:id", authorizeModule("drivers", "can_view"), getDriverById);

// POST /api/drivers (multipart/form-data, photo field="photo")
router.post(
  "/",
  authorizeModule("drivers", "can_add"),
  driverImageUpload.single("photo"),
  createDriver,
);

// PUT /api/drivers/:id
router.put(
  "/:id",
  authorizeModule("drivers", "can_edit"),
  driverImageUpload.single("photo"),
  updateDriver,
);

// DELETE /api/drivers/:id (soft deactivate, never destroys trip history)
router.delete("/:id", authorizeModule("drivers", "can_delete"), deleteDriver);

module.exports = router;
