"use strict";
const db = require("../config/db");

const VALID_DATE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/;
const dateIsValid = (date) =>
  VALID_DATE.test(String(date)) &&
  !Number.isNaN(Date.parse(`${date}T12:00:00Z`)) &&
  new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date;
const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;
const respondError = (res, error) => {
  console.error("Vehicle Calendar:", error);
  return res
    .status(500)
    .json({
      success: false,
      message:
        process.env.NODE_ENV === "development"
          ? error.message
          : "Unable to load vehicle calendar",
    });
};
const tableColumns = async (table) => {
  const [rows] = await db.query(`SHOW COLUMNS FROM \`${table}\``);
  return rows.map((r) => r.Field);
};

// GET /api/vehicle-calendar?from=YYYY-MM-DD&to=YYYY-MM-DD&vehicle_id=optional
exports.getVehicleCalendar = async (req, res) => {
  try {
    const from = String(req.query.from || "");
    const to = String(req.query.to || "");
    if (!dateIsValid(from) || !dateIsValid(to) || from > to)
      return res
        .status(400)
        .json({ success: false, message: "Valid from/to dates are required" });
    const days = Math.round(
      (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
        86400000,
    );
    if (days > 92)
      return res
        .status(400)
        .json({
          success: false,
          message: "Calendar range cannot exceed 93 days",
        });
    const vehicleId = req.query.vehicle_id
      ? Number(req.query.vehicle_id)
      : null;
    if (vehicleId !== null && !validId(vehicleId))
      return res
        .status(400)
        .json({ success: false, message: "Invalid vehicle ID" });
    const columns = await tableColumns("tbl_customer");
    const customerName = ["name", "customer_name", "full_name"].find((column) =>
      columns.includes(column),
    );
    const customerJoin = customerName
      ? "LEFT JOIN tbl_customer c ON c.id = b.customer_id"
      : "";
    const nameColumn = customerName
      ? `c.\`${customerName}\` AS customer_name`
      : "NULL AS customer_name";
    const [vehicles] = await db.query(
      `
      SELECT v.id, v.vehicle_name, v.registration_number, v.vehicle_type, v.seating_capacity, v.is_active
      FROM tbl_vehicle v
      ${vehicleId !== null ? "WHERE v.id = ?" : ""}
      ORDER BY v.is_active DESC, v.vehicle_name ASC, v.id ASC
    `,
      vehicleId !== null ? [vehicleId] : [],
    );
    const [bookings] = await db.query(
      `
      SELECT b.id, b.booking_code, b.vehicle_id, b.driver_id, b.booking_status,
        b.pickup_location, b.drop_location,
        DATE_FORMAT(COALESCE(b.pickup_datetime, CONCAT(b.start_date,' 00:00:00')),'%Y-%m-%d %H:%i:%s') AS start_at,
        DATE_FORMAT(COALESCE(b.drop_datetime, CONCAT(COALESCE(b.end_date,b.start_date),' 23:59:59')),'%Y-%m-%d %H:%i:%s') AS end_at,
        ${nameColumn}, d.name AS driver_name
      FROM tbl_booking b
      ${customerJoin}
      LEFT JOIN tbl_driver d ON d.id = b.driver_id
      WHERE b.vehicle_id IS NOT NULL AND b.booking_status <> 'cancelled'
        AND COALESCE(b.pickup_datetime, CONCAT(b.start_date,' 00:00:00')) < DATE_ADD(?, INTERVAL 1 DAY)
        AND COALESCE(b.drop_datetime, CONCAT(COALESCE(b.end_date,b.start_date),' 23:59:59')) >= ?
        ${vehicleId !== null ? "AND b.vehicle_id = ?" : ""}
      ORDER BY b.pickup_datetime, b.id
    `,
      vehicleId !== null ? [to, from, vehicleId] : [to, from],
    );
    return res.json({ success: true, from, to, vehicles, bookings });
  } catch (error) {
    return respondError(res, error);
  }
};

// GET /api/vehicle-calendar/availability?vehicle_id=1&from=YYYY-MM-DDTHH:mm&to=...
// Only confirmed/ongoing trips block availability; pending trips remain tentative.
exports.getAvailability = async (req, res) => {
  try {
    const id = Number(req.query.vehicle_id);
    const from = String(req.query.from || "").replace("T", " ");
    const to = String(req.query.to || "").replace("T", " ");
    const excludeId = req.query.exclude_booking_id
      ? Number(req.query.exclude_booking_id)
      : 0;
    if (
      !validId(id) ||
      !VALID_DATETIME.test(from) ||
      !VALID_DATETIME.test(to) ||
      from >= to ||
      (excludeId && !validId(excludeId))
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Provide vehicle_id, valid from and to datetimes (from before to)",
        });
    }
    const [vehicleRows] = await db.query(
      "SELECT id, is_active FROM tbl_vehicle WHERE id = ? LIMIT 1",
      [id],
    );
    if (!vehicleRows.length)
      return res
        .status(404)
        .json({ success: false, message: "Vehicle not found" });
    const [clashes] = await db.query(
      `
      SELECT id, booking_code, booking_status FROM tbl_booking
      WHERE vehicle_id = ? AND id <> ? AND booking_status IN ('confirmed','ongoing')
        AND COALESCE(pickup_datetime, CONCAT(start_date,' 00:00:00')) < ?
        AND COALESCE(drop_datetime, CONCAT(COALESCE(end_date,start_date),' 23:59:59')) > ?
      ORDER BY id LIMIT 20
    `,
      [id, excludeId, to, from],
    );
    return res.json({
      success: true,
      vehicle_id: id,
      available: Number(vehicleRows[0].is_active) === 1 && clashes.length === 0,
      vehicle_active: Number(vehicleRows[0].is_active) === 1,
      conflicts: clashes,
    });
  } catch (error) {
    return respondError(res, error);
  }
};
