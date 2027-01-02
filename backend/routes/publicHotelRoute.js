"use strict";
const router = require("express").Router();
const controller = require("../../controllers/public/publicHotelController");

router.get("/", controller.list);
router.get("/:slug", controller.getDetails);
router.post("/:slug/enquiry", controller.submitEnquiry);

module.exports = router;
