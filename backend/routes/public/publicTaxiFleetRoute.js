"use strict";
const router = require("express").Router();
const controller = require("../../controllers/public/publicTaxiFleetController");
router.get("/", controller.listFeatured);
router.get("/:slug", controller.getDetails);
module.exports = router;
