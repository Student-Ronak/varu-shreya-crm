"use strict";
const service=require("../../services/hotel/serpapiHotelService");
const bad=message=>Object.assign(new Error(message),{status:400});
function count(v, fallback, min, max, field){
  v=v??fallback;
  if(!Number.isInteger(v)||v<min||v>max)throw bad("Invalid "+field+".");
  return v;
}
function day(v){
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))throw bad("Invalid stay date.");
  const d=new Date(v+"T00:00:00Z");
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v)throw bad("Invalid stay date.");
  return v;
}
function todayIndia(){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  return ["year","month","day"].map(k=>parts.find(p=>p.type===k).value).join("-");
}
function token(v,name,required=false){
  if(v==null||v===""){if(required)throw bad(name+" is required.");return undefined;}
  if(typeof v!=="string"||v.length>4096||!/^[A-Za-z0-9_+\/=.-]+$/.test(v))throw bad("Invalid "+name+".");
  return v;
}
function common(b){
  const check_in_date=day(b.check_in_date),check_out_date=day(b.check_out_date);
  if(check_in_date<todayIndia()||check_out_date<=check_in_date)throw bad("Please select valid check-in and check-out dates.");
  const adults=count(b.adults,2,1,16,"adults"),children=count(b.children,0,0,8,"children");
  const children_ages=b.children_ages??[];
  if(!Array.isArray(children_ages)||children_ages.length!==children||children_ages.some(a=>!Number.isInteger(a)||a<0||a>17))throw bad("Enter one valid age for each child.");
  return {check_in_date,check_out_date,adults,children,children_ages};
}
function handle(res,e){
  const status=[400,404,429,502,503].includes(e.status)?e.status:500;
  return res.status(status).json({success:false,message:status===500?"Unable to fetch hotels.":e.message});
}
exports.search=async(req,res)=>{
  try{
    const b=req.body||{},q=typeof b.q==="string"?b.q.trim():"";
    if(q.length<2||q.length>120)throw bad("Enter a valid destination or hotel name.");
    const data=await service.search({...common(b),q,next_page_token:token(b.next_page_token,"page token")});
    return res.json({success:true,...data});
  }catch(e){return handle(res,e);}
};
exports.details=async(req,res)=>{
  try{
    const b=req.body||{};
    const data=await service.details({...common(b),property_token:token(b.property_token,"property token",true)});
    return res.json({success:true,...data});
  }catch(e){return handle(res,e);}
};
