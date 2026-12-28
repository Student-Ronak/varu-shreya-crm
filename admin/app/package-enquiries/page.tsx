"use client";

import { useCallback, useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  CalendarDays, ChevronLeft, ChevronRight, Download,
  Eye, FileDown, Mail, MapPin, MessageSquareText,
  Phone, RefreshCw, Search, Users, X,
} from "lucide-react";

type Enquiry = {
  id: number;
  package_id: number;
  package_name: string;
  name: string;
  phone: string;
  email: string | null;
  departure_city: string | null;
  travel_date: string | null;
  travellers: number | null;
  enquiry_type: "package_enquiry" | "itinerary_download";
  message: string | null;
  created_at: string;
};
type Response = {
  success: boolean;
  message?: string;
  enquiries: Enquiry[];
  pagination: { page: number; limit: number; total: number; total_pages: number };
  stats: { total: number; package_enquiries: number; itinerary_downloads: number };
};

const PAGE_SIZE = 10;
const inputClass = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#1d476b] focus:ring-2 focus:ring-blue-100";
function dateOnly(value?: string | null) {
  if (!value) return "—";
  const prefix = String(value).slice(0, 10);
  const d = new Date(`${prefix}T00:00:00`);
  return Number.isNaN(d.getTime()) ? prefix : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function dateTime(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function typeLabel(type: Enquiry["enquiry_type"]) {
  return type === "itinerary_download" ? "Itinerary Download" : "Package Enquiry";
}
function csvCell(value: unknown) {
  let s = String(value ?? "");
  // Prevent spreadsheet formula injection when opened in Excel.
  if (/^[\s]*[=+@-]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function PackageEnquiryContent() {
  const { can } = useAuth();
  const canView = can("packages", "can_view");
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<Response | null>(null);
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (signal: { cancelled: boolean }) => {
    if (!canView) return;
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (submittedSearch) qs.set("search", submittedSearch);
      if (type) qs.set("enquiry_type", type);
      if (from) qs.set("date_from", from);
      if (to) qs.set("date_to", to);
      const result = await api<Response>(`/api/package-enquiries?${qs.toString()}`);
      if (!result.success) throw new Error(result.message || "Unable to load enquiries");
      if (!signal.cancelled) setData(result);
    } catch (e) {
      if (!signal.cancelled) { setData(null); setError(e instanceof Error ? e.message : "Unable to load enquiries"); }
    } finally {
      if (!signal.cancelled) setLoading(false);
    }
  }, [canView, page, submittedSearch, type, from, to]);

  useEffect(() => {
    const signal = { cancelled: false };
    void load(signal);
    return () => { signal.cancelled = true; };
  }, [load, refresh]);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selected]);

  function exportCSV() {
    if (!data?.enquiries.length) return;
    const headers = ["ID", "Package", "Name", "Phone", "Email", "Departure City", "Travel Date", "Travellers", "Enquiry Type", "Message", "Received At"];
    const content = [headers, ...data.enquiries.map((e) => [e.id, e.package_name, e.name, e.phone, e.email, e.departure_city, dateOnly(e.travel_date), e.travellers, typeLabel(e.enquiry_type), e.message, dateTime(e.created_at)])]
      .map((line) => line.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `package-enquiries-page-${page}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (!canView) return <div className="rounded-2xl bg-red-50 p-6 text-sm text-red-700">Package enquiries access denied. Check your Packages module View permission.</div>;
  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-5 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-[#102d4d] p-3 text-white"><MessageSquareText size={23} /></span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#bd9150]">VARU SHREYA · ENQUIRIES</p>
            <h1 className="mt-1 text-2xl font-bold text-[#0d2440]">Package Enquiries</h1>
            <p className="mt-1 text-sm text-slate-500">Website package enquiries and itinerary download leads.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setRefresh((n) => n + 1)} disabled={loading} className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50"><RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh</button>
          <button type="button" onClick={exportCSV} disabled={!data?.enquiries.length} title="Export current page (not all filtered results)" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#102d4d] px-4 text-sm font-medium text-white disabled:opacity-50"><Download size={16}/> CSV</button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[{label:"Matching Enquiries",value:data?.stats.total ?? "—",icon:MessageSquareText}, {label:"Package Enquiries",value:data?.stats.package_enquiries ?? "—",icon:Users},{label:"Itinerary Downloads",value:data?.stats.itinerary_downloads ?? "—",icon:FileDown}].map(({label,value,icon:Icon}) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-medium text-slate-500">{label}</span><Icon size={19} className="text-[#bf9559]"/></div><div className="mt-2 text-2xl font-bold text-[#102d4d]">{value}</div></div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form onSubmit={(e) => {e.preventDefault();setPage(1);setSubmittedSearch(search.trim());}} className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_175px_155px_155px_auto] xl:items-end">
          <label className="block"><span className="mb-1 block text-xs font-medium text-slate-600">Search Name / Mobile / Package</span><div className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input className={`${inputClass} pl-9`} value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search enquiries..."/></div></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-slate-600">Enquiry Type</span><select className={inputClass} value={type} onChange={(e)=>{setType(e.target.value);setPage(1);}}><option value="">All Types</option><option value="package_enquiry">Package Enquiry</option><option value="itinerary_download">Itinerary Download</option></select></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-slate-600">Received From</span><input type="date" className={inputClass} value={from} onChange={(e)=>{setFrom(e.target.value);setPage(1);}}/></label>
          <label className="block"><span className="mb-1 block text-xs font-medium text-slate-600">Received To</span><input type="date" className={inputClass} value={to} onChange={(e)=>{setTo(e.target.value);setPage(1);}}/></label>
          <button type="submit" className="h-10 rounded-xl bg-[#102d4d] px-5 text-sm font-semibold text-white">Search</button>
        </form>
        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 className="font-semibold text-[#102d4d]">Enquiry List</h2><p className="text-xs text-slate-500">Latest submissions first · {data?.pagination.total ?? 0} matching results</p></div>{loading && <span className="text-xs text-slate-500">Loading...</span>}</div>
        <div className="hidden overflow-x-auto lg:block"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Package</th><th className="px-4 py-3">Travel Details</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Received At</th><th className="px-4 py-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{data?.enquiries.map((e)=>(<tr key={e.id} className="hover:bg-slate-50/70"><td className="px-4 py-4"><div className="font-semibold text-slate-900">{e.name}</div><a href={`tel:${e.phone}`} className="mt-1 block text-xs text-blue-700">{e.phone}</a>{e.email && <span className="block max-w-[180px] truncate text-xs text-slate-500" title={e.email}>{e.email}</span>}</td><td className="px-4 py-4"><div className="max-w-[215px] font-medium text-slate-800">{e.package_name}</div><span className="text-xs text-slate-400">#{e.package_id}</span></td><td className="px-4 py-4"><div className="text-slate-700">{e.departure_city || "—"}</div><span className="text-xs text-slate-500">{dateOnly(e.travel_date)} · {e.travellers ?? "—"} travellers</span></td><td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${e.enquiry_type === "itinerary_download" ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-blue-800"}`}>{typeLabel(e.enquiry_type)}</span></td><td className="px-4 py-4 text-xs text-slate-600">{dateTime(e.created_at)}</td><td className="px-4 py-4 text-right"><button type="button" onClick={()=>setSelected(e)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-[#102d4d] hover:bg-slate-50"><Eye size={15}/> View</button></td></tr>))}</tbody></table></div>
        <div className="divide-y divide-slate-100 lg:hidden">{data?.enquiries.map((e)=>(<div key={e.id} className="p-4"><div className="flex items-start justify-between gap-3"><div><div className="font-semibold text-slate-900">{e.name}</div><a href={`tel:${e.phone}`} className="text-xs text-blue-700">{e.phone}</a></div><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${e.enquiry_type === "itinerary_download" ? "bg-amber-50 text-amber-800" : "bg-blue-50 text-blue-800"}`}>{typeLabel(e.enquiry_type)}</span></div><div className="mt-3 text-sm font-medium text-slate-800">{e.package_name}</div><p className="mt-1 text-xs text-slate-500">{e.departure_city || "—"} · {dateOnly(e.travel_date)} · {e.travellers ?? "—"} travellers</p><div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{dateTime(e.created_at)}</span><button type="button" onClick={()=>setSelected(e)} className="inline-flex items-center gap-1 font-semibold text-blue-700"><Eye size={15}/> View Details</button></div></div>))}</div>
        {!loading && data?.enquiries.length === 0 && <div className="p-12 text-center text-sm text-slate-500">No package enquiries found for these filters.</div>}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4"><span className="text-xs text-slate-500">Page {data?.pagination.page || page} of {Math.max(1, data?.pagination.total_pages || 1)}</span><div className="flex gap-2"><button type="button" disabled={loading || page <= 1} onClick={()=>setPage((n)=>Math.max(1,n-1))} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40"><ChevronLeft size={15}/> Previous</button><button type="button" disabled={loading || page >= (data?.pagination.total_pages || 1)} onClick={()=>setPage((n)=>n+1)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold disabled:opacity-40">Next <ChevronRight size={15}/></button></div></div>
      </section>

      {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 sm:p-5" role="dialog" aria-modal="true" aria-label="Package enquiry details" onMouseDown={(e)=>{if(e.currentTarget === e.target) setSelected(null)}}><div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"><header className="sticky top-0 flex items-start justify-between gap-3 border-b border-slate-100 bg-white p-5"><div><p className="text-[11px] font-semibold uppercase tracking-wider text-[#ba915b]">Enquiry #{selected.id}</p><h3 className="mt-1 text-xl font-bold text-[#102d4d]">{selected.name}</h3><p className="mt-1 text-sm text-slate-500">{selected.package_name}</p></div><button type="button" onClick={()=>setSelected(null)} aria-label="Close" className="rounded-lg bg-slate-100 p-2"><X size={18}/></button></header><div className="grid gap-4 p-5 sm:grid-cols-2">{[
        {label:"Mobile Number", value:selected.phone, icon:Phone}, {label:"Email",value:selected.email || "—",icon:Mail}, {label:"Departure City",value:selected.departure_city || "—",icon:MapPin},{label:"Travel Date",value:dateOnly(selected.travel_date),icon:CalendarDays},{label:"Travellers",value:selected.travellers == null ? "—" : String(selected.travellers),icon:Users},{label:"Enquiry Type",value:typeLabel(selected.enquiry_type),icon:FileDown},{label:"Submitted At",value:dateTime(selected.created_at),icon:CalendarDays}
        ].map(({label,value,icon:Icon})=><div key={label} className="rounded-xl bg-slate-50 p-3"><div className="flex items-center gap-2 text-xs text-slate-500"><Icon size={14}/>{label}</div><div className="mt-1 break-words text-sm font-semibold text-slate-900">{value}</div></div>)}<div className="sm:col-span-2"><p className="mb-2 text-xs font-semibold text-slate-600">Message</p><p className="min-h-24 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">{selected.message || "No message provided."}</p></div></div><footer className="flex flex-wrap gap-2 border-t border-slate-100 p-5"><a href={`tel:${selected.phone}`} className="inline-flex items-center gap-2 rounded-xl bg-[#102d4d] px-4 py-2.5 text-sm font-semibold text-white"><Phone size={16}/> Call Customer</a>{selected.email && <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"><Mail size={16}/> Email</a>}<button type="button" onClick={()=>setSelected(null)} className="ml-auto rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600">Close</button></footer></div></div>}
    </div>
  );
}

export default function PackageEnquiriesPage() {
  return <AdminShell><PackageEnquiryContent /></AdminShell>;
}
