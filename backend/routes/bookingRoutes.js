const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const { validateBooking } = require("../middleware/bookingValidation");
const {
  getBookings,
  getBookingById,
  createBooking,
  updateBooking,
  getBookingStatuses,
  updateBookingStatus,
} = require("../controllers/bookingController");

router.use(authenticateAdmin);
router.get("/", authorizeModule("bookings", "can_view"), getBookings);
router.get(
  "/statuses",
  authorizeModule("bookings", "can_view"),
  getBookingStatuses,
);
router.patch(
  "/:id/status",
  authorizeModule("bookings", "can_edit"),
  updateBookingStatus,
);
router.get("/:id", authorizeModule("bookings", "can_view"), getBookingById);
router.post(
  "/",
  authorizeModule("bookings", "can_add"),
  validateBooking,
  createBooking,
);
router.put(
  "/:id",
  authorizeModule("bookings", "can_edit"),
  validateBooking,
  updateBooking,
);

module.exports = router;
