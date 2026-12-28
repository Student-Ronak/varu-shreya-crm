"use strict";

const router = require("express").Router();
const controller = require("../../controllers/public/taxiListingPublicController");

router.get("/:slug", controller.getByRouteSlug);

module.exports = router;
