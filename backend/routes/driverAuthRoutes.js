const express = require("express");

const router = express.Router();

const driverAuthController = require("../controllers/driverAuthController");

const driverAuthMiddleware = require("../middleware/driverAuthMiddleware");

// Driver login
router.post("/login", driverAuthController.login);

// Driver session/profile
router.get("/me", driverAuthMiddleware, driverAuthController.me);

// Driver logout
router.post("/logout", driverAuthController.logout);

module.exports = router;
