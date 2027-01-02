"use strict";
const multer=require("multer");
const upload=multer({
  storage:multer.memoryStorage(),
  limits:{fileSize:5*1024*1024,files:1,fields:8,fieldSize:50000,parts:10},
  fileFilter(_req,file,cb){
    if(!["image/jpeg","image/png","image/webp"].includes(file.mimetype))return cb(new Error("Only JPG, PNG and WebP images are allowed."));
    cb(null,true);
  }
}).single("image");
module.exports=(req,res,next)=>upload(req,res,e=>{
  if(e)return res.status(400).json({success:false,message:e.code==="LIMIT_FILE_SIZE"?"Image must be 5 MB or smaller.":e.message||"Invalid image upload."});
  next();
});
