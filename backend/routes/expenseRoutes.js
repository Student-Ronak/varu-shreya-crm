"use strict";

const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const { validateExpense } = require("../middleware/expenseValidation");
const {
  getCharges,
  getExpenses,
  createExpense,
} = require("../controllers/expenseController");

// Keep existing booking permissions; no AdminShell or role setup changes.
router.use(authenticateAdmin);
router.get("/charges", authorizeModule("bookings", "can_view"), getCharges);
router.get("/expenses", authorizeModule("bookings", "can_view"), getExpenses);
router.post("/expenses", authorizeModule("bookings", "can_edit"), validateExpense, createExpense);

module.exports = router;
