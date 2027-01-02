"use strict";
const db = require("../config/db");
const COLUMNS = "e.id,e.hotel_id,e.hotel_name,e.room_id,e.room_name,e.name,e.phone,e.email,e.check_in,e.check_out,e.adults,e.children,e.room_count,e.message,e.created_at";
const term = (v) => "%" + v.replace(/[!%_]/g, c => "!" + c) + "%";
function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < "1000-01-01") return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10) === v;
}
exports.listHotelEnquiries = async (req, res) => {
  try {
    const page = Math.max(1,Math.min(1000000,parseInt(req.query.page,10)||1));
    const limit = Math.max(1,Math.min(100,parseInt(req.query.limit,10)||10));
    const search = String(req.query.search||"").trim().slice(0,120);
    const hotel = String(req.query.hotel||"").trim().slice(0,150);
    const from = String(req.query.date_from||"").trim();
    const to = String(req.query.date_to||"").trim();
    if ([from,to].some(v=>v&&!validDate(v)) || (from&&to&&from>to))
      return res.status(400).json({success:false,message:"Invalid date range."});
    const where=[], params=[];
    if(search){
      where.push("(e.name LIKE ? ESCAPE '!' OR e.phone LIKE ? ESCAPE '!' OR e.email LIKE ? ESCAPE '!' OR e.hotel_name LIKE ? ESCAPE '!' OR e.room_name LIKE ? ESCAPE '!')");
      params.push(...Array(5).fill(term(search)));
    }
    if(hotel){where.push("e.hotel_name LIKE ? ESCAPE '!'");params.push(term(hotel));}
    if(from){where.push("e.created_at >= ?");params.push(from+" 00:00:00");}
    if(to){where.push("e.created_at < DATE_ADD(?, INTERVAL 1 DAY)");params.push(to);}
    const clause=where.length?" WHERE "+where.join(" AND "):"";
    const [[counts]]=await db.query("SELECT COUNT(*) total, COALESCE(SUM(COALESCE(e.room_count,0)),0) rooms, COALESCE(SUM(COALESCE(e.adults,0)+COALESCE(e.children,0)),0) guests FROM tbl_hotel_enquiry e"+clause, params);
    const [enquiries]=await db.query("SELECT "+COLUMNS+" FROM tbl_hotel_enquiry e"+clause+" ORDER BY e.created_at DESC,e.id DESC LIMIT ? OFFSET ?",[...params,limit,(page-1)*limit]);
    const total=Number(counts.total);
    res.json({success:true,enquiries,stats:{total,rooms:Number(counts.rooms),guests:Number(counts.guests)},pagination:{page,limit,total,total_pages:Math.ceil(total/limit)}});
  } catch(error) {
    console.error("List hotel enquiries:",error.code||error.message);
    res.status(500).json({success:false,message:"Unable to fetch hotel enquiries."});
  }
};
exports.getHotelEnquiry=async(req,res)=>{
  try{
    const id=Number(req.params.id);
    if(!Number.isSafeInteger(id)||id<=0)return res.status(400).json({success:false,message:"Invalid enquiry ID."});
    const [rows]=await db.query("SELECT "+COLUMNS+" FROM tbl_hotel_enquiry e WHERE e.id=? LIMIT 1",[id]);
    if(!rows.length)return res.status(404).json({success:false,message:"Enquiry not found."});
    res.json({success:true,enquiry:rows[0]});
  }catch(error){
    console.error("Get hotel enquiry:",error.code||error.message);
    res.status(500).json({success:false,message:"Unable to fetch hotel enquiry."});
  }
};
