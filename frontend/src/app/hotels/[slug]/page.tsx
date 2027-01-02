"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, BedDouble, Building2, CalendarDays, Check, ChevronLeft, ChevronRight, Clock, MapPin, MessageCircle, Phone, Star, Users, Utensils, Images, Maximize2, X } from "lucide-react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "").replace(/\/api$/, "");
type Room = { id: number; room_name: string; room_type: string; max_adults: number; max_children: number; bed_type: string | null; base_price: string | number | null; offer_price: string | number | null; effective_price: number | null; meal_plan: string; description: string | null; extra_adult_charge: string | number | null; extra_child_charge: string | number | null };
type Hotel = { id: number; hotel_name: string; slug: string; hotel_category: string; star_rating: number | null; short_description: string | null; description: string | null; locality: string | null; city_name: string | null; state_name: string | null; address: string | null; map_link: string | null; cover_image: string | null; images: string[]; rooms: Room[]; amenities: {id:number; amenity_name:string}[]; starting_price: number | null; check_in_time: string | null; check_out_time: string | null; cancellation_policy: string | null; child_policy: string | null; extra_bed_policy: string | null; pet_policy: string | null; smoking_policy: string | null; id_proof_required: number | boolean; nearby_attractions: string | null; special_instructions: string | null };

const money = (n: number) => new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:2}).format(n);
function price(value: string | number | null | undefined) {
  if (value == null || String(value).trim() === "") return null;
  const n = Number(value); return Number.isFinite(n) && n >= 0 ? n : null;
}
const label = (v: string | null) => (v || "").replace(/_/g, " ").replace(/\b\w/g, c=>c.toUpperCase());
const meals: Record<string,string> = { EP:"Room only", CP:"Breakfast included", MAP:"Breakfast + one meal", AP:"All meals" };
function imageUrl(file: string) {
  const clean = file.replace(/\\/g,"/").replace(/^\/+/, "").replace(/^uploads\/hotels\//i,"").replace(/^hotels\//i,"");
  return clean && !clean.includes("/") && clean !== "." && clean !== ".." ? API_BASE + "/uploads/hotels/" + encodeURIComponent(clean) : "";
}
function phoneNumber(value: string) {
  const d = value.replace(/\D/g,""); const n = d.length === 10 ? "91"+d : d;
  return /^[1-9]\d{7,14}$/.test(n) ? n : "";
}
function dateToday() {
  const parts = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const get = (type: string) => parts.find(p=>p.type===type)?.value || "";
  return [get("year"),get("month"),get("day")].join("-");
}
function hotelPhotos(hotel: Hotel) {
  return Array.from(new Set([hotel.cover_image, ...(hotel.images || [])]
    .filter((file): file is string => typeof file === "string" && !!imageUrl(file))));
}

function Photo({file,alt,hero=false,contain=false,className=""}:{
  file:string; alt:string; hero?:boolean; contain?:boolean; className?:string;
}) {
  const [failed,setFailed] = useState(false);
  const src=imageUrl(file);
  return src && !failed ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={hero?"eager":"lazy"}
      fetchPriority={hero?"high":"auto"} decoding="async" onError={()=>setFailed(true)}
      className={`h-full w-full ${contain?"object-contain":"object-cover"} ${className}`}/>
  ) : <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#eef2f5] text-slate-400"><Building2 size={36}/><span className="text-xs">Image unavailable</span></div>;
}

function HotelBanner({hotel,location,stars}:{hotel:Hotel;location:string;stars:number}) {
  const cover=hotelPhotos(hotel)[0] || "";
  return (
    <section className="relative isolate overflow-hidden bg-[#102941] text-white [text-shadow:none]! [&_*]:[text-shadow:none]!">
      {cover && <div aria-hidden="true" className="absolute inset-0 -z-20">
        <Photo key={cover} file={cover} alt="" className="object-center"/>
      </div>}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#102335]/75 via-[#102335]/50 to-[#102335]/25"/>
      <div className="container-xl flex min-h-[230px] flex-col justify-center py-7 sm:min-h-[270px] sm:py-10">
        <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-[13px] font-normal leading-5 text-[#edf0f4] shadow-none">
          <Link href="/" className="font-normal transition hover:text-[#f0d18e]">Home</Link>
          <ChevronRight size={13} aria-hidden="true" className="text-[#e6c47c]"/>
          <Link href="/hotels" className="font-normal transition hover:text-[#f0d18e]">Hotels</Link>
          <ChevronRight size={13} aria-hidden="true" className="text-[#e6c47c]"/>
          <span aria-current="page" className="font-medium text-[#ffffff]">{hotel.hotel_name}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <span className="rounded-md border border-[#e6c47c]/45 bg-[#142a3d]/50 px-2.5 py-1 text-[12px] font-medium text-[#f8dfab]">{label(hotel.hotel_category)||"Hotel"}</span>
              {stars>0 && <span className="flex items-center gap-1" aria-label={stars+" star hotel"}>{Array.from({length:stars},(_,i)=><Star key={i} size={14} className="fill-[#e9c87e] text-[#e9c87e]"/>)}</span>}
            </div>
            <h1 className="max-w-4xl break-words text-[29px] font-semibold leading-[1.2] tracking-[-0.025em] text-white sm:text-[35px] lg:text-[40px]">{hotel.hotel_name}</h1>
            {location&&<p className="mt-3 flex items-center gap-2 text-[14px] font-normal leading-5 text-[#f1f3f5]"><MapPin size={17} className="shrink-0 text-[#e6c47c]"/>{location}</p>}
          </div>
          <Link href="/hotels" className="inline-flex items-center gap-2 rounded-md border border-white/45 bg-[#142a3d]/35 px-4 py-2.5 text-[13px] font-medium text-white shadow-none transition hover:bg-white hover:text-[#102941]"><ArrowLeft size={16}/> All Hotels</Link>
        </div>
      </div>
    </section>
  );
}

function Gallery({hotel}:{hotel:Hotel}) {
  const files=hotelPhotos(hotel);
  const [active,setActive]=useState(0);
  const [preview,setPreview]=useState<number|null>(null);
  const dialogRef=useRef<HTMLDialogElement>(null);
  const triggerRef=useRef<HTMLElement|null>(null);
  const count=files.length;
  const isOpen=preview!==null;
  const current=files[active] || "";
  const others=files.map((file,index)=>({file,index})).filter(item=>item.index!==active).slice(0,4);
  function openPreview(index:number,trigger:HTMLElement) {
    triggerRef.current=trigger;
    setPreview(index);
  }
  function closePreview() {
    setPreview(null);
  }
  useEffect(()=>{
    const dialog=dialogRef.current;
    if(!isOpen || !dialog) return;
    dialog.showModal();
    const oldOverflow=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{
      if(dialog.open) dialog.close();
      document.body.style.overflow=oldOverflow;
      triggerRef.current?.focus();
    };
  },[isOpen]);
  const move=(step:number)=>setActive(i=>(i+step+count)%count);
  const movePreview=(step:number)=>setPreview(i=>i===null?null:(i+step+count)%count);
  const arrowClass="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-[#102941]/55 text-white shadow-md backdrop-blur-sm transition hover:bg-white hover:text-[#102941] focus-visible:ring-2 focus-visible:ring-[#e6c47c]";
  const tileClass="group relative block min-h-0 w-full overflow-hidden bg-[#e8edf1] text-left focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d3a03c] focus-visible:ring-inset";
  return (
    <section aria-label="Hotel photo gallery">
      <div className={`grid gap-2 overflow-hidden rounded-2xl bg-white p-1.5 shadow-[0_10px_35px_rgba(16,41,65,0.09)] sm:gap-2.5 sm:p-2 ${others.length?"lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]":""}`}>
        <div className="relative h-[245px] overflow-hidden rounded-xl bg-[#eef2f5] sm:h-[380px] lg:h-[445px]">
          {count ? <button type="button" aria-label="Open hotel photo preview" onClick={e=>openPreview(active,e.currentTarget)} className={tileClass+" h-full"}>
            <Photo key={current} file={current} alt={hotel.hotel_name+" photo "+(active+1)} hero className="transition duration-500 group-hover:scale-[1.025]"/>
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-[#102941]/65 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm"><Maximize2 size={14}/> Preview</span>
          </button>:<Photo file="" alt={hotel.hotel_name}/>}
          {count>1 && <>
            <button type="button" aria-label="Previous photo" onClick={()=>move(-1)} className={arrowClass+" absolute left-3 top-1/2 -translate-y-1/2"}><ChevronLeft size={22}/></button>
            <button type="button" aria-label="Next photo" onClick={()=>move(1)} className={arrowClass+" absolute right-3 top-1/2 -translate-y-1/2"}><ChevronRight size={22}/></button>
          </>}
          {count>0 && <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-[#102941]/65 px-3 py-2 text-xs font-medium text-white backdrop-blur-sm">{active+1} / {count}</span>}
        </div>
        {others.length>0 && <div className={`grid h-[88px] gap-2 sm:h-[130px] lg:h-[445px] lg:gap-2.5 ${others.length===1?"grid-cols-1 lg:grid-rows-1":others.length===2?"grid-cols-2 lg:grid-cols-1 lg:grid-rows-2":others.length===3?"grid-cols-3 lg:grid-cols-2 lg:grid-rows-2":"grid-cols-4 lg:grid-cols-2 lg:grid-rows-2"}`}>
          {others.map(({file,index},i)=><button key={file} type="button" aria-label={"Preview photo "+(index+1)} onClick={e=>openPreview(index,e.currentTarget)} className={tileClass+" rounded-lg sm:rounded-xl "+(others.length===3&&i===0?"lg:col-span-2":"")}>
            <Photo key={file} file={file} alt={hotel.hotel_name+" photo "+(index+1)} className="transition duration-500 group-hover:scale-105"/>
            <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/15"/>
            {i===others.length-1 && <span className="absolute inset-0 flex items-center justify-center gap-1 bg-[#0b2236]/50 px-1 text-center text-[10px] font-semibold text-white sm:text-xs lg:gap-2 lg:text-sm"><Images size={16} className="shrink-0"/><span className="hidden sm:inline">View all</span><span>{count} photos</span></span>}
          </button>)}
        </div>}
      </div>
      {isOpen && <dialog ref={dialogRef} aria-label={hotel.hotel_name+" photo preview"} onCancel={e=>{e.preventDefault();closePreview();}} onClick={e=>{if(e.target===e.currentTarget)closePreview();}} onKeyDown={e=>{if(e.key==="ArrowLeft"){e.preventDefault();movePreview(-1);}if(e.key==="ArrowRight"){e.preventDefault();movePreview(1);}}} className="fixed inset-0 m-auto h-[100dvh] max-h-none w-screen max-w-none overflow-hidden border-0 bg-[#081522] p-0 text-white backdrop:bg-[#081522]/95">
        <div className="flex h-full flex-col">
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-4 py-4 sm:px-7">
            <div className="min-w-0"><h2 className="truncate text-sm font-semibold sm:text-lg">{hotel.hotel_name}</h2><p className="mt-1 text-xs text-white/70" aria-live="polite">Photo {(preview ?? 0)+1} of {count}</p></div>
            <button autoFocus type="button" aria-label="Close photo preview" onClick={closePreview} className={arrowClass}><X size={22}/></button>
          </div>
          <div className="relative min-h-0 flex-1 px-2 py-3 sm:px-16">
            <Photo key={files[preview ?? 0]} file={files[preview ?? 0] || ""} alt={hotel.hotel_name+" photo "+((preview ?? 0)+1)} contain hero/>
            {count>1&&<><button type="button" aria-label="Previous preview photo" onClick={()=>movePreview(-1)} className={arrowClass+" absolute left-3 top-1/2 -translate-y-1/2"}><ChevronLeft size={22}/></button><button type="button" aria-label="Next preview photo" onClick={()=>movePreview(1)} className={arrowClass+" absolute right-3 top-1/2 -translate-y-1/2"}><ChevronRight size={22}/></button></>}
          </div>
          {count>1&&<div className="shrink-0 overflow-x-auto border-t border-white/10 px-4 pb-4 pt-3"><div className="mx-auto flex w-max max-w-none gap-2">{files.map((file,index)=><button key={file} type="button" aria-label={"Go to photo "+(index+1)} aria-pressed={preview===index} onClick={()=>setPreview(index)} className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 sm:h-16 sm:w-24 ${preview===index?"border-[#e6c47c]":"border-transparent opacity-60 hover:opacity-100"}`}><Photo file={file} alt={hotel.hotel_name+" thumbnail "+(index+1)}/></button>)}</div></div>}
        </div>
      </dialog>}
    </section>
  );
}
function Section({id,title,children}:{id:string;title:string;children:ReactNode}) {
  return <section id={id} className="scroll-mt-28 rounded-2xl border border-[#e1e7ed] bg-white p-5 shadow-[0_4px_18px_rgba(16,41,65,0.035)] sm:p-7"><h2 className="border-l-[3px] border-[#d3a03c] pl-3 text-[19px] font-semibold leading-tight tracking-[-0.02em] text-[#172f42] sm:text-[22px]">{title}</h2><div className="mt-5">{children}</div></section>;
}
const inputClass="mt-1.5 h-11 w-full rounded-md border border-[#d9e1e8] bg-white px-3 text-sm text-[#102941] outline-none focus:border-[#bf9748] focus:ring-2 focus:ring-[#bf9748]/20";
function Enquiry({hotel,roomId,setRoomId}:{hotel:Hotel;roomId:string;setRoomId:(s:string)=>void}) {
  const {details}=useWebsiteDetails();
  const phone=phoneNumber(details?.phone1 || "");
  const call=phoneNumber(details?.phone2 || "") || phone;
  const [form,setForm]=useState({name:"",phone:"",email:"",check_in:"",check_out:"",adults:"2",children:"0",room_count:"1",message:""});
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[sent,setSent]=useState(false);
  const [sentText,setSentText]=useState("");
  const update=(key:keyof typeof form,value:string)=>setForm(p=>({...p,[key]:value}));
  const selected=hotel.rooms.find(r=>String(r.id)===roomId);
  const p=price(selected?selected.effective_price:hotel.starting_price);
  const whatsapp=phone?`https://wa.me/${phone}?text=${encodeURIComponent(sentText || "Hello Varu Shreya, I would like to enquire about "+hotel.hotel_name+".")}`:"";
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(busy)return;setError("");
    if(form.check_out<=form.check_in || form.check_in<dateToday()){setError("Please select valid stay dates.");return;}
    setBusy(true);
    try{
      const res=await fetch(API_BASE+"/api/public/hotels/"+encodeURIComponent(hotel.slug)+"/enquiry",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,room_id:roomId||null})});
      const data=await res.json();
      if(!res.ok || !data.success)throw new Error(data.message || "Unable to submit enquiry.");
      setSentText(["Hello Varu Shreya, I have submitted a hotel enquiry.", "Hotel: "+hotel.hotel_name, selected?"Room: "+selected.room_name:"", "Name: "+form.name,"Phone: "+form.phone,"Check-in: "+form.check_in,"Check-out: "+form.check_out,"Guests: "+form.adults+" adults, "+form.children+" children","Rooms: "+form.room_count].filter(Boolean).join("\n"));
      setSent(true);
    }catch(e){setError(e instanceof Error?e.message:"Unable to submit enquiry.");}finally{setBusy(false);}
  }
  return <aside id="hotel-enquiry" className="scroll-mt-28 self-start lg:sticky lg:top-24">
    <div className="overflow-hidden rounded-2xl border border-[#dce4eb] bg-white shadow-[0_10px_35px_rgba(16,41,65,0.09)]">
      <div className="bg-gradient-to-br from-[#102941] to-[#21445a] p-6 text-white"><p className="text-xs text-[#e8d3a6]">{selected?"Selected room tariff":"Starting from"}</p><p className="mt-1 text-[28px] font-semibold leading-tight tracking-tight">{p===null?"On request":money(p)}{p!==null && <span className="ml-1 text-xs font-normal text-white/75">/ night</span>}</p><p className="mt-2 text-xs text-white/75">Final tariff and availability confirmed on enquiry.</p></div>
      <div className="p-5">
        {sent?<div className="space-y-4 text-center"><Check className="mx-auto text-[#16844c]" size={38}/><h3 className="font-bold text-[#102941]">Enquiry submitted successfully!</h3><p className="text-sm text-slate-600">Our team can assist with availability and pricing.</p><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">{whatsapp&&<a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-md bg-[#16844c] p-3 text-xs font-semibold text-white"><MessageCircle size={16}/> WhatsApp</a>}{call&&<a href={"tel:+"+call} className="flex items-center justify-center gap-2 rounded-md border border-[#d3ac5e] p-3 text-xs font-semibold text-[#102941]"><Phone size={16}/> Call Now</a>}</div><button type="button" onClick={()=>setSent(false)} className="w-full rounded-md bg-[#102941] p-3 text-sm font-semibold text-white">New Enquiry</button></div>:
        <form onSubmit={submit} className="space-y-3">
          <div><h2 className="text-lg font-semibold tracking-tight text-[#172f42]">Enquire Now</h2><p className="mt-1 text-xs text-slate-500">Request room availability for your stay.</p></div>
          <label className="block text-xs font-medium text-[#435568]">Full name<input required maxLength={150} minLength={2} autoComplete="name" className={inputClass} value={form.name} onChange={e=>update("name",e.target.value)} placeholder="Your name"/></label>
          <label className="block text-xs font-medium text-[#435568]">Mobile number<input required type="tel" maxLength={20} autoComplete="tel" className={inputClass} value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="Phone number"/></label>
          <label className="block text-xs font-medium text-[#435568]">Email (optional)<input type="email" maxLength={254} autoComplete="email" className={inputClass} value={form.email} onChange={e=>update("email",e.target.value)} placeholder="Email address"/></label>
          <div className="grid grid-cols-2 gap-2"><label className="min-w-0 text-xs font-medium text-[#435568]">Check-in<input required type="date" min={dateToday()} value={form.check_in} onChange={e=>update("check_in",e.target.value)} className={inputClass+" px-2"}/></label><label className="min-w-0 text-xs font-medium text-[#435568]">Check-out<input required type="date" min={form.check_in || dateToday()} value={form.check_out} onChange={e=>update("check_out",e.target.value)} className={inputClass+" px-2"}/></label></div>
          <label className="block text-xs font-medium text-[#435568]">Room type<select className={inputClass} value={roomId} onChange={e=>setRoomId(e.target.value)}><option value="">Any available room</option>{hotel.rooms.map(r=><option key={r.id} value={r.id}>{r.room_name}</option>)}</select></label>
          <div className="grid grid-cols-3 gap-2">{([["adults","Adults",1,100],["children","Children",0,100],["room_count","Rooms",1,30]] as const).map(([key,title,min,max])=><label key={key} className="min-w-0 text-xs font-medium text-[#435568]">{title}<input required type="number" min={min} max={max} value={form[key]} className={inputClass} onChange={e=>update(key,e.target.value)}/></label>)}</div>
          <label className="block text-xs font-medium text-[#435568]">Special requirements (optional)<textarea maxLength={2000} rows={3} value={form.message} onChange={e=>update("message",e.target.value)} className="mt-1.5 w-full rounded-md border border-[#d9e1e8] p-3 text-sm outline-none focus:border-[#bf9748]" placeholder="Any special requests"/></label>
          {error&&<p role="alert" className="rounded-md bg-red-50 p-2 text-xs text-red-700">{error}</p>}
          <button disabled={busy} type="submit" className="w-full rounded-md bg-[#102941] p-3 text-sm font-semibold text-white hover:bg-[#214865] disabled:opacity-60">{busy?"Submitting…":"Submit Enquiry"}</button>
          <div className="grid gap-2 xl:grid-cols-2">{whatsapp&&<a href={whatsapp} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 rounded-md border border-[#cce4d6] p-2.5 text-xs font-semibold text-[#16844c]"><MessageCircle size={16}/> WhatsApp</a>}{call&&<a href={"tel:+"+call} className="flex items-center justify-center gap-2 rounded-md border border-[#dfc998] p-2.5 text-xs font-semibold text-[#102941]"><Phone size={15}/> Call Now</a>}</div>
        </form>}
      </div>
    </div>
  </aside>;
}
export default function HotelDetailsPage() {
  const params=useParams<{slug:string}>();const slug=params.slug;
  const [hotel,setHotel]=useState<Hotel|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[retry,setRetry]=useState(0),[roomId,setRoomId]=useState("");
  useEffect(()=>{
    const ctrl=new AbortController();setLoading(true);setError("");setHotel(null);setRoomId("");
    fetch(API_BASE+"/api/public/hotels/"+encodeURIComponent(slug),{signal:ctrl.signal,cache:"no-store"}).then(async res=>{
      const data=await res.json();
      if(!res.ok||!data.success||!data.hotel)throw new Error(data.message||"Unable to load hotel.");
      if(!ctrl.signal.aborted)setHotel(data.hotel);
    }).catch(e=>{if(!ctrl.signal.aborted)setError(e instanceof Error?e.message:"Unable to load hotel.");}).finally(()=>{if(!ctrl.signal.aborted)setLoading(false);});
    return ()=>ctrl.abort();
  },[slug,retry]);
  if(loading)return <main className="container-xl py-10"><div className="h-8 w-64 animate-pulse rounded bg-slate-200"/><div className="mt-5 h-[360px] animate-pulse rounded-xl bg-slate-200"/><p role="status" className="mt-4 text-sm text-slate-600">Loading hotel details…</p></main>;
  if(!hotel)return <main className="container-xl py-20 text-center"><h1 className="text-2xl font-bold text-[#102941]">{error||"Hotel not found"}</h1><div className="mt-5 flex justify-center gap-3"><Link href="/hotels" className="rounded-md border p-3 text-sm">All Hotels</Link><button onClick={()=>setRetry(v=>v+1)} className="rounded-md bg-[#102941] p-3 text-sm text-white">Try again</button></div></main>;
  const location=[hotel.locality,hotel.city_name,hotel.state_name].filter(Boolean).join(", ");
  const stars=Math.max(0,Math.min(5,Math.floor(Number(hotel.star_rating)||0)));
  const policies=[["Cancellation policy",hotel.cancellation_policy],["Child policy",hotel.child_policy],["Extra bed policy",hotel.extra_bed_policy],["Pet policy",label(hotel.pet_policy)],["Smoking policy",label(hotel.smoking_policy)],["ID proof",Number(hotel.id_proof_required)===1?"Valid ID proof required":null],["Special instructions",hotel.special_instructions]].filter(([,v])=>!!v);
  let map="";try{const u=new URL(hotel.map_link||"");if(u.protocol==="https:"||u.protocol==="http:")map=u.href;}catch{}
  return <main className="bg-[#f5f7f9] pb-12 font-sans text-[#172f42]">
    <HotelBanner hotel={hotel} location={location} stars={stars}/>
    <div className="container-xl pt-5 sm:pt-8">
      <Gallery key={hotel.id} hotel={hotel}/>
      <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0 space-y-5">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[#e0e7ee] bg-white p-2 text-sm font-semibold">{[["Overview","overview"],["Rooms","rooms"],["Amenities","amenities"],["Policies","policies"],["Location","location"]].map(([t,id])=><a key={id} href={"#"+id} className="rounded-md px-3 py-2 text-[#52657a] hover:bg-[#fff4df] hover:text-[#102941]">{t}</a>)}</div>
          <Section id="overview" title="About the Hotel"><p className="whitespace-pre-line text-[14px] leading-7 text-[#49596a]">{hotel.description||hotel.short_description||"Contact us for further information about this hotel."}</p><div className="mt-5 grid grid-cols-2 gap-3">{[["Check-in",hotel.check_in_time],["Check-out",hotel.check_out_time]].map(([t,v])=><div key={t} className="flex items-center gap-3 rounded-lg bg-[#f6f8fa] p-3"><Clock size={21} className="text-[#b98534]"/><div><p className="text-xs text-slate-500">{t}</p><p className="text-sm font-semibold">{v?v.slice(0,5):"On request"}</p></div></div>)}</div></Section>
          <Section id="rooms" title="Room Types & Tariffs">{hotel.rooms.length?<div className="space-y-3">{hotel.rooms.map(r=>{const p=price(r.effective_price),base=price(r.base_price);return <article key={r.id} className="rounded-xl border border-[#e0e7ee] p-4 transition hover:border-[#d5b87a] sm:p-5"><div className="flex flex-wrap justify-between gap-4"><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><BedDouble size={21} className="text-[#b98534]"/><h3 className="text-[16px] font-semibold text-[#172f42]">{r.room_name}</h3></div><p className="mt-1 text-xs text-slate-500">{[label(r.room_type),r.bed_type].filter(Boolean).join(" · ")}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#52657a]"><span className="flex items-center gap-1"><Users size={15}/> {r.max_adults} adults · {r.max_children} children</span><span className="flex items-center gap-1"><Utensils size={15}/> {meals[r.meal_plan]||r.meal_plan}</span></div></div><div className="min-w-[120px] sm:text-right">{base!==null&&p!==null&&base>p&&<p className="text-xs text-slate-500 line-through">{money(base)}</p>}<p className="text-[20px] font-semibold tracking-tight text-[#172f42]">{p===null?"On request":money(p)}</p>{p!==null&&<p className="text-[11px] text-slate-500">per night</p>}<button type="button" onClick={()=>{setRoomId(String(r.id));document.getElementById("hotel-enquiry")?.scrollIntoView({behavior:"smooth",block:"start"});}} className="mt-3 rounded-lg bg-[#102941] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#214865]">Enquire Room</button></div></div>{r.description&&<p className="mt-3 border-t border-[#edf0f3] pt-3 whitespace-pre-line text-xs leading-6 text-slate-600">{r.description}</p>}</article>;})}</div>:<p className="text-sm text-slate-600">Contact us for room options.</p>}<p className="mt-4 text-xs text-slate-500">Listed rates are indicative. Availability and final total are confirmed on enquiry.</p></Section>
          <Section id="amenities" title="Hotel Amenities">{hotel.amenities.length?<div className="grid gap-3 sm:grid-cols-2">{hotel.amenities.map(a=><div key={a.id} className="flex items-center gap-2 rounded-md bg-[#f6f8fa] p-3 text-sm text-[#435568]"><Check size={16} className="shrink-0 text-[#b98534]"/>{a.amenity_name}</div>)}</div>:<p className="text-sm text-slate-600">Amenities available on request.</p>}</Section>
          <Section id="policies" title="Hotel Policies">{policies.length?<div className="divide-y divide-[#e9edf1]">{policies.map(([k,v])=><div key={k} className="py-3 first:pt-0 last:pb-0"><h3 className="text-sm font-semibold">{k}</h3><p className="mt-1 whitespace-pre-line text-sm leading-6 text-slate-600">{v}</p></div>)}</div>:<p className="text-sm text-slate-600">Please enquire for applicable policies.</p>}</Section>
          <Section id="location" title="Location & Nearby Attractions"><div className="flex gap-2 text-sm leading-6 text-slate-600"><MapPin size={20} className="mt-0.5 shrink-0 text-[#b98534]"/>{hotel.address||location||"Location available on request."}</div>{map&&<a href={map} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#d7b46c] px-4 py-2 text-xs font-semibold">View on Maps <ArrowUpRight size={15}/></a>}{hotel.nearby_attractions&&<><h3 className="mt-5 text-sm font-bold">Nearby attractions</h3><p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{hotel.nearby_attractions}</p></>}</Section>
        </div>
        <Enquiry key={hotel.id} hotel={hotel} roomId={roomId} setRoomId={setRoomId}/>
      </div>
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e0e7ee] bg-white px-4 py-3 lg:hidden"><a href="#hotel-enquiry" className="flex items-center justify-center gap-2 rounded-md bg-[#102941] p-3 text-sm font-semibold text-white"><CalendarDays size={17}/> Enquire Now</a></div><div className="h-14 lg:hidden"/>
  </main>;
}
