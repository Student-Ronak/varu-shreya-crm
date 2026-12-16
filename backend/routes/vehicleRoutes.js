
const express = require("express");

const router = express.Router();

const authenticateAdmin = require("../middleware/authMiddleware");

const {
  authorizeModule,
} = require("../middleware/permissionMiddleware");

const vehicleImageUpload = require("../middleware/vehicleImageUpload");

const {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} = require("../controllers/vehicleController");

// ==========================================
// ALL ROUTES REQUIRE ADMIN LOGIN
// ==========================================

router.use(authenticateAdmin);

// ==========================================
// IMAGE UPLOAD ERROR HANDLER
// ==========================================

const uploadImage = (req, res, next) => {
  vehicleImageUpload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Vehicle image must be smaller than 2 MB"
            : error.message || "Invalid vehicle image",
      });
    }

    next();
  });
};

// ==========================================
// VEHICLE LIST
// GET /api/vehicles
// ==========================================

router.get(
  "/",
  authorizeModule("vehicles", "can_view"),
  getVehicles
);

// ==========================================
// SINGLE VEHICLE
// GET /api/vehicles/:id
// ==========================================

router.get(
  "/:id",
  authorizeModule("vehicles", "can_view"),
  getVehicleById
);

// ==========================================
// ADD VEHICLE
// POST /api/vehicles
// ==========================================

router.post(
  "/",
  authorizeModule("vehicles", "can_add"),
  uploadImage,
  createVehicle
);

// ==========================================
// UPDATE VEHICLE
// PUT /api/vehicles/:id
// ==========================================

router.put(
  "/:id",
  authorizeModule("vehicles", "can_edit"),
  uploadImage,
  updateVehicle
);

// ==========================================
// DEACTIVATE VEHICLE
// DELETE /api/vehicles/:id
// ==========================================

router.delete(
  "/:id",
  authorizeModule("vehicles", "can_delete"),
  deleteVehicle
);

module.exports = router;
