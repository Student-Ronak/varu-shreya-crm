"use strict";
const router = require("express").Router();
const controller = require("../../controllers/public/publicHotelController");
router.get("/", controller.list);
module.exports = router;
