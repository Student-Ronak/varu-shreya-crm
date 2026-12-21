const db = require("../config/db");

// Always derive the driver ID from the verified driver_token, never from URL/body.
exports.list = async (req, res) => {
  try {
    const driverId = Number(req.driver?.driver_id);
    if (!Number.isSafeInteger(driverId) || driverId <= 0) {
      return res.status(401).json({ success: false, message: "Driver login required" });
    }

    const [drivers] = await db.query(
      "SELECT id FROM tbl_driver WHERE id = ? AND is_active = 1 LIMIT 1",
      [driverId],
    );
    if (!drivers.length) {
      return res.status(403).json({ success: false, message: "Driver account is inactive" });
    }

    const [bookings] = await db.query(
      `SELECT
         b.id, b.booking_code, b.booking_status,
         b.pickup_location, b.drop_location,
         DATE_FORMAT(b.pickup_datetime, '%Y-%m-%d %H:%i:%s') AS pickup_datetime,
         DATE_FORMAT(b.drop_datetime, '%Y-%m-%d %H:%i:%s') AS drop_datetime,
         DATE_FORMAT(b.start_date, '%Y-%m-%d') AS start_date,
         DATE_FORMAT(b.end_date, '%Y-%m-%d') AS end_date,
         b.passenger_count, b.notes,
         v.vehicle_name, v.registration_number
       FROM tbl_booking b
       LEFT JOIN tbl_vehicle v ON v.id = b.vehicle_id
       WHERE b.driver_id = ?
       ORDER BY COALESCE(b.pickup_datetime, CAST(b.start_date AS DATETIME)) DESC, b.id DESC
       LIMIT 200`,
      [driverId],
    );

    return res.json({ success: true, bookings });
  } catch (error) {
    console.error("Driver trip list error:", error.code || error.message);
    return res.status(500).json({ success: false, message: "Unable to load assigned trips" });
  }
};
