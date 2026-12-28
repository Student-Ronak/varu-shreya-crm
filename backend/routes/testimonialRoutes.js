const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const { authorizeModule } = require("../middleware/permissionMiddleware");
const c = require("../controllers/testimonialController");
const { upload } = require("../middleware/testimonialUpload");
router.use(auth);
router.get("/", authorizeModule("testimonials", "can_view"), c.list);
router.get("/:id", authorizeModule("testimonials", "can_view"), c.one);
router.post("/", authorizeModule("testimonials", "can_add"), upload, c.create);
router.put(
  "/:id",
  authorizeModule("testimonials", "can_edit"),
  upload,
  c.update,
);
router.delete("/:id", authorizeModule("testimonials", "can_delete"), c.remove);
module.exports = router;
