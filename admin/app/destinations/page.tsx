"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { ChevronLeft, ChevronRight, Edit, Eye, ImageIcon, MapPin, Plus, Power, RefreshCw, Star, X } from "lucide-react";

type Destination = { id:number; name:string; slug:string; state:string; country:string; description:string|null; image:string|null; is_active:number; is_featured:number; sort_order:number; created_at?:string; updated_at?:string };
type Filters = { search:string; status:string; featured:string };
type Data = { success:boolean; message?:string; rows:Destination[]; stats:{total:number;active:number;inactive:number;featured:number}; pagination:{page:number;limit:number;total:number;total_pages:number} };
type Mode = "add"|"edit"|"view"|"status"|"featured";
const endpoint="/api/destinations";
const empty:Filters={search:"",status:"",featured:""};
const field="mt-1.5 block h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#102d4d] outline-none focus:border-[#102d4d] focus:ring-2 focus:ring-blue-100";
const btn="grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition hover:brightness-95";
const on=(v:unknown)=>Number(v)===1;
const slugify=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
const base=(process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000").replace(/\/+$/,"").replace(/\/api$/,"");
function imageUrl(value:string|null|undefined){
  if(!value)return "";
  if(/^https?:\/\//i.test(value))return value;
  const file=value.replace(/\\/g,"/").split("/").pop();
  return file?base+"/uploads/destinations/"+encodeURIComponent(file):"";
}
function Photo({src,alt,className}:{src:string;alt:string;className:string}){
  const [failed,setFailed]=useState(false);
  useEffect(()=>setFailed(false),[src]);
  return <div className={"grid place-items-center overflow-hidden rounded-lg bg-slate-100 text-slate-400 "+className}>{src&&!failed?<img src={src} alt={alt} onError={()=>setFailed(true)} className="h-full w-full object-cover"/>:<ImageIcon size={23}/>}</div>;
}
function Badge({value,featured=false}:{value:number;featured?:boolean}){
  return <span className={"inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold "+(on(value)?featured?"bg-amber-50 text-amber-700":"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-500")}>{featured?(on(value)?"Featured":"Regular"):(on(value)?"Active":"Inactive")}</span>;
}
function Editor({mode,row,states,onClose,onSaved}:{mode:Mode;row:Destination|null;states:{id:number;name:string}[];onClose:()=>void;onSaved:(msg:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null),lock=useRef(false);
  const [form,setForm]=useState({name:row?.name||"",slug:row?.slug||"",state:row?.state||"",country:row?.country||"India",description:row?.description||"",sort_order:String(row?.sort_order??0)});
  const [manualSlug,setManualSlug]=useState(!!row),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const view=mode==="view",confirm=mode==="status"||mode==="featured";
  const title=mode==="add"?"Add Destination":mode==="edit"?"Edit Destination":view?"Destination Details":mode==="status"?(on(row?.is_active)?"Deactivate Destination":"Activate Destination"):(on(row?.is_featured)?"Remove Featured":"Mark as Featured");
  useEffect(()=>{const d=dialog.current;if(!d)return;d.showModal();return()=>{if(d.open)d.close();};},[]);
  useEffect(()=>{if(!file){setPreview("");return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  function change(k:keyof typeof form,v:string){setForm(f=>({...f,[k]:v,...(k==="name"&&!manualSlug?{slug:slugify(v)}:{})}));}
  async function submit(ev:FormEvent){
    ev.preventDefault();if(view||lock.current)return;setError("");
    if(!confirm&&(!form.name.trim()||!form.state.trim()||!form.country.trim()||!slugify(form.slug||form.name))){setError("Name, valid slug, state and country are required.");return;}
    if(file&&(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024)){setError("Choose a JPG, PNG or WebP image up to 5 MB.");return;}
    lock.current=true;setBusy(true);
    try{
      let result:{success:boolean;message?:string};
      if(confirm){
        const body=mode==="status"?{is_active:on(row?.is_active)?0:1}:{is_featured:on(row?.is_featured)?0:1};
        result=await api<{success:boolean;message?:string}>(endpoint+"/"+row!.id+"/"+mode,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      }else{
        const fd=new FormData();Object.entries(form).forEach(([key,value])=>fd.append(key,value));if(file)fd.append("image",file);
        result=await api<{success:boolean;message?:string}>(mode==="add"?endpoint:endpoint+"/"+row!.id,{method:mode==="add"?"POST":"PUT",body:fd});
      }
      if(!result.success)throw Error(result.message||"Unable to save destination.");
      onSaved(result.message||"Destination saved.");
    }catch(e){setError(e instanceof Error?e.message:"Unable to save destination.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <dialog ref={dialog} aria-label={title} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}} className={"fixed inset-0 m-auto max-h-[90dvh] w-[94%] overflow-hidden rounded-xl border-0 bg-white p-0 text-[#102d4d] shadow-2xl backdrop:bg-slate-950/60 "+(confirm?"max-w-md":"max-w-2xl")}>
    <form onSubmit={submit} className="flex max-h-[90dvh] flex-col">
      <header className="flex shrink-0 items-center justify-between gap-3 bg-[#102d4d] px-5 py-4 text-white"><h2 className="text-lg font-semibold">{title}</h2><button type="button" onClick={onClose} disabled={busy} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg border border-white/20 bg-white/10"><X size={18}/></button></header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
        {confirm?<p className="text-sm leading-6">Confirm: {title.toLowerCase()} — <strong>{row?.name}</strong>?</p>:view&&row?<><Photo src={imageUrl(row.image)} alt={row.name} className="h-56 w-full"/><div className="flex flex-wrap items-center gap-2"><h3 className="mr-auto text-xl font-bold">{row.name}</h3><Badge value={row.is_active}/><Badge value={row.is_featured} featured/></div><div className="grid gap-3 sm:grid-cols-2">{[["Slug",row.slug],["State",row.state],["Country",row.country],["Sort order",row.sort_order]].map(([a,b])=><div key={a} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-xs text-slate-500">{a}</p><p className="mt-1 break-words text-sm font-semibold">{b||"—"}</p></div>)}</div><div><h3 className="mb-2 text-sm font-semibold">Description</h3><p className="whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6">{row.description||"No description."}</p></div></>:<>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-600">Destination name *<input autoFocus required maxLength={150} disabled={busy} className={field} value={form.name} onChange={e=>change("name",e.target.value)} placeholder="e.g. Agra"/></label>
            <label className="text-xs font-semibold text-slate-600">Slug *<input required maxLength={180} disabled={busy} className={field} value={form.slug} onChange={e=>{setManualSlug(true);change("slug",e.target.value);}} placeholder="agra"/></label>
            <label className="text-xs font-semibold text-slate-600">State *<input required list="destination-states" maxLength={100} disabled={busy} className={field} value={form.state} onChange={e=>change("state",e.target.value)} placeholder="Select or enter state"/><datalist id="destination-states">{states.map(s=><option key={s.id} value={s.name}/>)}</datalist></label>
            <label className="text-xs font-semibold text-slate-600">Country *<input required maxLength={100} disabled={busy} className={field} value={form.country} onChange={e=>change("country",e.target.value)}/></label>
            <label className="text-xs font-semibold text-slate-600">Sort order<input required type="number" min={0} max={1000000} step={1} disabled={busy} className={field} value={form.sort_order} onChange={e=>change("sort_order",e.target.value)}/></label>
          </div>
          <label className="block text-xs font-semibold text-slate-600">Description<textarea rows={4} maxLength={10000} disabled={busy} className={field+" h-auto py-3"} value={form.description} onChange={e=>change("description",e.target.value)} placeholder="About this destination"/></label>
          <label className="block text-xs font-semibold text-slate-600">Destination image<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className={field+" h-auto py-2"} onChange={e=>setFile(e.target.files?.[0]||null)}/><span className="mt-1 block font-normal text-slate-500">JPG, PNG or WebP · up to 5 MB</span></label>
          {(preview||row?.image)&&<Photo src={preview||imageUrl(row?.image)} alt="Destination preview" className="h-40 w-full sm:w-64"/>}
        </>}
        {error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </div>
      <footer className="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4"><button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold">{view?"Close":"Cancel"}</button>{!view&&<button type="submit" disabled={busy} className="rounded-lg bg-[#102d4d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy?"Saving…":confirm?"Confirm":mode==="edit"?"Update Destination":"Save Destination"}</button>}</footer>
    </form>
  </dialog>;
}
function Content(){
  const {can}=useAuth();
  const view=can("destinations","can_view"),add=can("destinations","can_add"),edit=can("destinations","can_edit"),status=can("destinations","can_status");
  const [draft,setDraft]=useState<Filters>(empty),[filter,setFilter]=useState<Filters>(empty),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
  const [data,setData]=useState<Data|null>(null),[states,setStates]=useState<{id:number;name:string}[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [modal,setModal]=useState<{mode:Mode;row:Destination|null}|null>(null);
  useEffect(()=>{if(!view)return;let cancel=false;api<{success:boolean;states:{id:number;name:string}[]}>(endpoint+"/states").then(r=>{if(!cancel&&r.success)setStates(r.states);}).catch(()=>{});return()=>{cancel=true;};},[view,refresh]);
  useEffect(()=>{
    if(!view)return;let cancel=false;setBusy(true);setError("");setData(null);
    api<Data>(endpoint+"?"+new URLSearchParams({page:String(page),limit:"15",...filter})).then(r=>{if(!r.success)throw Error(r.message||"Unable to load destinations.");if(cancel)return;const max=Math.max(1,r.pagination.total_pages);if(page>max){setPage(max);return;}setData(r);}).catch(e=>{if(!cancel)setError(e instanceof Error?e.message:"Unable to load destinations.");}).finally(()=>{if(!cancel)setBusy(false);});
    return()=>{cancel=true;};
  },[view,page,filter,refresh]);
  if(!view)return <div className="p-6 text-sm text-slate-600">You do not have permission to view destinations.</div>;
  const open=(mode:Mode,row:Destination|null)=>setModal({mode,row});
  return <div className="space-y-5 p-4 text-[#102d4d] sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold">Destination Master</h1><p className="mt-1 text-sm text-slate-500">Manage travel destinations and featured locations.</p></div><div className="flex gap-2"><button type="button" aria-label="Refresh" title="Refresh" onClick={()=>setRefresh(r=>r+1)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white"><RefreshCw size={17}/></button>{add&&<button type="button" onClick={()=>open("add",null)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#102d4d] px-4 text-sm font-semibold text-white"><Plus size={17}/> Add Destination</button>}</div></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{[["Total destinations",data?.stats.total,"text-blue-700"],["Active",data?.stats.active,"text-emerald-700"],["Inactive",data?.stats.inactive,"text-slate-500"],["Featured",data?.stats.featured,"text-amber-700"]].map(([label,n,color])=><div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs font-semibold text-slate-500">{label}</p><p className={"mt-2 text-2xl font-bold "+color}>{n??"—"}</p></div>)}</div>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <form onSubmit={e=>{e.preventDefault();setPage(1);setFilter({...draft});}} className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_auto]">
        <label className="text-xs font-semibold text-slate-600">Search<input className={field} placeholder="Name, state, country or slug" value={draft.search} onChange={e=>setDraft(d=>({...d,search:e.target.value}))}/></label>
        <label className="text-xs font-semibold text-slate-600">Status<select className={field} value={draft.status} onChange={e=>setDraft(d=>({...d,status:e.target.value}))}><option value="">All statuses</option><option value="1">Active</option><option value="0">Inactive</option></select></label>
        <label className="text-xs font-semibold text-slate-600">Featured<select className={field} value={draft.featured} onChange={e=>setDraft(d=>({...d,featured:e.target.value}))}><option value="">All destinations</option><option value="1">Featured</option><option value="0">Regular</option></select></label>
        <div className="flex gap-2"><button className="h-11 rounded-lg bg-[#102d4d] px-5 text-sm font-semibold text-white" type="submit">Search</button><button type="button" onClick={()=>{setDraft({...empty});setFilter({...empty});setPage(1);}} className="h-11 rounded-lg border border-slate-200 px-4 text-sm">Reset</button></div>
      </form>
      {notice&&<p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      {error&&<p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    </section>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="p-4"><h2 className="font-bold">Destination list</h2><p className="text-xs text-slate-500">{busy?"Loading…":(data?.pagination.total??0)+" matching records"}</p></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse border border-slate-200 text-left text-sm [&_th]:border [&_th]:border-slate-200 [&_td]:border [&_td]:border-slate-200">
        <thead className="bg-slate-100 text-xs text-[#102d4d]"><tr>{["S.No.","Image","Destination","State / Country","Sort","Featured","Status","Actions"].map(h=><th key={h} className="whitespace-nowrap px-3 py-3">{h}</th>)}</tr></thead>
        <tbody>{data?.rows.map((row,i)=><tr key={row.id} className="hover:bg-slate-50"><td className="px-3 py-3 text-xs text-slate-500">{(page-1)*15+i+1}</td><td className="px-3 py-3"><Photo src={imageUrl(row.image)} alt={row.name} className="h-12 w-16"/></td><td className="px-3 py-3"><p className="font-semibold">{row.name}</p><p className="mt-1 break-all text-xs text-slate-500">{row.slug}</p></td><td className="px-3 py-3">{row.state}<p className="mt-1 text-xs text-slate-500">{row.country}</p></td><td className="px-3 py-3 tabular-nums">{row.sort_order}</td><td className="px-3 py-3"><Badge value={row.is_featured} featured/></td><td className="px-3 py-3"><Badge value={row.is_active}/></td><td className="px-3 py-3"><div className="flex flex-nowrap items-center gap-2"><button type="button" aria-label={"View "+row.name} title="View details" onClick={()=>open("view",row)} className={btn+" border-slate-200 bg-slate-50 text-[#102d4d]"}><Eye size={16}/></button>{edit&&<button type="button" aria-label={"Edit "+row.name} title="Edit" onClick={()=>open("edit",row)} className={btn+" border-blue-200 bg-blue-50 text-blue-700"}><Edit size={16}/></button>}{status&&<><button type="button" title={on(row.is_featured)?"Remove featured":"Mark featured"} aria-label={(on(row.is_featured)?"Remove featured ":"Feature ")+row.name} onClick={()=>open("featured",row)} className={btn+" border-amber-200 bg-amber-50 text-amber-700"}><Star size={16} fill={on(row.is_featured)?"currentColor":"none"}/></button><button type="button" title={on(row.is_active)?"Deactivate":"Activate"} aria-label={(on(row.is_active)?"Deactivate ":"Activate ")+row.name} onClick={()=>open("status",row)} className={btn+(on(row.is_active)?" border-red-200 bg-red-50 text-red-700":" border-emerald-200 bg-emerald-50 text-emerald-700")}><Power size={16}/></button></>}</div></td></tr>)}</tbody>
      </table></div>{!busy&&!error&&data?.rows.length===0&&<div className="grid place-items-center gap-2 p-10 text-sm text-slate-500"><MapPin size={28}/> No destinations found.</div>}
      <footer className="flex flex-wrap items-center justify-between gap-3 p-4"><span className="text-xs text-slate-500">Page {page} of {Math.max(1,data?.pagination.total_pages||1)}</span><div className="flex gap-2"><button type="button" disabled={busy||page<=1} onClick={()=>setPage(p=>p-1)} className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40"><ChevronLeft size={16}/> Previous</button><button type="button" disabled={busy||page>=(data?.pagination.total_pages||1)} onClick={()=>setPage(p=>p+1)} className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">Next <ChevronRight size={16}/></button></div></footer>
    </section>
    {modal&&<Editor key={modal.mode+":"+modal.row?.id} mode={modal.mode} row={modal.row} states={states} onClose={()=>setModal(null)} onSaved={msg=>{setModal(null);setNotice(msg);setRefresh(r=>r+1);}}/>}
  </div>;
}
export default function DestinationsPage(){return <AdminShell><Content/></AdminShell>;}
