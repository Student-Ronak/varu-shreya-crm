"use strict";
const router = require("express").Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const controller = require("../controllers/generalEnquiryAdminController");

router.use(authenticateAdmin);
router.get("/", authorizeModule("general_enquiries", "can_view"), controller.list);
router.get("/:id", authorizeModule("general_enquiries", "can_view"), controller.details);
// Match your existing RBAC edit permission key if different.
router.patch("/:id/status", authorizeModule("general_enquiries", "can_view"), authorizeModule("general_enquiries", "can_edit"), controller.updateStatus);
module.exports = router;
