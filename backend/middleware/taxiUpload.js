"use strict";
const multer = require("multer");
const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1},fileFilter(_req,file,cb){
  if(!["image/jpeg","image/png","image/webp"].includes(file.mimetype)) return cb(Object.assign(new Error("Only JPG, PNG, WEBP supported"),{status:400}));
  cb(null,true);
}}).single("image");
module.exports = (req,res,next)=> upload(req,res,err=>err?res.status(err.status||400).json({success:false,message:err.message}):next());
