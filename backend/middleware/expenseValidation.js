"use strict";

function badRequest(res, message) {
  return res.status(400).json({ success: false, message });
}

function validateExpense(req, res, next) {
  const body = req.body || {};
  const bookingId = Number(body.booking_id);
  const chargeId = Number(body.charge_id);
  const amount = Number(body.amount);
  // Existing mobile modal sends `notes`; accept `description` too.
  const descriptionValue = body.description ?? body.notes ?? "";
  const description = descriptionValue === null ? "" : String(descriptionValue).trim();
  const expenseDate = body.expense_date == null ? "" : String(body.expense_date).trim();

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return badRequest(res, "Valid booking_id is required.");
  }
  if (!Number.isSafeInteger(chargeId) || chargeId <= 0) {
    return badRequest(res, "Please select a valid expense category.");
  }
  if (body.amount == null || body.amount === "" ||
      !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99 ||
      !/^\d+(?:\.\d{1,2})?$/.test(String(body.amount))) {
    return badRequest(res, "Amount must be greater than zero and have at most 2 decimal places.");
  }
  // TEXT column allows more than the old VARCHAR(255); set a practical limit.
  if (description.length > 2000) {
    return badRequest(res, "Description cannot exceed 2000 characters.");
  }
  if (expenseDate) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate)) {
      return badRequest(res, "Expense date must be YYYY-MM-DD.");
    }
    const date = new Date(`${expenseDate}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== expenseDate) {
      return badRequest(res, "Invalid expense date.");
    }
  }

  req.expenseInput = {
    booking_id: bookingId,
    charge_id: chargeId,
    amount: Math.round(amount * 100) / 100,
    description: description || null,
    expense_date: expenseDate || null,
  };
  return next();
}

module.exports = { validateExpense };
