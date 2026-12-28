"use strict";

const router = require("express").Router();
const controller = require("../../controllers/public/publicContactEnquiryController");

router.post("/", controller.create);

module.exports = router;
