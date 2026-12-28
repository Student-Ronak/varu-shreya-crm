"use strict";

const router = require("express").Router();

const c = require("../../controllers/public/publicTourPackageController");

router.get("/popular", c.popularPackages);
router.get("/", c.listAll);
router.post("/enquiry", c.submitEnquiry);
router.get("/faqs", c.getFaqs);
router.get("/:slug", c.getDetails);
module.exports = router;
