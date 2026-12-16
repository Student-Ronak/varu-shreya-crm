"use strict";

/**
 * Must be called using the SAME mysql2 connection/transaction as the payment INSERT.
 * Receipts are issued for successful customer receipts, NOT refunds.
 * AUTO_INCREMENT receipt ID is the unique monotonic source for receipt_no.
 * Snapshot fields preserve balances as they stood at issuance.
 */
async function issueReceipt(
  conn,
  { paymentId, dealAmount, receivedAmount, issuedBy = null },
) {
  const [payments] = await conn.query(
    `SELECT id, booking_id, amount, payment_type, status
       FROM tbl_payment WHERE id = ? LIMIT 1 FOR UPDATE`,
    [paymentId],
  );
  if (!payments.length) throw new Error("Payment not found for receipt.");
  const payment = payments[0];
  if (
    payment.status !== "successful" ||
    !["advance", "partial", "final"].includes(payment.payment_type)
  ) {
    throw new Error("Only successful received payments can have receipts.");
  }
  const [[oldReceipt]] = await conn.query(
    `SELECT id, receipt_no FROM tbl_receipt WHERE payment_id = ? LIMIT 1`,
    [paymentId],
  );
  if (oldReceipt) return oldReceipt; // idempotent for retry

  const dealCents = Math.round(Number(dealAmount) * 100);
  const receivedCents = Math.round(Number(receivedAmount) * 100);
  const amountCents = Math.round(Number(payment.amount) * 100);
  if (
    ![dealCents, receivedCents, amountCents].every(Number.isSafeInteger) ||
    amountCents <= 0
  ) {
    throw new Error("Invalid receipt amount or balance.");
  }
  const [result] = await conn.query(
    `INSERT INTO tbl_receipt
       (booking_id, payment_id, receipt_date, amount_snapshot, deal_amount_snapshot,
        received_amount_snapshot, pending_amount_snapshot, issued_by)
     SELECT booking_id, id, payment_date, ?, ?, ?, ?, ?
       FROM tbl_payment WHERE id = ? AND status = 'successful'`,
    [
      amountCents / 100,
      dealCents / 100,
      receivedCents / 100,
      Math.max(0, dealCents - receivedCents) / 100,
      issuedBy,
      paymentId,
    ],
  );
  if (!result.affectedRows) throw new Error("Could not create receipt.");
  const receiptNo = `RC-${String(result.insertId).padStart(4, "0")}`;
  await conn.query("UPDATE tbl_receipt SET receipt_no = ? WHERE id = ?", [
    receiptNo,
    result.insertId,
  ]);
  return { id: result.insertId, receipt_no: receiptNo };
}
module.exports = { issueReceipt };
