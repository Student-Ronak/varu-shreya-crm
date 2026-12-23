const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {randomUUID} = require('crypto');
const dir = path.join(path.resolve(process.env.UPLOAD_ROOT || path.join(__dirname,'../../uploads')), 'banners');
const types = {'image/jpeg':'.jpg','image/png':'.png','image/webp':'.webp','video/mp4':'.mp4','video/webm':'.webm'};
const upload = multer({storage:multer.diskStorage({destination(req,file,cb){fs.mkdir(dir,{recursive:true},err=>cb(err,dir));},filename(req,file,cb){cb(null,randomUUID()+types[file.mimetype]);}}),limits:{fileSize:50*1024*1024,files:1,fields:3},fileFilter(req,file,cb){if(!types[file.mimetype]) return cb(new Error('Unsupported media format')); cb(null,true);}}).single('media');
function remove(name){if(!name || !/^[a-zA-Z0-9_.-]+$/.test(name) || name==='.' || name==='..') return; fs.unlink(path.join(dir,name),err=>{if(err && err.code!=='ENOENT') console.error(err);});}
module.exports={dir,remove,upload(req,res,next){upload(req,res,err=>{if(err){remove(req.file?.filename);return res.status(400).json({success:false,message:err.message});}next();});}};
