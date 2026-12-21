"use strict";

const db = require("../config/db");

// Extended receipt response for the printed Varu Shreya Duty Slip.
// Payment amounts remain the original snapshots saved when the receipt was issued.
// Meter readings, driver and vehicle reflect current booking details.
// The Fare Type master can use `name` or `fare_type_name` depending on schema.
// Resolve its label safely without changing the existing booking / receipt routes.
let fareNameColumnCache = null;
async function getFareNameColumn() {
  if (fareNameColumnCache) return fareNameColumnCache;
  const [columns] = await db.query("SHOW COLUMNS FROM `tbl_fare_type`");
  const column = ["name", "fare_type_name", "fare_type", "title"].find((key) =>
    columns.some((c) => c.Field === key),
  );
  if (!column) throw new Error("tbl_fare_type name column not found");
  fareNameColumnCache = column;
  return column;
}
async function receiptSelect() {
  const nameColumn = await getFareNameColumn();
  // nameColumn comes only from this fixed allowlist, never from user input.
  return `
  SELECT
    r.id, r.receipt_no, r.booking_id, r.payment_id,
    DATE_FORMAT(r.receipt_date, '%Y-%m-%d %H:%i:%s') AS receipt_date,
    r.amount_snapshot, r.deal_amount_snapshot, r.received_amount_snapshot,
    r.pending_amount_snapshot, r.created_at,
    b.total_amount AS current_deal_amount,
    COALESCE(pay.current_received_amount, 0) AS current_received_amount,
    COALESCE(exp.trip_expense_total, 0) AS trip_expense_total,
    COALESCE(dc.client_to_driver_amount, 0) AS client_to_driver_amount,
    GREATEST(0,
      COALESCE(b.total_amount, 0)
      - COALESCE(pay.current_received_amount, 0)
      - COALESCE(dc.client_to_driver_amount, 0)
      - COALESCE(exp.trip_expense_total, 0)
    ) AS client_pending_current,

    b.booking_code, b.pickup_location, b.drop_location,
    b.customer_phone_snapshot AS customer_phone,
    DATE_FORMAT(b.created_at, '%Y-%m-%d %H:%i:%s') AS booking_date,
    b.fare_type_id, b.rate_per_km,
    ft.${nameColumn} AS fare_type_name,
    b.opening_reading, b.closing_reading,
    DATE_FORMAT(b.opening_reading_datetime, '%Y-%m-%d %H:%i:%s') AS opening_reading_datetime,
    DATE_FORMAT(b.closing_reading_datetime, '%Y-%m-%d %H:%i:%s') AS closing_reading_datetime,
    CASE
      WHEN b.opening_reading IS NOT NULL AND b.closing_reading IS NOT NULL
        AND b.closing_reading >= b.opening_reading
      THEN b.closing_reading - b.opening_reading
      ELSE NULL
    END AS total_km,

    c.name AS customer_name,
    d.name AS driver_name,
    d.phone AS driver_phone,
    v.registration_number, v.vehicle_name, v.vehicle_type,

    p.payment_type, p.payment_method, p.transaction_reference, p.notes,
    p.status AS payment_status
  FROM tbl_receipt r
  INNER JOIN tbl_booking b ON b.id = r.booking_id
  INNER JOIN tbl_payment p ON p.id = r.payment_id
  LEFT JOIN tbl_customer c ON c.id = b.customer_id
  LEFT JOIN tbl_driver d ON d.id = b.driver_id
  LEFT JOIN tbl_vehicle v ON v.id = b.vehicle_id
  LEFT JOIN tbl_fare_type ft ON ft.id = b.fare_type_id
  LEFT JOIN (
    SELECT booking_id,
      SUM(CASE
        WHEN LOWER(COALESCE(status, '')) NOT IN ('successful', 'completed', 'success', 'paid', 'received') THEN 0
        WHEN LOWER(COALESCE(payment_type, '')) IN ('refund', 'refunded', 'outflow', 'debit') THEN -COALESCE(amount, 0)
        ELSE COALESCE(amount, 0)
      END) AS current_received_amount
    FROM tbl_payment GROUP BY booking_id
  ) pay ON pay.booking_id = b.id
  LEFT JOIN (
    SELECT booking_id, SUM(COALESCE(amount, 0)) AS trip_expense_total
    FROM tbl_expense_details GROUP BY booking_id
  ) exp ON exp.booking_id = b.id
  LEFT JOIN (
    SELECT booking_id, SUM(COALESCE(amount, 0)) AS client_to_driver_amount
    FROM tbl_driver_advances
    WHERE entry_type = 'collection' AND received_from = 'client'
    GROUP BY booking_id
  ) dc ON dc.booking_id = b.id`;
}

function handleError(res, error) {
  console.error("Receipt API:", error);
  return res.status(500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Unable to load receipts."
        : error.message,
  });
}

exports.listReceipts = async (req, res) => {
  try {
    const bookingId =
      req.query.booking_id == null ? null : Number(req.query.booking_id);
    if (
      bookingId !== null &&
      (!Number.isSafeInteger(bookingId) || bookingId <= 0)
    ) {
      return res.status(422).json({
        success: false,
        message: "Invalid booking ID.",
      });
    }
    const [receipts] = await db.query(
      `${await receiptSelect()} ${bookingId !== null ? "WHERE r.booking_id = ?" : ""} ORDER BY r.id DESC LIMIT 1000`,
      bookingId !== null ? [bookingId] : [],
    );
    return res.json({ success: true, receipts, total: receipts.length });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getReceipt = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res
      .status(422)
      .json({ success: false, message: "Invalid receipt ID." });
  }
  try {
    const [rows] = await db.query(
      `${await receiptSelect()} WHERE r.id = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) {
      return res
        .status(404)
        .json({ success: false, message: "Receipt not found." });
    }
    return res.json({ success: true, receipt: rows[0] });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getByPayment = async (req, res) => {
  const id = Number(req.params.paymentId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res
      .status(422)
      .json({ success: false, message: "Invalid payment ID." });
  }
  try {
    const [rows] = await db.query(
      `${await receiptSelect()} WHERE r.payment_id = ? LIMIT 1`,
      [id],
    );
    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "No receipt exists for this payment.",
      });
    }
    return res.json({ success: true, receipt: rows[0] });
  } catch (error) {
    return handleError(res, error);
  }
};
