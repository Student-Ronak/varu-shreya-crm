const express = require("express");
const driverAuth = require("../middleware/driverAuthMiddleware");
const controller = require("../controllers/driverTripController");

const router = express.Router();
router.get("/", driverAuth, controller.list);
module.exports = router;
