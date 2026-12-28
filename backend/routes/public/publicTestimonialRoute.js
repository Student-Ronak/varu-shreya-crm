"use strict";

const router = require("express").Router();
const c = require("../../controllers/public/publicTestimonialController");

router.get("/", c.list);

module.exports = router;
