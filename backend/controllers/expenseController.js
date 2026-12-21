"use strict";

const db = require("../config/db");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const sharp = require("sharp");

// ====================================
// UPLOAD DIRECTORY
// ====================================

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);

const EXPENSE_UPLOAD_DIR = path.join(UPLOAD_ROOT, "expenses");

// ====================================
// ERROR HANDLER
// ====================================

function error(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function handleError(res, err, operation) {
  console.error(`[Expense] ${operation}:`, err);

  const status =
    err.status || (err.code === "ER_NO_REFERENCED_ROW_2" ? 400 : 500);

  return res.status(status).json({
    success: false,
    message:
      status !== 500 || process.env.NODE_ENV === "development"
        ? err.message
        : `Unable to ${operation.toLowerCase()}.`,
  });
}

// ====================================
// GET EXPENSE CATEGORIES
// ====================================

exports.getCharges = async (_req, res) => {
  try {
    const [charges] = await db.query(
      `SELECT id, name
       FROM tbl_charges
       WHERE is_active = 1
       ORDER BY name ASC`,
    );

    return res.json({
      success: true,
      charges,
    });
  } catch (err) {
    return handleError(res, err, "Load charges");
  }
};

// ====================================
// GET BOOKING EXPENSES
// ====================================

exports.getExpenses = async (req, res) => {
  const bookingId = Number(req.query.booking_id);

  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    return res.status(400).json({
      success: false,
      message: "Valid booking_id is required.",
    });
  }

  try {
    const [bookings] = await db.query(
      "SELECT id FROM tbl_booking WHERE id = ? LIMIT 1",
      [bookingId],
    );

    if (bookings.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    const [expenses] = await db.query(
      `SELECT
          e.id,
          e.booking_id,
          e.charge_id,
          c.name AS charge_name,
          e.driver_id,
          d.name AS driver_name,
          e.amount,
          e.description,
          e.description AS notes,
          e.expense_date,
          e.expense_image,
          e.created_at,
          e.updated_at
       FROM tbl_expense_details AS e
       INNER JOIN tbl_charges AS c
          ON c.id = e.charge_id
       LEFT JOIN tbl_driver AS d
          ON d.id = e.driver_id
       WHERE e.booking_id = ?
       ORDER BY e.expense_date DESC, e.id DESC`,
      [bookingId],
    );

    const [totals] = await db.query(
      `SELECT
          COALESCE(SUM(amount), 0) AS total_expense,
          COUNT(*) AS expense_count
       FROM tbl_expense_details
       WHERE booking_id = ?`,
      [bookingId],
    );

    return res.json({
      success: true,

      expenses: expenses.map((expense) => ({
        ...expense,

        expense_image_url: expense.expense_image
          ? `/api/expenses/${expense.id}/image`
          : null,
      })),

      total_expense: Number(totals[0].total_expense),

      expense_count: Number(totals[0].expense_count),
    });
  } catch (err) {
    return handleError(res, err, "Load expenses");
  }
};

// ====================================
// CREATE EXPENSE WITH IMAGE
// ====================================

exports.createExpense = async (req, res) => {
  let connection;
  let uploadedFilePath = null;
  let expenseImage = null;
  let committed = false;

  try {
    const input = req.expenseInput;

    if (!input) {
      throw error("Expense validation is missing.", 500);
    }

    // ====================================
    // SAVE OPTIONAL IMAGE
    // ====================================

    if (req.file) {
      if (!req.file.buffer) {
        throw error("Invalid expense image.");
      }

      await fs.promises.mkdir(EXPENSE_UPLOAD_DIR, {
        recursive: true,
      });

      const fileName = `${crypto.randomUUID()}.webp`;

      uploadedFilePath = path.join(EXPENSE_UPLOAD_DIR, fileName);

      let imageBuffer;

      try {
        imageBuffer = await sharp(req.file.buffer, {
          limitInputPixels: 40000000,
        })
          .rotate()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({
            quality: 85,
          })
          .toBuffer();
      } catch {
        throw error("Invalid or unsupported receipt image.");
      }

      await fs.promises.writeFile(uploadedFilePath, imageBuffer);

      // Save only filename in database
      expenseImage = fileName;
    }

    // ====================================
    // DATABASE TRANSACTION
    // ====================================

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [bookings] = await connection.query(
      `SELECT id, driver_id
       FROM tbl_booking
       WHERE id = ?
       LIMIT 1 FOR UPDATE`,
      [input.booking_id],
    );

    if (bookings.length === 0) {
      throw error("Booking not found.", 404);
    }

    const [charges] = await connection.query(
      `SELECT id, name
       FROM tbl_charges
       WHERE id = ?
       AND is_active = 1
       LIMIT 1`,
      [input.charge_id],
    );

    if (charges.length === 0) {
      throw error("Expense category not found or inactive.");
    }

    // ====================================
    // INSERT EXPENSE
    // ====================================

    const [result] = await connection.query(
      `INSERT INTO tbl_expense_details
        (
          booking_id,
          charge_id,
          driver_id,
          amount,
          description,
          expense_date,
          expense_image
        )
       VALUES (?, ?, ?, ?, ?, COALESCE(?, CURDATE()), ?)`,
      [
        input.booking_id,
        input.charge_id,
        bookings[0].driver_id || null,
        input.amount,
        input.description,
        input.expense_date,
        expenseImage,
      ],
    );

    await connection.commit();

    committed = true;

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
        expense_image: expenseImage,

        expense_image_url: expenseImage
          ? `/api/expenses/${result.insertId}/image`
          : null,
      },
    });
  } catch (err) {
    if (connection && !committed) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Expense rollback:", rollbackErr);
      }
    }

    // Delete uploaded image if database insert fails
    if (uploadedFilePath && !committed) {
      await fs.promises.unlink(uploadedFilePath).catch(() => {});
    }

    return handleError(res, err, "Create expense");
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ====================================
// VIEW EXPENSE IMAGE
// ====================================

exports.viewExpenseImage = async (req, res) => {
  try {
    const expenseId = Number(req.params.expenseId);

    if (!Number.isSafeInteger(expenseId) || expenseId <= 0) {
      throw error("Invalid expense ID.");
    }

    const [rows] = await db.query(
      `SELECT expense_image
       FROM tbl_expense_details
       WHERE id = ?
       LIMIT 1`,
      [expenseId],
    );

    if (!rows.length || !rows[0].expense_image) {
      throw error("Receipt image not found.", 404);
    }

    const fileName = path.basename(
      String(rows[0].expense_image).replace(/\\/g, "/"),
    );

    if (!/\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
      throw error("Invalid receipt image.", 404);
    }

    const imagePath = path.join(EXPENSE_UPLOAD_DIR, fileName);

    const exists = await fs.promises
      .access(imagePath, fs.constants.R_OK)
      .then(() => true)
      .catch(() => false);

    if (!exists) {
      throw error("Receipt image file not found.", 404);
    }

    res.setHeader("Cache-Control", "private, no-store");

    return res.sendFile(imagePath);
  } catch (err) {
    return handleError(res, err, "View expense image");
  }
};
