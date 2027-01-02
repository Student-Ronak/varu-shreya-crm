"use strict";
const db=require("../config/db"),fs=require("fs/promises"),path=require("path"),crypto=require("crypto"),sharp=require("sharp");
const DIR=path.join(path.resolve(process.env.UPLOAD_ROOT||path.join(__dirname,"../../uploads")),"destinations");
const fail=(status,message)=>Object.assign(Error(message),{status});
const idOf=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<=0)throw fail(400,"Invalid destination ID.");return n;};
const str=(v,max,label,required=false)=>{if(v===undefined||v===null)v="";if(typeof v!=="string"||v.trim().length>max||required&&!v.trim())throw fail(400,"Invalid "+label+".");return v.trim();};
const slugify=s=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const binary=v=>{if([1,"1",true].includes(v))return 1;if([0,"0",false].includes(v))return 0;throw fail(400,"Invalid status.");};
const int=(v,d,max)=>Math.max(1,Math.min(max,parseInt(v,10)||d));
const like=s=>"%"+s.replace(/[!%_]/g,c=>"!"+c)+"%";
const SELECT="id,name,slug,state,country,description,image,is_featured,is_active,sort_order,created_at,updated_at";
const wrap=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){if(!e.status)console.error("[Destination Master]",e.code||e.message);const unique=e.code==="ER_DUP_ENTRY";res.status(e.status||(unique?409:500)).json({success:false,message:e.status?e.message:unique?"This slug already exists.":"Unable to process destination."});}};
function parse(b){
  const name=str(b?.name,150,"name",true),slug=slugify(str(b?.slug,180,"slug")||name);
  if(!slug||slug.length>180)throw fail(400,"A valid English slug is required.");
  const state=str(b?.state,100,"state",true),country=str(b?.country,100,"country",true),description=str(b?.description,10000,"description");
  const sort=Number(b?.sort_order??0);
  if(!Number.isInteger(sort)||sort<0||sort>1000000)throw fail(400,"Invalid sort order.");
  return [name,slug,state,country,description,sort];
}
async function find(id){const [rows]=await db.query("SELECT "+SELECT+" FROM tbl_destination WHERE id=? LIMIT 1",[id]);if(!rows.length)throw fail(404,"Destination not found.");return rows[0];}
async function checkSlug(slug,id=0){const [rows]=await db.query("SELECT id FROM tbl_destination WHERE slug=? AND id<>? LIMIT 1",[slug,id]);if(rows.length)throw fail(409,"This slug already exists. Use a different slug.");}
async function saveImage(file){
  if(!file)return null;
  let bytes;
  try{
    const meta=await sharp(file.buffer,{limitInputPixels:12000000}).metadata();
    if(!["jpeg","png","webp"].includes(meta.format))throw Error("format");
    bytes=await sharp(file.buffer,{limitInputPixels:12000000}).rotate().resize({width:1600,height:1200,fit:"inside",withoutEnlargement:true}).webp({quality:83}).toBuffer();
  }catch{throw fail(400,"Invalid image content or image is too large. Choose a JPG, PNG or WebP photo.");}
  await fs.mkdir(DIR,{recursive:true});
  const filename="destination-"+crypto.randomUUID()+".webp";
  await fs.writeFile(path.join(DIR,filename),bytes,{flag:"wx"});
  return filename;
}
async function discard(file){if(file)await fs.unlink(path.join(DIR,file)).catch(()=>{});}
exports.list=wrap(async(req,res)=>{
  const page=int(req.query.page,1,1000000),limit=int(req.query.limit,15,100),where=[],args=[];
  const search=String(req.query.search||"").trim().slice(0,150);
  if(search){where.push("(name LIKE ? ESCAPE '!' OR state LIKE ? ESCAPE '!' OR country LIKE ? ESCAPE '!' OR slug LIKE ? ESCAPE '!')");args.push(...Array(4).fill(like(search)));}
  if(req.query.status!==undefined&&req.query.status!==""){where.push("is_active=?");args.push(binary(req.query.status));}
  if(req.query.featured!==undefined&&req.query.featured!==""){where.push("is_featured=?");args.push(binary(req.query.featured));}
  const clause=where.length?" WHERE "+where.join(" AND "):"";
  const [[counts]]=await db.query("SELECT COUNT(*) total,COALESCE(SUM(is_active=1),0) active,COALESCE(SUM(is_featured=1),0) featured FROM tbl_destination"+clause,args);
  const [rows]=await db.query("SELECT "+SELECT+" FROM tbl_destination"+clause+" ORDER BY sort_order ASC,id DESC LIMIT ? OFFSET ?",[...args,limit,(page-1)*limit]);
  const total=Number(counts.total),active=Number(counts.active);
  res.json({success:true,rows,stats:{total,active,inactive:total-active,featured:Number(counts.featured)},pagination:{page,limit,total,total_pages:Math.ceil(total/limit)}});
});
exports.states=wrap(async(req,res)=>{const [states]=await db.query("SELECT id,name FROM tbl_state WHERE is_active=1 ORDER BY name");res.json({success:true,states});});
exports.getOne=wrap(async(req,res)=>res.json({success:true,destination:await find(idOf(req.params.id))}));
exports.create=wrap(async(req,res)=>{
  const fields=parse(req.body);await checkSlug(fields[1]);let image;
  try{
    image=await saveImage(req.file);
    const [result]=await db.query("INSERT INTO tbl_destination(name,slug,state,country,description,sort_order,image,is_featured,is_active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,0,1,NOW(),NOW())",[...fields,image]);
    res.status(201).json({success:true,id:result.insertId,message:"Destination added."});
  }catch(e){await discard(image);throw e;}
});
exports.update=wrap(async(req,res)=>{
  const id=idOf(req.params.id),existing=await find(id),fields=parse(req.body);await checkSlug(fields[1],id);let image;
  try{
    image=await saveImage(req.file);
    const [result]=await db.query("UPDATE tbl_destination SET name=?,slug=?,state=?,country=?,description=?,sort_order=?,image=?,updated_at=NOW() WHERE id=?",[...fields,image||existing.image,id]);
    if(!result.affectedRows)await find(id);
    res.json({success:true,message:"Destination updated."});
  }catch(e){await discard(image);throw e;}
  // Intentionally retain old file: existing website references may still use it.
});
exports.status=wrap(async(req,res)=>{
  const id=idOf(req.params.id),value=binary(req.body?.is_active);await find(id);
  await db.query("UPDATE tbl_destination SET is_active=?,updated_at=NOW() WHERE id=?",[value,id]);
  res.json({success:true,message:"Destination status updated."});
});
exports.featured=wrap(async(req,res)=>{
  const id=idOf(req.params.id),value=binary(req.body?.is_featured);await find(id);
  await db.query("UPDATE tbl_destination SET is_featured=?,updated_at=NOW() WHERE id=?",[value,id]);
  res.json({success:true,message:"Featured status updated."});
});
