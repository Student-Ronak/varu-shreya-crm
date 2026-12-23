"use strict";
const express = require("express");
const router = express.Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const upload = require("../middleware/tourCategoryUpload");
const c = require("../controllers/tourCategoryController");
router.use(authenticateAdmin);
// Use the dedicated Categories module from tbl_admin_modules (module_key='categories').
router.get("/", authorizeModule("categories", "can_view"), c.list);
router.get("/:id", authorizeModule("categories", "can_view"), c.getOne);
router.post("/", authorizeModule("categories", "can_add"), upload.single("image"), c.create);
router.put("/:id", authorizeModule("categories", "can_edit"), upload.single("image"), c.update);
router.patch("/:id/status", authorizeModule("categories", "can_status"), c.changeStatus);
module.exports = router;
