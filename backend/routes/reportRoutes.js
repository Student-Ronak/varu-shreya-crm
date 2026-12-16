"use strict";
const express = require("express");
const authenticateAdmin = require("../middleware/authMiddleware");
const {authorizeModule} = require("../middleware/permissionMiddleware");
const {getOverview} = require("../controllers/reportController");
const router = express.Router();
router.use(authenticateAdmin);
router.get("/overview",authorizeModule("reports","can_view"),getOverview);
module.exports = router;
