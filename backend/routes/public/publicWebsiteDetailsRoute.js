"use strict";

const router = require("express").Router();
const controller = require("../../controllers/public/publicWebsiteDetailsController");

router.get("/", controller.getWebsiteDetails);
router.get("/images/:field", controller.getWebsiteImage);

module.exports = router;
