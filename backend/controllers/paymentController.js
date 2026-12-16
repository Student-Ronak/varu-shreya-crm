"use strict";
const db = require("../config/db");
const { issueReceipt } = require("../services/receiptService");

function moneyCents(v) {
  return Math.round(Number(v) * 100);
}
function apiError(res, err) {
  console.error("Payment API:", err);
  const status = err.httpStatus || 500;
  res
    .status(status)
    .json({
      success: false,
      message:
        status === 500 && process.env.NODE_ENV === "production"
          ? "Payment request failed."
          : err.message,
    });
}
function reject(message, httpStatus = 422) {
  const err = new Error(message);
  err.httpStatus = httpStatus;
  throw err;
}

// Same accounting rule in GET, POST and booking totals:
// successful advance/partial/final add money, successful refunds subtract it.
const receivedQuery = `
  SELECT COALESCE(SUM(CASE
    WHEN status = 'successful' AND payment_type = 'refund' THEN -amount
    WHEN status = 'successful' AND payment_type IN ('advance','partial','final') THEN amount
    ELSE 0 END), 0) AS received
  FROM tbl_payment WHERE booking_id = ?`;

async function listPayments(req, res) {
  try {
    const bookingId = req.query.booking_id
      ? Number(req.query.booking_id)
      : null;
    if (
      bookingId != null &&
      (!Number.isSafeInteger(bookingId) || bookingId <= 0)
    )
      return res
        .status(422)
        .json({ success: false, message: "Invalid booking ID." });
    const params = [];
    const where = bookingId ? "WHERE p.booking_id = ?" : "";
    if (bookingId) params.push(bookingId);
    const [payments] = await db.query(
      `
      SELECT p.id, p.booking_id, b.booking_code, p.amount, p.payment_type,
        p.payment_method, p.transaction_reference, p.payment_date, p.status,
        p.notes, p.created_at, b.total_amount AS deal_amount,
        COALESCE(c.name, '') AS customer_name
      FROM tbl_payment p
      JOIN tbl_booking b ON b.id = p.booking_id
      LEFT JOIN tbl_customer c ON c.id = b.customer_id
      ${where} ORDER BY p.payment_date DESC, p.id DESC LIMIT 1000`,
      params,
    );
    const [bookings] = await db.query(
      `
      SELECT b.id, b.booking_code, b.total_amount AS deal_amount,
        COALESCE(c.name, '') AS customer_name,
        COALESCE(SUM(CASE
          WHEN p.status = 'successful' AND p.payment_type = 'refund' THEN -p.amount
          WHEN p.status = 'successful' AND p.payment_type IN ('advance','partial','final') THEN p.amount
          ELSE 0 END),0) AS received_amount
      FROM tbl_booking b
      LEFT JOIN tbl_customer c ON c.id = b.customer_id
      LEFT JOIN tbl_payment p ON p.booking_id = b.id
      ${bookingId ? "WHERE b.id = ?" : ""}
      GROUP BY b.id, b.booking_code, b.total_amount, c.name
      ORDER BY b.id DESC`,
      params,
    );
    const normalized = bookings.map((b) => ({
      ...b,
      pending_amount: Math.max(
        0,
        Math.round((Number(b.deal_amount) - Number(b.received_amount)) * 100) /
          100,
      ),
    }));
    res.json({ success: true, payments, bookings: normalized });
  } catch (err) {
    apiError(res, err);
  }
}

async function createPayment(req, res) {
  let conn;
  try {
    const bookingId = Number(req.body.booking_id);
    const amount = Number(req.body.amount);
    const type = req.body.payment_type || "partial";
    const method = req.body.payment_method || "other";
    conn = await db.getConnection();
    await conn.beginTransaction();
    // Lock booking to serialize with other payment requests that follow the same lock.
    const [[booking]] = await conn.query(
      "SELECT id, total_amount FROM tbl_booking WHERE id = ? FOR UPDATE",
      [bookingId],
    );
    if (!booking) reject("Booking not found.", 404);
    const [[total]] = await conn.query(receivedQuery, [bookingId]);
    const receivedCents = moneyCents(total.received);
    const amountCents = moneyCents(amount);
    const dealCents = moneyCents(booking.total_amount);
    if (type === "refund" && amountCents > receivedCents)
      reject("Refund cannot exceed net amount already received.");
    if (type !== "refund" && receivedCents + amountCents > dealCents)
      reject("Payment exceeds remaining booking balance.");
    const ref = String(req.body.transaction_reference || "").trim() || null;
    const notes = String(req.body.notes || "").trim() || null;
    // Always store successful payments in this module. Historical pending/failed records remain untouched.
    const [insert] = await conn.query(
      `INSERT INTO tbl_payment
      (booking_id, amount, payment_type, payment_method, transaction_reference, status, notes)
      VALUES (?, ?, ?, ?, ?, 'successful', ?)`,
      [bookingId, amount, type, method, ref, notes],
    );
    const newReceivedCents =
      receivedCents + (type === "refund" ? -amountCents : amountCents);
    const paymentStatus =
      newReceivedCents <= 0
        ? "unpaid"
        : newReceivedCents >= dealCents
          ? "paid"
          : "partial";
    await conn.query("UPDATE tbl_booking SET payment_status = ? WHERE id = ?", [
      paymentStatus,
      bookingId,
    ]);
    // Refunds have no normal payment receipt; customer receipts get one automatically.
    const receipt =
      type === "refund"
        ? null
        : await issueReceipt(conn, {
            paymentId: insert.insertId,
            dealAmount: dealCents / 100,
            receivedAmount: newReceivedCents / 100,
          });
    await conn.commit();
    res
      .status(201)
      .json({
        success: true,
        message: type === "refund" ? "Refund recorded." : "Payment recorded.",
        payment_id: insert.insertId,
        receipt,
        received_amount: newReceivedCents / 100,
        pending_amount: Math.max(0, dealCents - newReceivedCents) / 100,
        payment_status: paymentStatus,
      });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    apiError(res, err);
  } finally {
    if (conn) conn.release();
  }
}
module.exports = { listPayments, createPayment };
