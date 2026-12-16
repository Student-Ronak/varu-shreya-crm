"use strict";
const db = require("../config/db");

const receiptSelect = `
  SELECT r.id, r.receipt_no, r.booking_id, r.payment_id,
    DATE_FORMAT(r.receipt_date, '%Y-%m-%d %H:%i:%s') AS receipt_date,
    r.amount_snapshot, r.deal_amount_snapshot, r.received_amount_snapshot,
    r.pending_amount_snapshot, r.created_at,
    b.booking_code, b.pickup_location, b.drop_location,
    b.customer_phone_snapshot AS customer_phone,
    c.name AS customer_name,
    p.payment_type, p.payment_method, p.transaction_reference, p.notes,
    p.status AS payment_status
  FROM tbl_receipt r
  INNER JOIN tbl_booking b ON b.id = r.booking_id
  INNER JOIN tbl_payment p ON p.id = r.payment_id
  LEFT JOIN tbl_customer c ON c.id = b.customer_id`;

function handleError(res, error) {
  console.error("Receipt API:", error);
  res.status(500).json({success:false,message:process.env.NODE_ENV === "production" ? "Unable to load receipts." : error.message});
}
exports.listReceipts = async (req, res) => {
  try {
    const bookingId = req.query.booking_id == null ? null : Number(req.query.booking_id);
    if (bookingId !== null && (!Number.isSafeInteger(bookingId) || bookingId <= 0)) {
      return res.status(422).json({success:false,message:"Invalid booking ID."});
    }
    const [receipts] = await db.query(`${receiptSelect} ${bookingId ? 'WHERE r.booking_id = ?' : ''} ORDER BY r.id DESC LIMIT 1000`, bookingId ? [bookingId] : []);
    return res.json({success:true,receipts,total:receipts.length});
  } catch (error) { return handleError(res,error); }
};
exports.getReceipt = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(422).json({success:false,message:"Invalid receipt ID."});
  try {
    const [rows] = await db.query(`${receiptSelect} WHERE r.id = ? LIMIT 1`, [id]);
    if (!rows.length) return res.status(404).json({success:false,message:"Receipt not found."});
    return res.json({success:true,receipt:rows[0]});
  } catch (error) { return handleError(res,error); }
};
exports.getByPayment = async (req, res) => {
  const id = Number(req.params.paymentId);
  if (!Number.isSafeInteger(id) || id <= 0) return res.status(422).json({success:false,message:"Invalid payment ID."});
  try {
    const [rows] = await db.query(`${receiptSelect} WHERE r.payment_id = ? LIMIT 1`, [id]);
    if (!rows.length) return res.status(404).json({success:false,message:"No receipt exists for this payment."});
    return res.json({success:true,receipt:rows[0]});
  } catch (error) { return handleError(res,error); }
};
