"use strict";
const db = require("../config/db");
const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");
const crypto = require("crypto");
const ROOT=path.resolve(process.env.UPLOAD_ROOT||path.join(__dirname,"../../uploads"));
const fail=(message,status=400)=>Object.assign(new Error(message),{status});
const id=v=>Number.isSafeInteger(Number(v))&&Number(v)>0?Number(v):null;
const optionalId=v=>v==null||String(v).trim()===""?null:id(v);
const number=(v,key,{min=0,max=999999999,nullable=false,integer=false}={})=>{
  if((v==null||String(v).trim()==="")&&nullable)return null;
  const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isSafeInteger(n))) throw fail(`Invalid ${key}`);
  return n;
};
const text=(v,max=255)=>String(v??"").trim().slice(0,max);
const slug=v=>text(v,300).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const bool=v=>["1",1,true,"true"].includes(v)?1:0;
const error=(res,e)=>{console.error("Taxi CRUD:",e);return res.status(e.code==="ER_DUP_ENTRY"?409:e.status||500).json({success:false,message:e.code==="ER_DUP_ENTRY"?"Duplicate unique value":e.status?e.message:"Unable to process taxi request"});};
async function labelColumn(table){ const [cols]=await db.query(`SHOW COLUMNS FROM \`${table}\``);const fields=cols.map(c=>c.Field);
 return ["name","type_name","trip_type_name","cab_type_name","trip_type","cab_type","title","label"].find(x=>fields.includes(x)) || null;
}
async function lookup(table){ const col=await labelColumn(table); if(!col)throw fail(`No label column in ${table}`,500);
 const [rows]=await db.query(`SELECT id,\`${col}\` AS name FROM \`${table}\` ORDER BY name`);return rows;
}
async function exists(table,value){const [rows]=await db.query(`SELECT id FROM \`${table}\` WHERE id=? LIMIT 1`,[value]);return !!rows.length;}
async function saveImage(file,folder,prefix){if(!file)return null;
 const meta=await sharp(file.buffer,{limitInputPixels:12000000}).metadata().catch(()=>null);
 if(!meta||!["jpeg","png","webp"].includes(meta.format))throw fail("Invalid image content");
 const dest=path.join(ROOT,folder);await fs.mkdir(dest,{recursive:true});
 const filename=`${prefix}-${crypto.randomUUID()}.webp`;
 const bytes=await sharp(file.buffer,{limitInputPixels:12000000}).rotate().resize({width:1400,height:1100,fit:"inside",withoutEnlargement:true}).webp({quality:83}).toBuffer();
 await fs.writeFile(path.join(dest,filename),bytes,{flag:"wx"});return filename; // ONLY filename in DB
}
async function discardImage(file,folder,prefix){if(!file)return;
 const filename=path.posix.basename(String(file).replace(/\\/g,"/"));
 if(!new RegExp(`^${prefix}-[a-f0-9-]+\\.webp$`,"i").test(filename))return;
 await fs.unlink(path.join(ROOT,folder,filename)).catch(e=>{if(e.code!=="ENOENT")console.error("Taxi image cleanup:",e)});
}
module.exports={db,fail,id,optionalId,number,text,slug,bool,error,lookup,exists,saveImage,discardImage};
