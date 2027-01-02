"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { BedDouble, CalendarDays, ChevronLeft, ChevronRight, Download, Eye, FileDown, Mail, MessageCircle, Phone, RefreshCw, Search, Users, X } from "lucide-react";

type Mode="hotel"|"package";
type Common={id:number;name:string;phone:string|null;email:string|null;message:string|null;created_at:string|null};
type Package=Common&{package_id:number|null;package_name:string|null;departure_city:string|null;travel_date:string|null;travellers:number|null;enquiry_type:string};
type Hotel=Common&{hotel_id:number|null;hotel_name:string|null;room_id:number|null;room_name:string|null;check_in:string|null;check_out:string|null;adults:number|null;children:number|null;room_count:number|null};
type Enquiry=Package|Hotel;
type Result={success:boolean;message?:string;enquiries:Enquiry[];pagination:{page:number;limit:number;total:number;total_pages:number};stats:{total:number;package_enquiries?:number;itinerary_downloads?:number;rooms?:number;guests?:number}};
type Filters={search:string;kind:string;date_from:string;date_to:string};
const initial:Filters={search:"",kind:"",date_from:"",date_to:""};
const SIZE=10;
const input="h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#102d4d] outline-none focus:border-[#1d476b] focus:ring-2 focus:ring-blue-100";
const action="inline-grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition hover:brightness-95";
const isHotel=(e:Enquiry):e is Hotel=>"hotel_id" in e;
const label=(v:unknown)=>v===null||v===undefined||v===""?"—":String(v);
function dateOnly(v?:string|null){
  if(!v)return "—";
  const s=String(v).slice(0,10);
  const d=new Date(s+"T00:00:00");
  return Number.isNaN(d.getTime())?s:d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"});
}
function dateTime(v?:string|null){
  if(!v)return "—";
  const d=new Date(v);
  return Number.isNaN(d.getTime())?String(v):d.toLocaleString("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
}
function nights(e:Hotel){
  if(!e.check_in||!e.check_out)return null;
  const n=(Date.parse(String(e.check_out).slice(0,10))-Date.parse(String(e.check_in).slice(0,10)))/86400000;
  return Number.isInteger(n)&&n>0?n:null;
}
function typeLabel(v:string){return v==="package_enquiry"?"Package Enquiry":v==="itinerary_download"?"Itinerary Download":label(v);}
function TypeBadge({value}:{value:string}){return <span className={"inline-flex rounded-md px-2.5 py-1 text-xs font-semibold "+(value==="itinerary_download"?"bg-amber-50 text-amber-800":"bg-blue-50 text-blue-800")}>{typeLabel(value)}</span>;}
function phoneLinks(v:string|null){
  const raw=(v||"").trim();
  if(!/^\+?[\d\s().-]+$/.test(raw))return null;
  const digits=raw.replace(/\D/g,"");
  if(digits.length<7||digits.length>15)return null;
  // Indian local 10-digit phone numbers are the site's default.
  const intl=raw.startsWith("+")?digits:digits.length===10?"91"+digits:digits.startsWith("00")?digits.slice(2):null;
  return {tel:"tel:"+(raw.startsWith("+")?"+":"")+digits,wa:intl&&intl.length>=8&&intl.length<=15?"https://wa.me/"+intl:null};
}
function ContactLinks({e,compact=false,onView}:{e:Enquiry;compact?:boolean;onView?:()=>void}){
  const phone=phoneLinks(e.phone);
  const email=e.email?.trim();
  const validEmail=!!email&&/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email);
  const controls=[
    {title:"Call customer",href:phone?.tel,Icon:Phone,color:"border-slate-200 bg-slate-50 text-[#102d4d]",external:false},
    {title:"WhatsApp",href:phone?.wa,Icon:MessageCircle,color:"border-emerald-200 bg-emerald-50 text-emerald-700",external:true},
    {title:"Email customer",href:validEmail?"mailto:"+email:null,Icon:Mail,color:"border-slate-200 bg-slate-50 text-[#102d4d]",external:false}
  ];
  return <div className="flex flex-nowrap items-center gap-1.5">
    {onView&&<button type="button" title="View details" aria-label={"View enquiry "+e.id} className={action+" border-blue-200 bg-blue-50 text-blue-700"} onClick={onView}><Eye size={16}/></button>}
    {controls.map(({title,href,Icon,color,external})=>href?<a key={title} href={href} aria-label={title} title={title} target={external?"_blank":undefined} rel={external?"noopener noreferrer":undefined} className={(compact?action:"inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ")+ " "+color}><Icon size={16}/>{!compact&&title.replace(" customer","")}</a>:compact?<span key={title} aria-label={title+" unavailable"} title={title+" unavailable"} className={action+" border-slate-100 bg-slate-50 text-slate-300"}><Icon size={16}/></span>:null)}
  </div>;
}
function DetailModal({e,onClose}:{e:Enquiry;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=dialog.current;if(!d)return;d.showModal();return()=>{if(d.open)d.close();};},[]);
  const h=isHotel(e);
  const details:[string,unknown][]=[
    ["Mobile number",e.phone],["Email",e.email],
    ...(h?[
      ["Hotel",e.hotel_name],["Room type",e.room_name],["Check-in",dateOnly(e.check_in)],["Check-out",dateOnly(e.check_out)],
      ["Adults",e.adults],["Children",e.children],["Rooms",e.room_count],["Nights",nights(e)],["Hotel ID",e.hotel_id],["Room ID",e.room_id]
    ]:[
      ["Package",e.package_name],["Package ID",e.package_id],["Departure city",e.departure_city],["Travel date",dateOnly(e.travel_date)],["Travellers",e.travellers],["Enquiry type",typeLabel(e.enquiry_type)]
    ]) as [string,unknown][],
    ["Received at",dateTime(e.created_at)]
  ];
  return <dialog ref={dialog} aria-label="Enquiry details" onCancel={ev=>{ev.preventDefault();onClose();}} onClick={ev=>{if(ev.target===ev.currentTarget)onClose();}} className="fixed inset-0 m-auto w-[94%] max-w-2xl max-h-[88dvh] overflow-hidden rounded-xl border-0 bg-white p-0 text-[#102d4d] shadow-2xl backdrop:bg-slate-950/60">
    <div className="flex max-h-[88dvh] flex-col">
      <header className="flex shrink-0 items-start justify-between gap-3 bg-[#102d4d] px-5 py-4 text-white"><div className="min-w-0"><p className="text-xs text-slate-300">{h?"Hotel":"Package"} enquiry #{e.id}</p><h2 className="mt-1 break-words text-xl font-bold">{e.name}</h2><p className="mt-1 break-words text-sm text-slate-200">{label(h?e.hotel_name:e.package_name)}</p></div><button type="button" autoFocus aria-label="Close" title="Close" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/10"><X size={18}/></button></header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        <dl className="grid overflow-hidden rounded-lg border border-slate-200 sm:grid-cols-2">{details.map(([title,value],i)=><div key={title} className={"min-w-0 border-b border-slate-200 p-3 "+(i%2===0?"sm:border-r ":"")+(i>=details.length-(details.length%2||2)?"sm:border-b-0 ":"")}><dt className="text-xs font-medium text-slate-500">{title}</dt><dd className="mt-1 break-words text-sm font-semibold text-slate-800">{label(value)}</dd></div>)}</dl>
        <div><h3 className="mb-2 text-sm font-semibold">Enquiry message</h3><p className="min-h-16 whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">{e.message||"No message provided."}</p></div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3"><ContactLinks e={e}/><button type="button" onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold">Close</button></footer>
    </div>
  </dialog>;
}
function csvCell(v:unknown){
  let s=String(v??"");if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
  return '"'+s.replace(/"/g,'""')+'"';
}
function exportCSV(rows:Enquiry[],mode:Mode,page:number){
  const header=mode==="hotel"?["ID","Hotel ID","Hotel","Room ID","Room","Name","Phone","Email","Check-in","Check-out","Adults","Children","Rooms","Message","Received At"]:["ID","Package ID","Package","Name","Phone","Email","Departure City","Travel Date","Travellers","Enquiry Type","Message","Received At"];
  const data=rows.map(e=>isHotel(e)?[e.id,e.hotel_id,e.hotel_name,e.room_id,e.room_name,e.name,e.phone,e.email,e.check_in,e.check_out,e.adults,e.children,e.room_count,e.message,e.created_at]:[e.id,e.package_id,e.package_name,e.name,e.phone,e.email,e.departure_city,e.travel_date,e.travellers,typeLabel(e.enquiry_type),e.message,e.created_at]);
  const text=[header,...data].map(r=>r.map(csvCell).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\uFEFF",text],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=mode+"-enquiries-page-"+page+".csv";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Content({mode}:{mode:Mode}){
  const hotel=mode==="hotel",title=hotel?"Hotel Enquiries":"Package Enquiries";
  const endpoint=hotel?"/api/hotel-enquiries":"/api/package-enquiries";
  const {can}=useAuth();
  const canView=can(hotel?"hotel_enquiries":"packages","can_view");
  const [draft,setDraft]=useState<Filters>(initial),[filter,setFilter]=useState<Filters>(initial),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
  const [data,setData]=useState<Result|null>(null),[selected,setSelected]=useState<Enquiry|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(""),[filterError,setFilterError]=useState("");
  useEffect(()=>{
    if(!canView){setData(null);setSelected(null);return;}
    let cancelled=false;setLoading(true);setError("");setData(null);
    const query=new URLSearchParams({page:String(page),limit:String(SIZE),search:filter.search,date_from:filter.date_from,date_to:filter.date_to,[hotel?"hotel":"enquiry_type"]:filter.kind});
    api<Result>(endpoint+"?"+query.toString()).then(r=>{
      if(!r.success)throw Error(r.message||"Unable to load enquiries.");
      if(cancelled)return;
      const max=Math.max(1,r.pagination.total_pages);
      if(page>max){setPage(max);return;}
      setData(r);
    }).catch(e=>{if(!cancelled)setError(e instanceof Error?e.message:"Unable to load enquiries.");}).finally(()=>{if(!cancelled)setLoading(false);});
    return()=>{cancelled=true;};
  },[canView,endpoint,hotel,page,filter,refresh]);
  function change(key:keyof Filters,value:string){setDraft(d=>({...d,[key]:value}));}
  function apply(e:FormEvent){e.preventDefault();setFilterError("");if(draft.date_from&&draft.date_to&&draft.date_from>draft.date_to){setFilterError("From date must be before or equal to To date.");return;}setPage(1);setFilter({...draft,search:draft.search.trim(),kind:draft.kind.trim()});}
  if(!canView)return <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">You do not have permission to view {title.toLowerCase()}.</div>;
  const cards=hotel?[{name:"Total enquiries",value:data?.stats.total,Icon:MessageCircle,color:"bg-blue-50 text-blue-700"},{name:"Rooms requested",value:data?.stats.rooms,Icon:BedDouble,color:"bg-emerald-50 text-emerald-700"},{name:"Total guests",value:data?.stats.guests,Icon:Users,color:"bg-amber-50 text-amber-700"}]:[{name:"Total enquiries",value:data?.stats.total,Icon:MessageCircle,color:"bg-blue-50 text-blue-700"},{name:"Package enquiries",value:data?.stats.package_enquiries,Icon:Users,color:"bg-emerald-50 text-emerald-700"},{name:"Itinerary downloads",value:data?.stats.itinerary_downloads,Icon:FileDown,color:"bg-amber-50 text-amber-700"}];
  return <div className="mx-auto w-full max-w-[1500px] space-y-5 pb-8 text-[#102d4d]">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-slate-500">{hotel?"Website hotel and room booking enquiries.":"Website package enquiries and itinerary downloads."}</p></div><div className="flex gap-2"><button type="button" onClick={()=>setRefresh(r=>r+1)} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold disabled:opacity-50"><RefreshCw size={16} className={loading?"animate-spin":""}/> Refresh</button><button type="button" disabled={loading||!data?.enquiries.length} onClick={()=>data&&exportCSV(data.enquiries,mode,page)} title="Export current page" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#102d4d] px-4 text-sm font-semibold text-white disabled:opacity-50"><Download size={16}/> Export page</button></div></header>
    <div className="grid gap-3 sm:grid-cols-3">{cards.map(({name,value,Icon,color})=><div key={name} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className={"grid h-11 w-11 shrink-0 place-items-center rounded-lg "+color}><Icon size={21}/></div><div><p className="text-xs font-medium text-slate-500">{name}</p><p className="mt-1 text-2xl font-bold tabular-nums">{value??"—"}</p></div></div>)}</div>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <form onSubmit={apply} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(160px,1.5fr)_minmax(135px,1fr)_minmax(125px,.8fr)_minmax(125px,.8fr)_auto]">
        <label className="block text-xs font-semibold text-slate-600">Search<div className="relative mt-1.5"><Search size={16} className="pointer-events-none absolute left-3 top-3 text-slate-400"/><input maxLength={120} className={input+" pl-9"} value={draft.search} onChange={e=>change("search",e.target.value)} placeholder="Name, mobile or email"/></div></label>
        <label className="block text-xs font-semibold text-slate-600">{hotel?"Hotel name":"Enquiry type"}{hotel?<input maxLength={150} className={input+" mt-1.5"} placeholder="All hotels" value={draft.kind} onChange={e=>change("kind",e.target.value)}/>:<select className={input+" mt-1.5"} value={draft.kind} onChange={e=>change("kind",e.target.value)}><option value="">All types</option><option value="package_enquiry">Package enquiry</option><option value="itinerary_download">Itinerary download</option></select>}</label>
        <label className="block text-xs font-semibold text-slate-600">Received from<input type="date" className={input+" mt-1.5"} value={draft.date_from} max={draft.date_to||undefined} onChange={e=>change("date_from",e.target.value)}/></label>
        <label className="block text-xs font-semibold text-slate-600">Received to<input type="date" className={input+" mt-1.5"} value={draft.date_to} min={draft.date_from||undefined} onChange={e=>change("date_to",e.target.value)}/></label>
        <div className="flex gap-2"><button type="submit" className="h-10 rounded-lg bg-[#102d4d] px-4 text-sm font-semibold text-white">Search</button><button type="button" onClick={()=>{setDraft({...initial});setFilter({...initial});setPage(1);setFilterError("");}} className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold">Reset</button></div>
      </form>
      {(error||filterError)&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{filterError||error}</p>}
    </section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-4"><div><h2 className="font-bold">Enquiry list</h2><p className="mt-0.5 text-xs text-slate-500">{loading?"Loading enquiries…":(data?.pagination.total??0)+" matching enquiries"}</p></div><span className="text-xs text-slate-500">Latest first</span></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[880px] border-collapse border border-slate-200 text-left text-sm [&_th]:border [&_th]:border-slate-200 [&_td]:border [&_td]:border-slate-200"><thead className="bg-slate-100 text-xs font-semibold text-[#102d4d]"><tr>{["S.No.","Customer",hotel?"Hotel / Room":"Package",hotel?"Stay details":"Travel details",hotel?"Guests / Rooms":"Type","Received","Actions"].map(v=><th key={v} className="whitespace-nowrap px-3 py-3">{v}</th>)}</tr></thead>
        <tbody>{data?.enquiries.map((e,i)=><tr key={e.id} className="hover:bg-slate-50"><td className="px-3 py-3 text-xs text-slate-500">{(page-1)*SIZE+i+1}</td><td className="px-3 py-3"><p className="font-semibold text-slate-900">{e.name}</p><p className="mt-1 text-xs text-slate-600">{label(e.phone)}</p><p className="max-w-[180px] truncate text-xs text-slate-500" title={e.email||""}>{label(e.email)}</p></td>{isHotel(e)?<><td className="px-3 py-3"><p className="max-w-[210px] break-words font-semibold">{label(e.hotel_name)}</p><p className="mt-1 text-xs text-slate-500">{label(e.room_name)}</p></td><td className="whitespace-nowrap px-3 py-3 text-xs"><p><span className="text-slate-500">In:</span> {dateOnly(e.check_in)}</p><p className="mt-1"><span className="text-slate-500">Out:</span> {dateOnly(e.check_out)}</p>{nights(e)!==null&&<p className="mt-1 text-slate-500">{nights(e)} night(s)</p>}</td><td className="whitespace-nowrap px-3 py-3 text-xs"><p>{label(e.adults)} Adults · {label(e.children)} Children</p><p className="mt-1 font-semibold">{label(e.room_count)} Room(s)</p></td></>:<><td className="px-3 py-3"><p className="max-w-[210px] break-words font-semibold">{label(e.package_name)}</p><span className="mt-1 text-xs text-slate-500">Package #{label(e.package_id)}</span></td><td className="px-3 py-3"><p className="text-xs font-semibold">{label(e.departure_city)}</p><p className="mt-1 flex items-center gap-1 whitespace-nowrap text-xs text-slate-500"><CalendarDays size={13}/>{dateOnly(e.travel_date)}</p><p className="mt-1 text-xs text-slate-500">{label(e.travellers)} travellers</p></td><td className="px-3 py-3"><TypeBadge value={e.enquiry_type}/></td></>}<td className="px-3 py-3 text-xs text-slate-600">{dateTime(e.created_at)}</td><td className="px-3 py-3"><ContactLinks compact e={e} onView={()=>setSelected(e)}/></td></tr>)}</tbody>
      </table></div>
      {loading&&<p role="status" className="p-10 text-center text-sm text-slate-500">Loading…</p>}
      {!loading&&!error&&data?.enquiries.length===0&&<p className="p-10 text-center text-sm text-slate-500">No enquiries found for these filters.</p>}
      <footer className="flex flex-wrap items-center justify-between gap-3 p-4"><span className="text-xs text-slate-500">Page {page} of {Math.max(1,data?.pagination.total_pages||1)} · {SIZE} per page</span><div className="flex gap-2"><button type="button" disabled={loading||page<=1} onClick={()=>setPage(p=>p-1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40"><ChevronLeft size={15}/> Previous</button><button type="button" disabled={loading||page>=(data?.pagination.total_pages||1)} onClick={()=>setPage(p=>p+1)} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">Next <ChevronRight size={15}/></button></div></footer>
    </section>
    {selected&&<DetailModal key={selected.id} e={selected} onClose={()=>setSelected(null)}/>}
  </div>;
}
export default function EnquiryMaster({mode}:{mode:Mode}){return <AdminShell><Content key={mode} mode={mode}/></AdminShell>;}
