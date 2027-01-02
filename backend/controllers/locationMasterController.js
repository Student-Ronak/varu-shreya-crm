"use strict";
const db = require("../config/db");
const err = (status, message) => Object.assign(new Error(message), { status });
const idOf = v => { const n=Number(v); if(!Number.isSafeInteger(n)||n<1)throw err(400,"Invalid ID."); return n; };
const cleanName = v => { if(typeof v!=="string"||!v.trim()||v.trim().length>100)throw err(400,"Enter a name (maximum 100 characters).");return v.trim().replace(/\s+/g," "); };
const activeOf = v => { if(v===1||v==="1"||v===true)return 1;if(v===0||v==="0"||v===false)return 0;throw err(400,"Invalid status."); };
const int=(v,d,max)=>Math.max(1,Math.min(max,parseInt(v,10)||d));
const like=s=>"%"+s.replace(/[!%_]/g,c=>"!"+c)+"%";
const handler=fn=>async(req,res)=>{try{await fn(req,res);}catch(e){if(!e.status)console.error("[Location Master]",e.code||e.message);const duplicate=e.code==="ER_DUP_ENTRY";res.status(e.status||(duplicate?409:500)).json({success:false,message:e.status?e.message:duplicate?"A record with this name already exists.":"Unable to process location master."});}};
async function transaction(fn){
  const c=await db.getConnection();
  try{await c.beginTransaction();const value=await fn(c);await c.commit();return value;}
  catch(e){await c.rollback();throw e;}
  finally{c.release();}
}
async function state(c,id,lock=false){
  const [rows]=await c.query("SELECT id,name,is_active FROM tbl_state WHERE id=?"+(lock?" FOR UPDATE":""),[id]);
  if(!rows.length)throw err(404,"State not found.");return rows[0];
}
async function city(c,id,lock=false){
  const [rows]=await c.query("SELECT id,name,state_id,is_active FROM tbl_city WHERE id=?"+(lock?" FOR UPDATE":""),[id]);
  if(!rows.length)throw err(404,"City not found.");return rows[0];
}
async function duplicate(c,isCity,name,stateId,except=0){
  const [rows]=await c.query(isCity?"SELECT id FROM tbl_city WHERE LOWER(TRIM(name))=LOWER(?) AND state_id=? AND id<>? LIMIT 1":"SELECT id FROM tbl_state WHERE LOWER(TRIM(name))=LOWER(?) AND id<>? LIMIT 1",isCity?[name,stateId,except]:[name,except]);
  if(rows.length)throw err(409,isCity?"This city already exists in the selected state.":"This state already exists.");
}
function list(isCity){return handler(async(req,res)=>{
  const page=int(req.query.page,1,1000000),limit=int(req.query.limit,15,100),where=[],args=[];
  const search=String(req.query.search||"").trim().slice(0,100);
  const alias=isCity?"c":"s";
  if(search){where.push(isCity?"(c.name LIKE ? ESCAPE '!' OR s.name LIKE ? ESCAPE '!')":"s.name LIKE ? ESCAPE '!'");args.push(like(search));if(isCity)args.push(like(search));}
  if(req.query.status!==undefined&&req.query.status!==""){where.push(alias+".is_active=?");args.push(activeOf(req.query.status));}
  if(isCity&&req.query.state_id){where.push("c.state_id=?");args.push(idOf(req.query.state_id));}
  const from=isCity?"tbl_city c LEFT JOIN tbl_state s ON s.id=c.state_id":"tbl_state s";
  const clause=where.length?" WHERE "+where.join(" AND "):"";
  const [[count]]=await db.query("SELECT COUNT(*) AS total,COALESCE(SUM("+alias+".is_active=1),0) AS active FROM "+from+clause,args);
  const [rows]=await db.query("SELECT "+(isCity?"c.id,c.name,c.state_id,c.is_active,s.name AS state_name,s.is_active AS state_active":"s.id,s.name,s.is_active")+" FROM "+from+clause+" ORDER BY "+alias+".name ASC,"+alias+".id ASC LIMIT ? OFFSET ?",[...args,limit,(page-1)*limit]);
  const total=Number(count.total),active=Number(count.active);
  res.json({success:true,rows,stats:{total,active,inactive:total-active},pagination:{page,limit,total,total_pages:Math.ceil(total/limit)}});
});}
exports.listStates=list(false);
exports.listCities=list(true);
// City module's protected dropdown includes inactive states for filtering/old rows.
exports.stateOptions=handler(async(req,res)=>{const [states]=await db.query("SELECT id,name,is_active FROM tbl_state ORDER BY name ASC,id ASC");res.json({success:true,states});});
exports.createState=handler(async(req,res)=>{
  const name=cleanName(req.body?.name);
  await duplicate(db,false,name,null);
  const [result]=await db.query("INSERT INTO tbl_state (name,is_active) VALUES (?,1)",[name]);
  res.status(201).json({success:true,message:"State added.",id:result.insertId});
});
exports.updateState=handler(async(req,res)=>{
  const id=idOf(req.params.id),name=cleanName(req.body?.name);
  await state(db,id);await duplicate(db,false,name,null,id);
  await db.query("UPDATE tbl_state SET name=? WHERE id=?",[name,id]);
  res.json({success:true,message:"State updated."});
});
exports.statusState=handler(async(req,res)=>{
  const id=idOf(req.params.id),active=activeOf(req.body?.is_active);
  await transaction(async c=>{
    await state(c,id,true);
    if(!active){const [rows]=await c.query("SELECT id FROM tbl_city WHERE state_id=? AND is_active=1 LIMIT 1 FOR UPDATE",[id]);if(rows.length)throw err(409,"Deactivate the active cities in this state first.");}
    await c.query("UPDATE tbl_state SET is_active=? WHERE id=?",[active,id]);
  });
  res.json({success:true,message:"State status updated."});
});
exports.createCity=handler(async(req,res)=>{
  const name=cleanName(req.body?.name),stateId=idOf(req.body?.state_id);
  const id=await transaction(async c=>{
    const parent=await state(c,stateId,true);
    if(Number(parent.is_active)!==1)throw err(409,"Choose an active state.");
    await duplicate(c,true,name,stateId);
    const [result]=await c.query("INSERT INTO tbl_city (name,state_id,is_active) VALUES (?,?,1)",[name,stateId]);
    return result.insertId;
  });
  res.status(201).json({success:true,message:"City added.",id});
});
exports.updateCity=handler(async(req,res)=>{
  const id=idOf(req.params.id),name=cleanName(req.body?.name);
  const existing=await city(db,id);
  if(req.body?.state_id!==undefined&&idOf(req.body.state_id)!==Number(existing.state_id))throw err(409,"Existing cities cannot be moved to another state because related records may use both IDs.");
  await transaction(async c=>{
    await state(c,existing.state_id,true);
    await city(c,id,true);
    await duplicate(c,true,name,existing.state_id,id);
    await c.query("UPDATE tbl_city SET name=? WHERE id=?",[name,id]);
  });
  res.json({success:true,message:"City updated."});
});
exports.statusCity=handler(async(req,res)=>{
  const id=idOf(req.params.id),active=activeOf(req.body?.is_active),existing=await city(db,id);
  await transaction(async c=>{
    const parent=await state(c,existing.state_id,true);
    await city(c,id,true);
    if(active&&Number(parent.is_active)!==1)throw err(409,"Activate the parent state first.");
    await c.query("UPDATE tbl_city SET is_active=? WHERE id=?",[active,id]);
  });
  res.json({success:true,message:"City status updated."});
});
