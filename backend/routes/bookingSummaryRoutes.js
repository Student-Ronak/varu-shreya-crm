"use strict";

const express = require("express");
const router = express.Router();

const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const { getDriverSettlement } = require("../controllers/bookingSummaryController");

// Admin-only booking summary financial endpoint.
// Never expose driver collections or settlement to unauthenticated users.
router.get(
  "/:id/driver-settlement",
  authenticateAdmin,
  authorizeModule("bookings", "can_view"),
  getDriverSettlement,
);

module.exports = router;
