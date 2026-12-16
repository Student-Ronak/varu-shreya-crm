"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, CarFront, Search, RefreshCw, MapPin, UserRound, Plus, AlertCircle, Loader2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type View = "day" | "week" | "month";
type Vehicle = { id:number; vehicle_name:string; registration_number:string; vehicle_type?:string; seating_capacity?:number; is_active:number | boolean };
type Trip = { id:number; booking_code:string; vehicle_id:number; driver_id:number | null; booking_status:string; pickup_location:string|null; drop_location:string|null; start_at:string; end_at:string; customer_name:string|null; driver_name:string|null };
type CalendarResponse = { success:boolean; message?:string; vehicles:Vehicle[]; bookings:Trip[] };

function toDateKey(date:Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }
function fromDateKey(key:string) { const [y,m,d]=key.split("-").map(Number); return new Date(y,m-1,d); }
function addDays(key:string,n:number) { const d=fromDateKey(key); d.setDate(d.getDate()+n); return toDateKey(d); }
function monthStart(key:string) { return key.slice(0,7)+"-01"; }
function rangeFor(key:string, view:View) {
  if(view==="day") return { from:key, to:key };
  if(view==="week") { const dow=(fromDateKey(key).getDay()+6)%7; const from=addDays(key,-dow); return {from,to:addDays(from,6)}; }
  const from=monthStart(key); const d=fromDateKey(from); d.setMonth(d.getMonth()+1); d.setDate(0); return {from,to:toDateKey(d)};
}
function labelFor(key:string,opts:Intl.DateTimeFormatOptions) { return fromDateKey(key).toLocaleDateString("en-IN",opts); }
function eachDay(from:string,to:string) { const days:string[]=[]; for(let d=from;d<=to;d=addDays(d,1)) days.push(d); return days; }
function isOverlappingDay(trip:Trip,date:string) { return trip.start_at.slice(0,10)<=date && trip.end_at.slice(0,10)>=date; }
function tripVisualStatus(trip:Trip) {return trip.booking_status==="pending" ? "tentative" : trip.booking_status==="ongoing" ? "ongoing" : "booked";}
function statusClasses(status:string) { return status==="tentative" ? "bg-amber-50 text-amber-700 border-amber-200" : status==="ongoing" ? "bg-violet-50 text-violet-700 border-violet-200" : "bg-blue-50 text-blue-700 border-blue-200"; }

function CalendarContent() {
  const {can}=useAuth();
  const allowed=can("bookings","can_view");
  const canAdd=can("bookings","can_add");
  const [view,setView]=useState<View>("week");
  const [selected,setSelected]=useState(()=>toDateKey(new Date()));
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  const [data,setData]=useState<CalendarResponse>({success:true,vehicles:[],bookings:[]});
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [openBooking,setOpenBooking]=useState<Trip|null>(null);
  const range=useMemo(()=>rangeFor(selected,view),[selected,view]);
  const days=useMemo(()=>eachDay(range.from,range.to),[range]);
  useEffect(()=>{
    if(!allowed) {setLoading(false);return;}
    const controller=new AbortController();
    async function load(){
      try {
        setLoading(true);setError("");
        const result=await api<CalendarResponse>(`/api/vehicle-calendar?from=${range.from}&to=${range.to}`,{signal:controller.signal});
        if(controller.signal.aborted)return;
        if(!result.success || !Array.isArray(result.vehicles) || !Array.isArray(result.bookings)) throw new Error(result.message||"Unable to load calendar");
        setData(result);
      } catch(err) {if(!controller.signal.aborted) setError(err instanceof Error?err.message:"Unable to load calendar");}
      finally {if(!controller.signal.aborted)setLoading(false);}
    }
    void load();return ()=>controller.abort();
  },[allowed,range.from,range.to,revision]);
  function navigate(direction:number) {
    if(view==="day")setSelected(addDays(selected,direction));
    else if(view==="week")setSelected(addDays(selected,direction*7));
    else {const d=fromDateKey(selected);const oldDay=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+direction);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(last,oldDay));setSelected(toDateKey(d));}
  }
  const visibleVehicles=useMemo(()=>data.vehicles.filter(v=>{
    const matches=`${v.vehicle_name} ${v.registration_number} ${v.vehicle_type||""}`.toLowerCase().includes(search.trim().toLowerCase());
    const trips=data.bookings.filter(b=>Number(b.vehicle_id)===Number(v.id) && isOverlappingDay(b,selected));
    const busy=trips.some(b=>b.booking_status==="confirmed"||b.booking_status==="ongoing");
    const tentative=trips.some(b=>b.booking_status==="pending");
    return matches && (filter==="all" || (filter==="busy"&&busy) || (filter==="tentative"&&tentative&&!busy) || (filter==="available"&&!busy&&Number(v.is_active)===1));
  }),[data,search,filter,selected]);
  const tripsFor=(id:number,date:string)=>data.bookings.filter(b=>Number(b.vehicle_id)===Number(id)&&isOverlappingDay(b,date));
  const busyCount=data.vehicles.filter(v=>tripsFor(v.id,selected).some(b=>["confirmed","ongoing"].includes(b.booking_status))).length;
  const availableCount=data.vehicles.filter(v=>Number(v.is_active)===1&&!tripsFor(v.id,selected).some(b=>["confirmed","ongoing"].includes(b.booking_status))).length;
  const selectedHeading=labelFor(selected,{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  return <div className="w-full min-w-0 space-y-4 sm:space-y-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Vehicle Calendar</h1><p className="mt-1 text-sm text-slate-500">Vehicle availability, trip assignments & driver schedules.</p></div>
      {canAdd&&<Link href="/bookings/add" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={17}/>Add Booking</Link>}
    </div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4"><p className="text-xs text-slate-500">Total Vehicles</p><p className="mt-1 text-xl font-bold text-slate-900">{data.vehicles.length}</p></div>
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4"><p className="text-xs text-slate-500">Available on {labelFor(selected,{day:"numeric",month:"short"})}</p><p className="mt-1 text-xl font-bold text-emerald-700">{availableCount}</p></div>
      <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-3 sm:col-span-1 sm:p-4"><p className="text-xs text-slate-500">Booked / Ongoing</p><p className="mt-1 text-xl font-bold text-blue-700">{busyCount}</p></div>
    </div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="space-y-3 border-b border-slate-100 p-3 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><CalendarDays size={19} className="text-blue-600"/><h2 className="text-sm font-semibold text-slate-800 sm:text-base">{view==="month"?labelFor(selected,{month:"long",year:"numeric"}):`${labelFor(range.from,{day:"numeric",month:"short"})}${view==="week"?` – ${labelFor(range.to,{day:"numeric",month:"short",year:"numeric"})}`:""}`}</h2></div>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1">{(["day","week","month"] as View[]).map(v=><button key={v} onClick={()=>setView(v)} className={`min-h-9 rounded-md px-3 text-xs font-semibold capitalize ${view===v?"bg-white text-blue-700 shadow-sm":"text-slate-500"}`}>{v}</button>)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={()=>navigate(-1)} aria-label="Previous period" className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200"><ChevronLeft size={18}/></button>
          <button onClick={()=>setSelected(toDateKey(new Date()))} className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-medium">Today</button>
          <button onClick={()=>navigate(1)} aria-label="Next period" className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200"><ChevronRight size={18}/></button>
          <input type="date" value={selected} onChange={e=>e.target.value&&setSelected(e.target.value)} className="h-10 min-w-0 rounded-lg border border-slate-200 px-2 text-sm" aria-label="Choose calendar date"/>
          <button onClick={()=>setRevision(r=>r+1)} disabled={loading} aria-label="Refresh calendar" className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-50"><RefreshCw size={17} className={loading?"animate-spin":""}/></button>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="relative"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search vehicle or registration" className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500"/></div>
          <select value={filter} onChange={e=>setFilter(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"><option value="all">All Vehicles</option><option value="available">Available on selected day</option><option value="busy">Booked / Ongoing on selected day</option><option value="tentative">Tentative on selected day</option></select>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500"><span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500"/>Available</span><span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-blue-500"/>Booked</span><span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-violet-500"/>Ongoing</span><span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-amber-500"/>Tentative</span></div>
      </div>
      {!allowed?<div className="p-10 text-center text-sm text-red-600">You do not have permission to view bookings.</div>:
      loading?<div className="flex min-h-52 items-center justify-center gap-2 text-sm text-slate-500"><Loader2 size={20} className="animate-spin"/>Loading vehicle calendar...</div>:
      error?<div className="flex gap-2 p-5 text-sm text-red-700"><AlertCircle size={20}/>{error}</div>:
      <>
        {/* Mobile: date strip and per-vehicle cards; no horizontal table scrolling */}
        <div className="p-3 md:hidden">
          {view!=="day"&&<div className="mb-3 flex gap-2 overflow-x-auto pb-1">{days.map(date=><button key={date} onClick={()=>setSelected(date)} className={`flex min-w-14 shrink-0 flex-col items-center rounded-lg border px-2 py-2 text-xs ${selected===date?"border-blue-500 bg-blue-50 font-semibold text-blue-700":"border-slate-200 text-slate-600"}`}><span>{labelFor(date,{weekday:"short"})}</span><span className="mt-1 text-base">{labelFor(date,{day:"numeric"})}</span></button>)}</div>}
          <p className="mb-3 text-sm font-semibold text-slate-700">{selectedHeading}</p>
          <div className="space-y-3">{visibleVehicles.map(v=>{
            const trips=tripsFor(v.id,selected);
            const blocking=trips.some(t=>["confirmed","ongoing"].includes(t.booking_status));
            const inactive=Number(v.is_active)!==1;
            return <div key={v.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-start justify-between gap-2"><div className="flex min-w-0 items-start gap-2"><CarFront size={18} className="mt-0.5 shrink-0 text-blue-600"/><div className="min-w-0"><h3 className="truncate text-sm font-bold text-slate-900">{v.vehicle_name}</h3><p className="text-xs text-slate-500">{v.registration_number}</p></div></div><span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${inactive?"bg-slate-100 text-slate-600":blocking?"bg-blue-50 text-blue-700":"bg-emerald-50 text-emerald-700"}`}>{inactive?"Inactive":blocking?"Booked":"Available"}</span></div>
              {trips.length?<div className="mt-3 space-y-2">{trips.map(t=><button key={t.id} onClick={()=>setOpenBooking(t)} className={`w-full rounded-lg border p-3 text-left ${statusClasses(tripVisualStatus(t))}`}><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold">{t.booking_code||`Booking #${t.id}`}</span><span className="text-xs capitalize">{tripVisualStatus(t)}</span></div><p className="mt-1 text-xs">{t.pickup_location||"—"} → {t.drop_location||"—"}</p><p className="mt-1 text-xs">{t.driver_name||"Driver not assigned"}</p></button>)}</div>:<p className="mt-3 text-xs text-slate-500">No trip for this date</p>}
            </div>;
          })}{visibleVehicles.length===0&&<p className="py-8 text-center text-sm text-slate-500">No vehicles match your filter.</p>}</div>
        </div>
        {/* Desktop: rows by vehicle, columns by day */}
        <div className="hidden overflow-x-auto md:block"><div style={{minWidth:Math.max(820,210+days.length*(view==="month"?58:112))}}>
          <div className="grid border-b border-slate-200 bg-slate-50" style={{gridTemplateColumns:`210px repeat(${days.length}, minmax(0,1fr))`}}><div className="sticky left-0 z-10 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase text-slate-500">Vehicle</div>{days.map(d=><button key={d} onClick={()=>setSelected(d)} className={`border-l border-slate-200 px-1 py-3 text-center text-xs ${selected===d?"bg-blue-100 font-bold text-blue-700":"text-slate-600"}`}>{labelFor(d,{weekday:"short"})}<br/>{labelFor(d,{day:"numeric"})}</button>)}</div>
          {visibleVehicles.map(v=><div key={v.id} className="grid border-b border-slate-100" style={{gridTemplateColumns:`210px repeat(${days.length}, minmax(0,1fr))`}}><div className="sticky left-0 z-10 bg-white px-4 py-4"><p className="truncate text-sm font-bold text-slate-800">{v.vehicle_name}</p><p className="text-xs text-slate-500">{v.registration_number}</p>{Number(v.is_active)!==1&&<span className="text-xs text-red-600">Inactive</span>}</div>{days.map(d=>{const trips=tripsFor(v.id,d);return <div key={d} className={`min-h-20 space-y-1 border-l border-slate-100 p-1.5 ${selected===d?"bg-blue-50/40":""}`}>{trips.length?trips.map(t=><button key={t.id} title={`${t.booking_code} · ${t.customer_name||""}`} onClick={()=>setOpenBooking(t)} className={`block w-full truncate rounded border px-1.5 py-2 text-left text-[11px] font-medium ${statusClasses(tripVisualStatus(t))}`}>{view==="month"?"●":t.customer_name||t.booking_code||"Trip"}</button>):<div className="flex min-h-12 items-center justify-center text-xs text-emerald-500">{Number(v.is_active)===1?"✓":"—"}</div>}</div>;})}</div>)}
          {!visibleVehicles.length&&<div className="p-10 text-center text-sm text-slate-500">No vehicles match your filter.</div>}
        </div></div>
      </>}
    </section>
    {openBooking&&<div role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setOpenBooking(null);}} className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"><section role="dialog" aria-modal="true" aria-label="Trip details" className="w-full max-w-lg rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-bold">Booking Details</h2><button onClick={()=>setOpenBooking(null)} aria-label="Close" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">Close</button></div><p className="mt-1 text-sm text-blue-700">{openBooking.booking_code}</p><div className="mt-4 space-y-3 text-sm"><p><UserRound size={16} className="mr-2 inline text-slate-400"/>{openBooking.customer_name||"Customer not available"}</p><p><MapPin size={16} className="mr-2 inline text-slate-400"/>{openBooking.pickup_location||"—"} → {openBooking.drop_location||"—"}</p><p><CalendarDays size={16} className="mr-2 inline text-slate-400"/>{openBooking.start_at} – {openBooking.end_at}</p><p><CarFront size={16} className="mr-2 inline text-slate-400"/>{openBooking.driver_name||"No driver assigned"}</p><p className="capitalize">Status: {openBooking.booking_status}</p></div><Link href={`/bookings/edit/${openBooking.id}`} className="mt-5 flex h-11 items-center justify-center rounded-lg bg-blue-600 font-semibold text-white">View / Edit Booking</Link></section></div>}
  </div>;
}
export default function VehicleCalendarPage(){return <AdminShell><CalendarContent/></AdminShell>;}
