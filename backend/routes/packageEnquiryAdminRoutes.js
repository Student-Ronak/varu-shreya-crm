const router = require("express").Router();
const authenticateAdmin = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const {
  listPackageEnquiries,
  getPackageEnquiry,
} = require("../controllers/packageEnquiryAdminController");

// Uses the existing 'packages' module permission; verify your tbl_admin_modules.module_key.
// These routes are intentionally READ ONLY; the public enquiry submit route is untouched.
router.use(authenticateAdmin);
router.get("/", authorizeModule("packages", "can_view"), listPackageEnquiries);
router.get("/:id", authorizeModule("packages", "can_view"), getPackageEnquiry);

module.exports = router;
