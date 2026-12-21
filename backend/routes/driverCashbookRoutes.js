"use strict";
const path = require("path");
const fs = require("fs");
const express = require("express");
const driverAuth = require("../middleware/driverAuthMiddleware");
const expenseImageUpload = require("../middleware/expenseImageUpload");
const cashbook = require("../controllers/driverCashbookController");

const router = express.Router();

router.use(driverAuth);

// Expense Types
router.get("/charges", cashbook.listCharges);

// Payments
router.get("/:bookingId/payments", cashbook.listPayments);
router.post("/:bookingId/payments", cashbook.addPayment);

// Expenses
router.get("/:bookingId/expenses", cashbook.listExpenses);

router.post("/:bookingId/expenses", expenseImageUpload, cashbook.addExpense);

// View Expense Image
router.get("/:bookingId/expenses/:expenseId/image", cashbook.viewExpenseImage);

module.exports = router;
