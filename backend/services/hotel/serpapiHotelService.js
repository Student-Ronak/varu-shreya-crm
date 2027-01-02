"use strict";

const cache = new Map(), pending = new Map();
const TTL = 5 * 60 * 1000;
let month = "", used = 0;
const error = (status, message) => Object.assign(new Error(message), {status});
const string = v => typeof v === "string" ? v : null;
const number = v => typeof v === "number" && Number.isFinite(v) ? v : null;
const array = v => Array.isArray(v) ? v : [];
function httpsUrl(raw) {
  try { const u = new URL(raw); return u.protocol === "https:" ? u.href : null; }
  catch { return null; }
}
async function request(params) {
  const apiKey = process.env.SERPAPI_KEY;
  if (!apiKey) throw error(503, "Hotel search is not configured.");
  const key = JSON.stringify(params), stored = cache.get(key);
  if (stored && stored.until > Date.now()) return stored.data;
  if (pending.has(key)) return pending.get(key);
  const now = new Date().toISOString().slice(0,7);
  if (month !== now) { month=now; used=0; }
  // Local demo budget only. The provider shares its real quota with flights.
  const cap = Number(process.env.HOTEL_TEST_REQUEST_LIMIT || 40);
  if (!Number.isInteger(cap) || cap < 1 || used >= cap) throw error(429,"Hotel search test limit reached.");
  used++;
  const task = (async()=>{
    const url = new URL("https://serpapi.com/search.json");
    for (const [k,v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k,String(v));
    }
    url.searchParams.set("api_key",apiKey);
    let response, data;
    try { response=await fetch(url,{signal:AbortSignal.timeout(35000)}); data=await response.json(); }
    catch { throw error(502,"Hotel provider did not respond. Please try again."); }
    if (response.status===429) throw error(429,"Hotel provider search limit reached.");
    if (!response.ok || data.error || data.search_metadata?.status!=="Success") throw error(502,"Hotel provider could not complete this search.");
    if (cache.size>=60) cache.delete(cache.keys().next().value);
    cache.set(key,{data,until:Date.now()+TTL});
    return data;
  })();
  pending.set(key,task);
  try { return await task; } finally { pending.delete(key); }
}
function rate(value) {
  const n=number(value?.extracted_display_price) ?? number(value?.extracted_lowest);
  return n!==null&&n>=0?n:null;
}
function normalizeHotel(h, token) {
  if (!h || typeof h.name!=="string" || !h.name.trim()) return null;
  const images=array(h.images).map(i=>({thumbnail:httpsUrl(i?.thumbnail),original_image:httpsUrl(i?.original_image)})).filter(i=>i.thumbnail||i.original_image);
  return {
    provider:"serpapi", property_token:string(h.property_token)||token||null,
    hotel_name:h.name, type:string(h.type), description:string(h.description),
    address:string(h.address), star_rating:number(h.extracted_hotel_class),
    overall_rating:number(h.overall_rating), review_count:number(h.reviews),
    currency:"INR", starting_price:rate(h.rate_per_night), total_rate:rate(h.total_rate),
    cover_image:images[0]?.thumbnail||images[0]?.original_image||null,
    images:images.slice(0,24), amenities:array(h.amenities).filter(i=>typeof i==="string"),
    check_in_time:string(h.check_in_time), check_out_time:string(h.check_out_time),
    location_rating:number(h.location_rating),
    gps_coordinates:h.gps_coordinates?{latitude:number(h.gps_coordinates.latitude),longitude:number(h.gps_coordinates.longitude)}:null,
    nearby_places:array(h.nearby_places).map(p=>({name:string(p.name),transportations:array(p.transportations).map(t=>({type:string(t.type),duration:string(t.duration)}))})),
  };
}
function params(input){return {
  engine:"google_hotels",q:input.q,check_in_date:input.check_in_date,check_out_date:input.check_out_date,
  adults:input.adults,children:input.children,children_ages:input.children_ages?.join(","),
  currency:"INR",hl:"en",gl:"in",
};}
exports.search=async input=>{
  const d=await request({...params(input),next_page_token:input.next_page_token});
  const hotels=array(d.properties).map(h=>normalizeHotel(h)).filter(Boolean);
  return {provider:"serpapi",total:hotels.length,hotels,next_page_token:string(d.serpapi_pagination?.next_page_token)};
};
exports.details=async input=>{
  const d=await request({...params(input),q:undefined,property_token:input.property_token});
  const hotel=normalizeHotel(d,input.property_token);
  if(!hotel)throw error(404,"Hotel details not available.");
  return {provider:"serpapi",hotel};
};
