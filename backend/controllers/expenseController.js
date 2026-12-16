"use strict";

const db = require("../config/db");

function error(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function handleError(res, err, operation) {
  console.error(`[Expense] ${operation}:`, err);
  const status = err.status || (err.code === "ER_NO_REFERENCED_ROW_2" ? 400 : 500);
  return res.status(status).json({
    success: false,
    message: status !== 500 || process.env.NODE_ENV === "development"
      ? err.message
      : `Unable to ${operation.toLowerCase()}.`,
  });
}

// GET /api/charges
// Category options for the Add Expense modal.
exports.getCharges = async (_req, res) => {
  try {
    const [charges] = await db.query(
      "SELECT id, name FROM tbl_charges WHERE is_active = 1 ORDER BY name ASC"
    );
    return res.json({ success: true, charges });
  } catch (err) {
    return handleError(res, err, "Load charges");
  }
};

// GET /api/expenses?booking_id=1
exports.getExpenses = async (req, res) => {
  const bookingId = Number(req.query.booking_id);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({ success: false, message: "Valid booking_id is required." });
  }

  try {
    const [bookings] = await db.query(
      "SELECT id FROM tbl_booking WHERE id = ? LIMIT 1",
      [bookingId]
    );
    if (bookings.length === 0) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    const [expenses] = await db.query(
      `SELECT e.id, e.booking_id, e.charge_id, c.name AS charge_name,
              e.driver_id, d.name AS driver_name, e.amount, e.description,
              e.description AS notes, e.expense_date, e.created_at, e.updated_at
       FROM tbl_expense_details AS e
       INNER JOIN tbl_charges AS c ON c.id = e.charge_id
       LEFT JOIN tbl_driver AS d ON d.id = e.driver_id
       WHERE e.booking_id = ?
       ORDER BY e.expense_date DESC, e.id DESC`,
      [bookingId]
    );

    const [totals] = await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_expense,
              COUNT(*) AS expense_count
       FROM tbl_expense_details WHERE booking_id = ?`,
      [bookingId]
    );

    return res.json({
      success: true,
      expenses,
      total_expense: Number(totals[0].total_expense),
      expense_count: Number(totals[0].expense_count),
    });
  } catch (err) {
    return handleError(res, err, "Load expenses");
  }
};

// POST /api/expenses
// driver_id comes from the booking itself: the client cannot assign an
// unrelated driver to another booking via the expense form.
exports.createExpense = async (req, res) => {
  let connection;
  try {
    const input = req.expenseInput;
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [bookings] = await connection.query(
      "SELECT id, driver_id FROM tbl_booking WHERE id = ? LIMIT 1 FOR UPDATE",
      [input.booking_id]
    );
    if (bookings.length === 0) throw error("Booking not found.", 404);

    const [charges] = await connection.query(
      "SELECT id, name FROM tbl_charges WHERE id = ? AND is_active = 1 LIMIT 1",
      [input.charge_id]
    );
    if (charges.length === 0) throw error("Expense category not found or inactive.");

    // On old UI, notes is optional; description stays optional in the new table.
    const [result] = await connection.query(
      `INSERT INTO tbl_expense_details
         (booking_id, charge_id, driver_id, amount, description, expense_date)
       VALUES (?, ?, ?, ?, ?, COALESCE(?, CURDATE()))`,
      [
        input.booking_id,
        input.charge_id,
        bookings[0].driver_id || null,
        input.amount,
        input.description,
        input.expense_date,
      ]
    );

    await connection.commit();
    return res.status(201).json({
      success: true,
      message: "Expense added successfully.",
      expenseId: result.insertId,
      expense: {
        id: result.insertId,
        booking_id: input.booking_id,
        charge_id: charges[0].id,
        charge_name: charges[0].name,
        driver_id: bookings[0].driver_id || null,
        amount: input.amount,
        description: input.description,
        expense_date: input.expense_date,
      },
    });
  } catch (err) {
    if (connection) {
      try { await connection.rollback(); } catch (rollbackErr) { console.error("Expense rollback:", rollbackErr); }
    }
    return handleError(res, err, "Create expense");
  } finally {
    if (connection) connection.release();
  }
};
