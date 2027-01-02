"use strict";
const db = require("../config/db");

const SERVICES = new Set(["Cabs & Transfers", "Hotels & Stays", "Tirth Yatra", "Holiday Packages", "Other Travel Enquiry", "Flight Enquiry"]);
const STATUSES = new Set(["New", "Contacted", "Confirmed", "Closed"]);
const CATEGORY = "CASE WHEN e.service = 'Other Travel Enquiry' AND e.message LIKE 'Hello Varu Shreya, I would like to enquire about this flight.%' THEN 'Flight Enquiry' ELSE e.service END";
const dateValid = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && s >= "1000-01-01" && !Number.isNaN(Date.parse(s+"T00:00:00Z")) && new Date(s+"T00:00:00Z").toISOString().slice(0,10) === s;
const int = (val, fallback, max) => Math.max(1, Math.min(max, parseInt(val,10)||fallback));
const escapeLike = s => s.replace(/[!%_]/g, c => "!"+c);

async function columns() {
  const [rows] = await db.query("SHOW COLUMNS FROM tbl_contact_enquiry");
  const names = new Set(rows.map(r=>r.Field));
  return { status: names.has("enquiry_status"), createdAt: names.has("created_at") };
}
function fields(schema) {
  return "e.id, e.name, e.mobile, e.email, e.service, DATE_FORMAT(e.travel_date,'%Y-%m-%d') AS travel_date, e.travellers, e.message, "+CATEGORY+" AS enquiry_type, "+(schema.status?"e.enquiry_status":"NULL")+" AS enquiry_status, "+(schema.createdAt?"e.created_at":"NULL")+" AS created_at";
}
const fail=(res,e,msg)=>{console.error("[General Enquiries]",e.code||e.message);return res.status(500).json({success:false,message:msg});};

exports.list = async (req,res) => {
  try {
    const schema=await columns();
    const page=int(req.query.page,1,1000000), limit=int(req.query.limit,10,100);
    const search=String(req.query.search||"").trim().slice(0,150);
    const type=String(req.query.service||""), status=String(req.query.status||"");
    const from=String(req.query.date_from||""), to=String(req.query.date_to||"");
    if(type&&!SERVICES.has(type)||status&&(!schema.status||!STATUSES.has(status))||[from,to].some(d=>d&&!dateValid(d))||from&&to&&from>to)
      return res.status(400).json({success:false,message:"Invalid filters."});
    const where=[], args=[];
    if(search){
      const term="%"+escapeLike(search)+"%";
      where.push("(e.name LIKE ? ESCAPE '!' OR e.mobile LIKE ? ESCAPE '!' OR e.email LIKE ? ESCAPE '!' OR e.message LIKE ? ESCAPE '!')");
      args.push(term,term,term,term);
    }
    if(type){where.push("("+CATEGORY+") = ?");args.push(type);}
    if(status){where.push("e.enquiry_status = ?");args.push(status);}
    if(from){where.push("e.travel_date >= ?");args.push(from);}
    if(to){where.push("e.travel_date <= ?");args.push(to);}
    const clause=where.length?" WHERE "+where.join(" AND "):"";
    const [[counts]]=await db.query("SELECT COUNT(*) AS total, COALESCE(SUM(("+CATEGORY+") = 'Flight Enquiry'),0) AS flights, COALESCE(SUM(e.service = 'Hotels & Stays'),0) AS hotels, "+(schema.status?"COALESCE(SUM(e.enquiry_status = 'New'),0)":"NULL")+" AS new_count FROM tbl_contact_enquiry e"+clause,args);
    const [enquiries]=await db.query("SELECT "+fields(schema)+" FROM tbl_contact_enquiry e"+clause+" ORDER BY e.id DESC LIMIT ? OFFSET ?",[...args,limit,(page-1)*limit]);
    const total=Number(counts.total);
    return res.json({success:true,enquiries,pagination:{page,limit,total,total_pages:Math.ceil(total/limit)},stats:{total,flights:Number(counts.flights),hotels:Number(counts.hotels),new_count:counts.new_count===null?null:Number(counts.new_count)},features:{status:schema.status,created_at:schema.createdAt}});
  }catch(e){return fail(res,e,"Unable to fetch general enquiries.");}
};

exports.details = async (req,res) => {
  try{
    const id=Number(req.params.id);
    if(!Number.isSafeInteger(id)||id<1)return res.status(400).json({success:false,message:"Invalid enquiry ID."});
    const schema=await columns();
    const [rows]=await db.query("SELECT "+fields(schema)+" FROM tbl_contact_enquiry e WHERE e.id = ? LIMIT 1",[id]);
    if(!rows.length)return res.status(404).json({success:false,message:"Enquiry not found."});
    return res.json({success:true,enquiry:rows[0]});
  }catch(e){return fail(res,e,"Unable to fetch enquiry.");}
};

exports.updateStatus=async(req,res)=>{
  try{
    const id=Number(req.params.id),status=req.body?.status;
    if(!Number.isSafeInteger(id)||id<1||!STATUSES.has(status))return res.status(400).json({success:false,message:"Invalid enquiry ID or status."});
    if(!(await columns()).status)return res.status(409).json({success:false,message:"Status management is not enabled. Run the optional migration first."});
    const [result]=await db.query("UPDATE tbl_contact_enquiry SET enquiry_status = ? WHERE id = ?",[status,id]);
    if(!result.affectedRows){
      const [rows]=await db.query("SELECT id FROM tbl_contact_enquiry WHERE id = ?",[id]);
      if(!rows.length)return res.status(404).json({success:false,message:"Enquiry not found."});
    }
    return res.json({success:true,message:"Status updated."});
  }catch(e){return fail(res,e,"Unable to update status.");}
};
