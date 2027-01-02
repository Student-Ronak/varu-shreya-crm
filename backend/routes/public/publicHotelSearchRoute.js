"use strict";
const router=require("express").Router();
const controller=require("../../controllers/public/publicHotelSearchController");
const hits=new Map();
router.use((req,res,next)=>{
  const now=Date.now(),key=req.ip||"unknown";
  if(hits.size>=1000){
    for(const [ip,v] of hits)if(v.until<=now)hits.delete(ip);
    if(hits.size>=1000&&!hits.has(key))return res.status(429).json({success:false,message:"Hotel search is busy."});
  }
  let slot=hits.get(key);
  if(!slot||slot.until<=now)slot={n:0,until:now+60000};
  if(++slot.n>10)return res.status(429).json({success:false,message:"Too many hotel requests. Try in a minute."});
  hits.set(key,slot);next();
});
router.post("/search",controller.search);
router.post("/details",controller.details);
module.exports=router;
