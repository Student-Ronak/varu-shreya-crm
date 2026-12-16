"use strict";
const validTypes = new Set(["advance", "partial", "final", "refund"]);
const validMethods = new Set(["cash", "upi", "bank_transfer", "card", "gateway", "other"]);
function validatePayment(req, res, next) {
  const { booking_id, amount, payment_type = "partial", payment_method = "other", transaction_reference, notes } = req.body || {};
  if (!Number.isSafeInteger(Number(booking_id)) || Number(booking_id) <= 0) return res.status(422).json({ success:false, message:"Select a valid booking." });
  if (amount === "" || amount == null || !Number.isFinite(Number(amount)) || Number(amount) <= 0 || !/^\d+(?:\.\d{1,2})?$/.test(String(amount))) return res.status(422).json({ success:false, message:"Amount must be positive and have at most two decimals." });
  if (!validTypes.has(payment_type)) return res.status(422).json({ success:false, message:"Invalid payment type." });
  if (!validMethods.has(payment_method)) return res.status(422).json({ success:false, message:"Invalid payment method." });
  if (transaction_reference != null && String(transaction_reference).length > 150) return res.status(422).json({success:false,message:"Transaction reference is too long."});
  if (notes != null && String(notes).length > 5000) return res.status(422).json({success:false,message:"Notes are too long."});
  next();
}
module.exports = { validatePayment };
