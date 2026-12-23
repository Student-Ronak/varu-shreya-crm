"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import AdminShell from "@/components/AdminShell";
import {useAuth} from "@/context/AuthContext";
import {api} from "@/lib/api";
import {ArrowLeft,Save,ImagePlus,X} from "lucide-react";

type Mode="route"|"listing";
type Opt={id:number;name:string};
type RecordData=Record<string,unknown>;
const API_BASE=(process.env.NEXT_PUBLIC_API_URL||"http://localhost:5000").replace(/\/$/,"");
const cfg={route:{url:"/taxi-routes",api:"/api/taxi-routes",key:"taxi_routes",title:"Taxi Route",entity:"route",folder:"taxi-routes"},listing:{url:"/taxi-listings",api:"/api/taxi-listings",key:"taxi_listings",title:"Taxi Listing",entity:"listing",folder:"taxi-listings"}} as const;
const initialRoute={name:"",slug:"",short_description:"",trip_type_id:"",pickup_city_id:"",drop_city_id:"",distance_km:"",duration_minutes:"",sort_order:"0",is_active:"1"};
const initialListing={route_id:"",cab_type_id:"",car_name:"",car_model:"",seating_capacity:"4",luggage_capacity:"0",ac_type:"ac",car_description:"",regular_price:"0",offer_price:"",taxes_charges:"0",included_km:"",extra_km_charge:"",driver_allowance:"0",toll_included:"0",parking_included:"0",night_charge:"0",sort_order:"0",is_active:"1"};
const styles={label:"flex flex-col gap-1 text-sm font-medium text-slate-700",input:"h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none",area:"min-h-24 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm"};
function slugify(s:string){return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,300)}
const imageUrl=(f:string,folder:string)=>/^https?:\/\//.test(f)?f:`${API_BASE}/uploads/${folder}/${encodeURIComponent(f.replace(/\\/g,"/").split("/").pop()||"")}`;
function Editor({mode,id}:{mode:Mode;id?:string}){
 const config=cfg[mode],editing=Boolean(id),router=useRouter();const {can}=useAuth();const allowed=can(config.key,editing?"can_edit":"can_add");
 const [values,setValues]=useState<Record<string,string>>(mode==="route"?{...initialRoute}:{...initialListing});
 const [lookups,setLookups]=useState<{trip_types?:Opt[];cities?:Opt[];cab_types?:Opt[];routes?:Opt[]}>({});
 const [oldImage,setOldImage]=useState<string|null>(null),[image,setImage]=useState<File|null>(null),[removeImage,setRemoveImage]=useState(false),[preview,setPreview]=useState<string|null>(null);
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState("");
 const change=(k:string,v:string)=>setValues(p=>({...p,[k]:v}));
 useEffect(()=>{if(!image){setPreview(null);return;}const url=URL.createObjectURL(image);setPreview(url);return()=>URL.revokeObjectURL(url)},[image]);
 useEffect(()=>{if(!allowed){setLoading(false);return;}let live=true;
 (async()=>{try{setLoading(true);const opts=await api<{success:boolean;message?:string;trip_types?:Opt[];cities?:Opt[];cab_types?:Opt[];routes?:Opt[]}>(`${config.api}/lookups`);
 if(!opts.success)throw Error(opts.message||"Could not load dropdowns");if(live)setLookups(opts);
 if(editing){const response=await api<{success:boolean;message?:string;route?:RecordData;listing?:RecordData}>(`${config.api}/${id}`);
 if(!response.success)throw Error(response.message||"Record not found");const record=(mode==="route"?response.route:response.listing)||{};
 if(live){setValues(p=>Object.fromEntries(Object.keys(p).map(k=>[k,record[k]==null?p[k]:String(record[k])])));setOldImage(typeof record.image==="string"?record.image:null);}}
 }catch(e){if(live)setError(e instanceof Error?e.message:"Unable to load form")}finally{if(live)setLoading(false)}})();return()=>{live=false};
 },[allowed,id,editing,config.api,mode]);
 const input=(name:string,title:string,type="text",required=false)=> <label key={name} className={styles.label}>{title}{required?" *":""}<input className={styles.input} type={type} required={required} min={type==="number"?"0":undefined} step={type==="number"?"any":undefined} value={values[name]??""} onChange={e=>{change(name,e.target.value);if(name==="name"&&!editing)change("slug",slugify(e.target.value))}} /></label>;
 const select=(name:string,title:string,options:{value:string;label:string}[],required=false)=><label key={name} className={styles.label}>{title}{required?" *":""}<select required={required} className={styles.input} value={values[name]??""} onChange={e=>change(name,e.target.value)}><option value="">Select {title}</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
 const from=(records?:Opt[])=> (records||[]).map(x=>({value:String(x.id),label:x.name}));
 const yn=[{value:"1",label:"Yes"},{value:"0",label:"No"}];
 async function save(e:FormEvent){e.preventDefault();if(!allowed||saving)return;setSaving(true);setError("");try{const body=new FormData();Object.entries(values).forEach(([k,v])=>body.append(k,v));if(image)body.append("image",image);if(removeImage)body.append("remove_image","1");
 const r=await api<{success:boolean;message?:string}>(editing?`${config.api}/${id}`:config.api,{method:editing?"PUT":"POST",body});if(!r.success)throw Error(r.message||"Unable to save");router.replace(config.url);router.refresh();
 }catch(e){setError(e instanceof Error?e.message:"Save failed")}finally{setSaving(false)}}
 return <div className="w-full min-w-0 space-y-4 pb-10"><div className="flex items-center gap-3"><Link href={config.url} className="rounded-lg border bg-white p-2"><ArrowLeft size={18}/></Link><h1 className="text-2xl font-bold">{editing?"Edit":"Add"} {config.title}</h1></div>
 {!allowed?<div className="rounded-lg bg-red-50 p-4 text-red-700">Access denied: {config.key}</div>:loading?<div className="rounded-lg bg-white p-8">Loading...</div>:<form onSubmit={save} className="space-y-4">
 {error&&<div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
 <section className="rounded-xl border bg-white p-5"><h2 className="mb-4 text-lg font-bold">{config.title} Details</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
 {mode==="route"?<>
 {input("name","Route Name", "text",true)}<label className={styles.label}>Slug *<input className={styles.input} required value={values.slug||""} onChange={e=>change("slug",slugify(e.target.value))}/></label>
 {select("trip_type_id","Trip Type",from(lookups.trip_types),true)}
 {select("pickup_city_id","Pickup City",from(lookups.cities))}{select("drop_city_id","Drop City",from(lookups.cities))}
 {input("distance_km","Approx. Distance (KM)","number")}{input("duration_minutes","Duration (Minutes)","number")}
 </>:<>
 {select("route_id","Route",from(lookups.routes),true)}{select("cab_type_id","Cab Type",from(lookups.cab_types),true)}{input("car_name","Car Name", "text",true)}{input("car_model","Car Model")}
 {input("seating_capacity","Seating Capacity","number",true)}{input("luggage_capacity","Luggage Capacity","number")}
 {select("ac_type","AC Type",[{value:"ac",label:"AC"},{value:"non_ac",label:"Non-AC"}],true)}
 {input("regular_price","Regular Price (₹)","number",true)}{input("offer_price","Offer Price (₹)","number")}
 {input("taxes_charges","Taxes & Charges (₹)","number")}{input("included_km","Included KM","number")}
 {input("extra_km_charge","Extra KM Charge (₹)","number")}{input("driver_allowance","Driver Allowance (₹)","number")}{input("night_charge","Night Charge (₹)","number")}
 {select("toll_included","Toll Included",yn)}{select("parking_included","Parking Included",yn)}
 </>}
 {input("sort_order","Sort Order","number")}{select("is_active","Status",[{value:"1",label:"Active"},{value:"0",label:"Inactive"}],true)}
 </div><div className="mt-4"><label className={styles.label}>{mode==="route"?"Short Description":"Car Description"}<textarea className={styles.area} maxLength={mode==="route"?500:500} value={values[mode==="route"?"short_description":"car_description"]||""} onChange={e=>change(mode==="route"?"short_description":"car_description",e.target.value)}/></label></div></section>
 <section className="rounded-xl border bg-white p-5"><h2 className="mb-3 text-lg font-bold">Image</h2><p className="mb-3 text-xs text-slate-500">JPG/PNG/WebP up to 5 MB. Database stores filename only.</p>
 {(preview||oldImage&&!removeImage)&&<div className="mb-3"><img src={preview||imageUrl(oldImage!,config.folder)} alt="Preview" className="h-36 w-52 rounded-lg border object-cover"/><button type="button" className="mt-2 flex items-center gap-1 text-sm text-red-600" onClick={()=>{setImage(null);setRemoveImage(true)}}><X size={15}/> Remove Image</button></div>}
 <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm"><ImagePlus size={17}/>Choose Image<input className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f){if(f.size>5*1024*1024){setError("Image must be under 5 MB");return;}setImage(f);setRemoveImage(false)}}}/></label></section>
 <div className="flex justify-end gap-3 rounded-xl border bg-white p-4"><Link href={config.url} className="rounded-lg border px-4 py-2">Cancel</Link><button disabled={saving} className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white disabled:opacity-60"><Save size={16}/>{saving?"Saving...":editing?"Update":"Save"} {config.title}</button></div></form>}</div>
}
export default function TaxiForm({mode,id}:{mode:Mode;id?:string}){return <AdminShell><Editor mode={mode} id={id}/></AdminShell>}
