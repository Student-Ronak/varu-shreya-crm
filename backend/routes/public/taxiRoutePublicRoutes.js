"use strict";

const router = require("express").Router();

const {
  getPopularRoutes,
} = require("../../controllers/public/taxiRoutePublicController");

router.get("/popular", getPopularRoutes);

module.exports = router;
