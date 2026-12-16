// Separate router mounted at /api; supports /trip-types and /fare-types.
const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { getTripTypes, getFareTypes } = require("../controllers/bookingController");

router.use(authenticateAdmin);
router.get("/trip-types", getTripTypes);
router.get("/fare-types", getFareTypes);
module.exports = router;
