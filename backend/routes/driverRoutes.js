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
  updateDriverStatus,
  deleteDriver,
} = require("../controllers/driverController");

// All routes require admin login.
router.use(authenticateAdmin);

// GET /api/drivers
router.get("/", authorizeModule("drivers", "can_view"), getDrivers);

// PATCH /api/drivers/:id/status
// Activate / Deactivate driver
router.patch(
  "/:id/status",
  authorizeModule("drivers", "can_status"),
  updateDriverStatus,
);

// GET /api/drivers/:id
router.get("/:id", authorizeModule("drivers", "can_view"), getDriverById);

// POST /api/drivers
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

// DELETE /api/drivers/:id
router.delete("/:id", authorizeModule("drivers", "can_delete"), deleteDriver);

module.exports = router;
