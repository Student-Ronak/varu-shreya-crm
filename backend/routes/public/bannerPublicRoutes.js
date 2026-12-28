const router = require("express").Router();

const {
  getHomeBanners,
} = require("../../controllers/public/bannerPublicController");

router.get("/home", getHomeBanners);

module.exports = router;
