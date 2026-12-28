"use strict";

const router = require("express").Router();

const c = require("../../controllers/public/publicBlogController");

router.get("/", c.listAll);

router.get("/:slug", c.getDetails);

module.exports = router;
