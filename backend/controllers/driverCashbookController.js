"use strict";

const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");
const { randomUUID } = require("crypto");
const sharp = require("sharp");
const expenseDir = path.resolve(__dirname, "../../uploads/expenses");

exports.listCharges = async (req, res) => {
  try {
    const [charges] = await db.query(
      "SELECT id, name FROM tbl_charges WHERE is_active=1 ORDER BY name ASC",
    );
    return res.json({ success: true, charges });
  } catch (err) {
    return handleError(res, "Charges read failed", err);
  }
};

const SOURCES = new Set(["client", "agency"]);
const MODES = new Set(["cash", "upi", "bank_transfer", "other"]);
const CATEGORIES = new Set([
  "fuel",
  "toll",
  "parking",
  "food",
  "hotel",
  "other",
]);
const MAX_AMOUNT = 9999999999.99;

function getContext(req) {
  const bookingId = Number(req.params.bookingId);
  const driverId = Number(req.driver?.driver_id);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0)
    return { error: 400, message: "Invalid booking ID" };
  if (!Number.isSafeInteger(driverId) || driverId <= 0)
    return { error: 401, message: "Driver login required" };
  return { bookingId, driverId };
}

async function checkOwnership(bookingId, driverId) {
  const [[driver]] = await db.query(
    "SELECT id FROM tbl_driver WHERE id=? AND is_active=1 LIMIT 1",
    [driverId],
  );
  if (!driver) return { error: 403, message: "Driver account unavailable" };
  const [[booking]] = await db.query(
    "SELECT id FROM tbl_booking WHERE id=? AND driver_id=? LIMIT 1",
    [bookingId, driverId],
  );
  if (!booking)
    return {
      error: 404,
      message: "Booking not assigned to your driver account",
    };
  return null;
}

function amountFrom(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^\d+(?:\.\d{1,2})?$/.test(value.trim()))
    return null;
  const amount = Number(value);
  return Number.isFinite(amount) &&
    amount > 0 &&
    amount <= MAX_AMOUNT &&
    Math.abs(Math.round(amount * 100) - amount * 100) < 1e-7
    ? amount
    : null;
}

function dateFrom(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return null;
  const [year, month, day] = value.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() + 1 !== month ||
    d.getUTCDate() !== day
  )
    return null;
  return value;
}

function shortText(value, max) {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return undefined;
  const s = value.trim();
  return s.length <= max ? s || null : undefined;
}

function handleError(res, label, err) {
  console.error(label, { code: err.code, message: err.message });
  // Schema errors normally mean the database migration was not applied.
  if (
    [
      "ER_BAD_FIELD_ERROR",
      "ER_NO_SUCH_TABLE",
      "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD",
      "ER_DATA_TOO_LONG",
      "ER_WARN_DATA_TRUNCATED",
    ].includes(err.code)
  ) {
    return res.status(503).json({
      success: false,
      message: "Cashbook database schema needs configuration",
    });
  }
  return res
    .status(500)
    .json({ success: false, message: "Unable to process cashbook request" });
}

// GET /api/driver-trips/:bookingId/payments
exports.listPayments = async (req, res) => {
  const ctx = getContext(req);
  if (ctx.error)
    return res.status(ctx.error).json({ success: false, message: ctx.message });
  try {
    const unauthorized = await checkOwnership(ctx.bookingId, ctx.driverId);
    if (unauthorized)
      return res
        .status(unauthorized.error)
        .json({ success: false, message: unauthorized.message });
    const [payments] = await db.query(
      `SELECT id, entry_type, received_from, amount,
              DATE_FORMAT(entry_date, '%Y-%m-%d') AS entry_date,
              payment_mode, reference_no, remarks
         FROM tbl_driver_advances
        WHERE booking_id=? AND driver_id=?
          AND ((entry_type='collection' AND received_from='client')
            OR (entry_type='advance' AND received_from='agency'))
        ORDER BY entry_date DESC, id DESC`,
      [ctx.bookingId, ctx.driverId],
    );
    return res.json({ success: true, payments });
  } catch (err) {
    return handleError(res, "Driver cashbook payments read failed", err);
  }
};

// POST /api/driver-trips/:bookingId/payments
exports.addPayment = async (req, res) => {
  const ctx = getContext(req);
  if (ctx.error)
    return res.status(ctx.error).json({ success: false, message: ctx.message });
  const source = req.body?.received_from;
  const mode = req.body?.payment_mode;
  const amount = amountFrom(req.body?.amount);
  const date = dateFrom(req.body?.entry_date);
  const reference = shortText(req.body?.reference_no, 120);
  const remarks = shortText(req.body?.remarks, 2000);
  if (
    !SOURCES.has(source) ||
    !MODES.has(mode) ||
    amount === null ||
    !date ||
    reference === undefined ||
    remarks === undefined
  ) {
    return res.status(422).json({
      success: false,
      message: "Valid source, amount, payment mode and date are required",
    });
  }
  try {
    const unauthorized = await checkOwnership(ctx.bookingId, ctx.driverId);
    if (unauthorized)
      return res
        .status(unauthorized.error)
        .json({ success: false, message: unauthorized.message });
    // A client collection is customer money. An agency advance is NOT customer revenue.
    // Do not also insert tbl_payment here: agency reconciliation must avoid double counting.
    const entryType = source === "client" ? "collection" : "advance";
    const [result] = await db.query(
      `INSERT INTO tbl_driver_advances
       (booking_id, driver_id, entry_type, received_from, amount, entry_date,
        payment_mode, reference_no, remarks, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      [
        ctx.bookingId,
        ctx.driverId,
        entryType,
        source,
        amount,
        `${date} 12:00:00`,
        mode,
        reference,
        remarks,
      ],
    );
    return res.status(201).json({
      success: true,
      message: "Payment recorded",
      id: result.insertId,
    });
  } catch (err) {
    return handleError(res, "Driver cashbook payment save failed", err);
  }
};

// Keep driver expenses compatible with the existing Admin Booking Expense module.
// Category IDs come from the existing active tbl_charges records.
const CHARGE_NAME_OPTIONS = {
  fuel: ["fuel", "diesel", "petrol", "fuel expense", "fuel expenses"],
  toll: ["toll", "toll tax", "toll charges", "toll expense"],
  parking: ["parking", "parking charges", "parking fee"],
  food: ["food", "driver food", "meal", "meals", "food expense"],
  hotel: ["hotel", "accommodation", "lodging", "hotel expense"],
  other: ["other", "others", "miscellaneous", "misc expense", "other expenses"],
};

function normalizeChargeName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function categoryFromChargeName(name) {
  const normalized = normalizeChargeName(name);
  for (const [category, names] of Object.entries(CHARGE_NAME_OPTIONS)) {
    if (names.includes(normalized)) return category;
  }
  return "other";
}

function resolveCharge(charges, category) {
  const options = CHARGE_NAME_OPTIONS[category] || [];
  for (const option of options) {
    const found = charges.find(
      (row) => normalizeChargeName(row.name) === option,
    );
    if (found) return found;
  }
  return null;
}

// GET /api/driver-trips/:bookingId/expenses
exports.listExpenses = async (req, res) => {
  const ctx = getContext(req);
  if (ctx.error)
    return res.status(ctx.error).json({ success: false, message: ctx.message });
  try {
    const unauthorized = await checkOwnership(ctx.bookingId, ctx.driverId);
    if (unauthorized)
      return res
        .status(unauthorized.error)
        .json({ success: false, message: unauthorized.message });
    const [expenses] = await db.query(
      `SELECT e.id, e.booking_id, e.driver_id, e.charge_id,
              c.name AS charge_name, e.amount, e.description, e.expense_image,
              DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date
         FROM tbl_expense_details e
         INNER JOIN tbl_charges c ON c.id=e.charge_id
        WHERE e.booking_id=? AND e.driver_id=?
        ORDER BY e.expense_date DESC, e.id DESC`,
      [ctx.bookingId, ctx.driverId],
    );
    return res.json({
      success: true,
      expenses: expenses.map((row) => ({
        ...row,
        category: categoryFromChargeName(row.charge_name),
        image_url:
          row.expense_image &&
          /^expenses\/[a-f0-9-]+\.webp$/.test(row.expense_image)
            ? `/api/driver-trips/${ctx.bookingId}/expenses/${row.id}/image`
            : null,
      })),
    });
  } catch (err) {
    return handleError(res, "Driver cashbook expenses read failed", err);
  }
};

// POST /api/driver-trips/:bookingId/expenses
exports.addExpense = async (req, res) => {
  const ctx = getContext(req);
  if (ctx.error)
    return res.status(ctx.error).json({ success: false, message: ctx.message });
  const category = String(req.body?.category || "").toLowerCase();
  const chargeId = Number(req.body?.charge_id);
  const hasChargeId = req.body?.charge_id != null;
  const amount = amountFrom(req.body?.amount);
  const date = dateFrom(req.body?.expense_date);
  const detail = shortText(req.body?.description, 2000);
  if (
    (hasChargeId
      ? !Number.isSafeInteger(chargeId) || chargeId <= 0
      : !CATEGORIES.has(category)) ||
    amount === null ||
    !date ||
    detail === undefined
  ) {
    return res.status(422).json({
      success: false,
      message: "Valid expense category, amount and date are required",
    });
  }

  let connection;
  let savedFile;
  let committed = false;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock the booking: ensure assignment has not changed during insertion.
    const [[booking]] = await connection.query(
      `SELECT b.id FROM tbl_booking b
       INNER JOIN tbl_driver d ON d.id=b.driver_id AND d.is_active=1
       WHERE b.id=? AND b.driver_id=? LIMIT 1 FOR UPDATE`,
      [ctx.bookingId, ctx.driverId],
    );
    if (!booking) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Booking not assigned to your active driver account",
      });
    }

    const [charges] = await connection.query(
      "SELECT id, name FROM tbl_charges WHERE is_active=1 ORDER BY id ASC",
    );
    const charge = hasChargeId
      ? charges.find((row) => Number(row.id) === chargeId)
      : resolveCharge(charges, category);
    if (!charge) {
      await connection.rollback();
      return res.status(422).json({
        success: false,
        message: `No active '${category}' category is configured in tbl_charges. Ask admin to add or map it.`,
        available_charges: charges.map((row) => ({
          id: row.id,
          name: row.name,
        })),
      });
    }

    let imagePath = null;
    if (req.file) {
      let bytes;
      try {
        bytes = await sharp(req.file.buffer, { limitInputPixels: 25000000 })
          .rotate()
          .resize({
            width: 1800,
            height: 1800,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer();
      } catch (err) {
        await connection.rollback();
        return res
          .status(422)
          .json({ success: false, message: "Invalid receipt image" });
      }
      await fs.mkdir(expenseDir, { recursive: true });
      const filename = randomUUID() + ".webp";
      savedFile = path.join(expenseDir, filename);
      await fs.writeFile(savedFile, bytes, { flag: "wx" });
      imagePath = "expenses/" + filename;
    }
    const [result] = await connection.query(
      `INSERT INTO tbl_expense_details
         (booking_id, charge_id, driver_id, amount, description, expense_date, expense_image)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [ctx.bookingId, charge.id, ctx.driverId, amount, detail, date, imagePath],
    );
    await connection.commit();
    committed = true;
    return res.status(201).json({
      success: true,
      message: "Expense added successfully",
      id: result.insertId,
      expense: {
        id: result.insertId,
        booking_id: ctx.bookingId,
        driver_id: ctx.driverId,
        charge_id: charge.id,
        charge_name: charge.name,
        category: categoryFromChargeName(charge.name),
        expense_image: imagePath,
        amount,
        description: detail,
        expense_date: date,
      },
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Expense rollback:", rollbackErr);
      }
    }
    return handleError(res, "Driver cashbook expense save failed", err);
  } finally {
    if (connection) connection.release();
    if (!committed && savedFile)
      await fs.unlink(savedFile).catch(console.error);
  }
};

exports.viewExpenseImage = async (req, res) => {
  const ctx = getContext(req);
  if (ctx.error)
    return res.status(ctx.error).json({ success: false, message: ctx.message });
  try {
    const unauthorized = await checkOwnership(ctx.bookingId, ctx.driverId);
    if (unauthorized)
      return res
        .status(unauthorized.error)
        .json({ success: false, message: unauthorized.message });
    const [[row]] = await db.query(
      "SELECT expense_image FROM tbl_expense_details WHERE id=? AND booking_id=? AND driver_id=?",
      [req.params.expenseId, ctx.bookingId, ctx.driverId],
    );
    if (!row || !/^expenses\/[a-f0-9-]+\.webp$/.test(row.expense_image || ""))
      return res.sendStatus(404);
    res.set("Cache-Control", "private, no-store");
    return res.sendFile(
      path.join(expenseDir, path.basename(row.expense_image)),
      (err) => {
        if (err && !res.headersSent) res.sendStatus(404);
      },
    );
  } catch (err) {
    return handleError(res, "Receipt read failed", err);
  }
};
