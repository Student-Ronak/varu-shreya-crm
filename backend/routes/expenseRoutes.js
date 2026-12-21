"use strict";

const express = require("express");
const router = express.Router();

const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const { validateExpense } = require("../middleware/expenseValidation");

const expenseImageUpload = require("../middleware/expenseImageUpload");

const {
  getCharges,
  getExpenses,
  createExpense,
  viewExpenseImage,
} = require("../controllers/expenseController");

router.use(authenticateAdmin);

// Expense Categories
router.get("/charges", authorizeModule("bookings", "can_view"), getCharges);

// Expense List
router.get("/expenses", authorizeModule("bookings", "can_view"), getExpenses);

// Add Expense With Optional Image
router.post(
  "/expenses",
  authorizeModule("bookings", "can_edit"),
  expenseImageUpload,
  validateExpense,
  createExpense,
);

// View Expense Receipt
router.get(
  "/expenses/:expenseId/image",
  authorizeModule("bookings", "can_view"),
  viewExpenseImage,
);

module.exports = router;
