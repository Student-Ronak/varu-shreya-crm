"use strict";
const router=require("express").Router();
const authenticateAdmin=require("../middleware/authMiddleware");
const {authorizeModule}=require("../middleware/permissionMiddleware");
const c=require("../controllers/hotelEnquiryAdminController");
router.use(authenticateAdmin);
router.get("/",authorizeModule("hotel_enquiries","can_view"),c.listHotelEnquiries);
router.get("/:id",authorizeModule("hotel_enquiries","can_view"),c.getHotelEnquiry);
module.exports=router;
