"use strict";
const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const { validatePayment } = require("../middleware/paymentValidation");
const { listPayments, createPayment } = require("../controllers/paymentController");
router.use(authenticateAdmin);
// Reuse existing payments sidebar/module permissions. No changes to AdminShell.
router.get("/", authorizeModule("payments", "can_view"), listPayments);
router.post("/", authorizeModule("payments", "can_add"), validatePayment, createPayment);
module.exports = router;
