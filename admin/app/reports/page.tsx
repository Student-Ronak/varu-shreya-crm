"use client";

import { useEffect, useMemo, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { AlertCircle, CalendarDays, Download, Loader2, RefreshCw, Search, TrendingUp } from "lucide-react";

type Booking = {id:number;booking_code:string;customer_name:string|null;start_date:string;pickup_location:string|null;drop_location:string|null;booking_status:string;driver_name:string;vehicle_name:string;deal_amount:number|string;received_amount:number|string;pending_amount:number|string;total_expense:number|string;gross_margin:number|string};
type Payment = {id:number;booking_id:number;booking_code:string;customer_name:string|null;payment_date:string;payment_type:string;payment_method:string;status:string;amount:number|string;transaction_reference:string|null};
type Expense = {id:number;booking_id:number;booking_code:string;customer_name:string|null;expense_date:string;charge_name:string|null;amount:number|string;description:string|null;driver_name:string};
type Response = {success:boolean;message?:string;bookings:Booking[];payments:Payment[];expenses:Expense[]};
type Tab = "bookings" | "collections" | "pending" | "expenses" | "profit";
const tabs: {id:Tab;name:string}[] = [{id:"bookings",name:"Bookings"},{id:"collections",name:"Collections"},{id:"pending",name:"Pending Payments"},{id:"expenses",name:"Expenses"},{id:"profit",name:"Profit / Loss"}];
const n = (v:unknown) => Number(v) || 0;
const money = (v:unknown) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n(v));
const dateText = (v?:string|null) => v ? v.split("-").reverse().join("/") : "—";
const input = "h-11 min-w-0 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500";
const escapeCsv = (x:unknown) => `"${String(x??"").replace(/"/g,'""')}"`;

function ReportsContent(){
  const {can} = useAuth();
  const allowed = can("reports","can_view");
  const [tab,setTab] = useState<Tab>("bookings");
  const [from,setFrom] = useState("");
  const [to,setTo] = useState("");
  const [applied,setApplied] = useState({from:"",to:""});
  const [refresh,setRefresh] = useState(0);
  const [search,setSearch] = useState("");
  const [data,setData] = useState<Response>({success:true,bookings:[],payments:[],expenses:[]});
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  useEffect(()=>{
    if(!allowed){setLoading(false);return;}
    const controller = new AbortController();
    async function load(){
      setLoading(true);setError("");
      try{
        const qs = new URLSearchParams();
        if(applied.from)qs.set("from",applied.from);
        if(applied.to)qs.set("to",applied.to);
        const result=await api<Response>(`/api/reports/overview${qs.size?`?${qs.toString()}`:""}`,{signal:controller.signal});
        if(controller.signal.aborted)return;
        if(!result.success||!Array.isArray(result.bookings)||!Array.isArray(result.payments)||!Array.isArray(result.expenses))throw Error(result.message||"Invalid reports API response.");
        setData(result);
      }catch(err){if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Unable to load reports.");}
      finally{if(!controller.signal.aborted)setLoading(false);}
    }
    void load();return()=>controller.abort();
  },[allowed,applied,refresh]);

  const visible = useMemo(()=>{
    const q=search.trim().toLowerCase();
    const match=(parts:unknown[])=>!q||parts.some(v=>String(v??"").toLowerCase().includes(q));
    return {
      bookings:data.bookings.filter(b=>match([b.booking_code,b.customer_name,b.pickup_location,b.drop_location,b.booking_status,b.driver_name])),
      pending:data.bookings.filter(b=>n(b.pending_amount)>0&&match([b.booking_code,b.customer_name,b.pickup_location,b.drop_location])),
      collections:data.payments.filter(p=>match([p.booking_code,p.customer_name,p.payment_type,p.payment_method,p.transaction_reference])),
      expenses:data.expenses.filter(e=>match([e.booking_code,e.customer_name,e.charge_name,e.description,e.driver_name])),
      profit:data.bookings.filter(b=>match([b.booking_code,b.customer_name,b.booking_status])),
    };
  },[data,search]);
  const summary=useMemo(()=>({
    deal:data.bookings.reduce((a,b)=>a+n(b.deal_amount),0),
    received:data.bookings.reduce((a,b)=>a+n(b.received_amount),0),
    pending:data.bookings.reduce((a,b)=>a+n(b.pending_amount),0),
    tripExpense:data.bookings.reduce((a,b)=>a+n(b.total_expense),0),
    margin:data.bookings.reduce((a,b)=>a+n(b.gross_margin),0),
    collected:data.payments.reduce((a,p)=>a+(p.status==='successful'?(p.payment_type==='refund'?-n(p.amount):n(p.amount)):0),0),
    spent:data.expenses.reduce((a,e)=>a+n(e.amount),0),
  }),[data]);
  const rows = visible[tab];
  const columns= tab==="bookings"?["Booking","Customer","Trip Date","Route","Status","Deal","Received","Pending"]
    :tab==="collections"?["Date","Booking","Customer","Type","Method","Status","Amount"]
    :tab==="pending"?["Booking","Customer","Trip Date","Deal","Received","Pending"]
    :tab==="expenses"?["Date","Booking","Category","Driver","Description","Amount"]
    :["Booking","Customer","Trip Date","Deal","Total Expense","Gross Margin"];
  const rowValues=(item:Booking|Payment|Expense): unknown[]=>{
    if(tab==="bookings"){const b=item as Booking;return [b.booking_code,b.customer_name,b.start_date,`${b.pickup_location||"—"} → ${b.drop_location||"—"}`,b.booking_status,n(b.deal_amount),n(b.received_amount),n(b.pending_amount)];}
    if(tab==="collections"){const p=item as Payment;return [p.payment_date,p.booking_code,p.customer_name,p.payment_type,p.payment_method,p.status,(p.payment_type==="refund"?-1:1)*n(p.amount)];}
    if(tab==="pending"){const b=item as Booking;return [b.booking_code,b.customer_name,b.start_date,n(b.deal_amount),n(b.received_amount),n(b.pending_amount)];}
    if(tab==="expenses"){const e=item as Expense;return [e.expense_date,e.booking_code,e.charge_name,e.driver_name,e.description,n(e.amount)];}
    const b=item as Booking;return [b.booking_code,b.customer_name,b.start_date,n(b.deal_amount),n(b.total_expense),n(b.gross_margin)];
  };
  function downloadCsv(){
    const csv="\uFEFF"+[columns,...rows.map(r=>rowValues(r).map(v=>String(v??"")))].map(line=>line.map(escapeCsv).join(",")).join("\r\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`varu-shreya-${tab}-${applied.from||"all"}-${applied.to||"all"}.csv`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  }
  const statCards=[
    {name:"Booking Deal Total",amount:summary.deal,sub:"Selected trip dates"},
    {name:"Customer Pending",amount:summary.pending,sub:"Selected bookings"},
    {name:"Collection in Period",amount:summary.collected,sub:"Successful receipts − refunds"},
    {name:"Expenses in Period",amount:summary.spent,sub:"By expense date"},
    {name:"Booking Gross Margin",amount:summary.margin,sub:"Deal − entire trip expenses"},
  ];
  return <div className="w-full min-w-0 space-y-5 pb-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Reports</h1><p className="mt-1 text-sm text-slate-500">Booking performance, collections, pending amounts and trip expenses.</p></div><button type="button" disabled={loading||!allowed} onClick={downloadCsv} className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white disabled:opacity-50"><Download size={17}/> Export CSV</button></div>
    {!allowed?<div className="rounded-xl border bg-white p-5 text-sm text-red-600">You do not have permission to view Reports.</div>:<>
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto_auto]"><label className="block"><span className="mb-1 block text-xs font-medium text-slate-500">From</span><input aria-label="From date" className={input} type="date" value={from} max={to||undefined} onChange={e=>setFrom(e.target.value)}/></label><label className="block"><span className="mb-1 block text-xs font-medium text-slate-500">To</span><input aria-label="To date" className={input} type="date" value={to} min={from||undefined} onChange={e=>setTo(e.target.value)}/></label><button className="h-11 self-end rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50" disabled={loading||!!(from&&to&&from>to)} onClick={()=>{setApplied({from,to});setSearch("");}}>Apply</button><button className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-xl border border-slate-200 px-3 text-sm" onClick={()=>{setFrom("");setTo("");setApplied({from:"",to:""});setSearch("");}}><RefreshCw size={16}/> Clear</button></div><p className="mt-3 text-xs leading-5 text-slate-500">Dates filter bookings by trip start, payments by payment date and expenses by expense date. Pending and gross margin use the complete lifetime balance/expenses of bookings in the selected trip period.</p></section>
      {error&&<div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18}/>{error}</div>}
      {loading?<div className="flex min-h-48 items-center justify-center gap-2 rounded-xl border bg-white text-sm text-slate-500"><Loader2 className="animate-spin" size={18}/> Loading reports...</div>:<>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">{statCards.map((s,i)=><div key={s.name} className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm ${i===4?"col-span-2 xl:col-span-1":""}`}><p className="text-xs font-medium text-slate-500">{s.name}</p><p className={`mt-2 break-words text-lg font-bold ${i===1?'text-amber-700':i===4?(s.amount<0?'text-red-600':'text-emerald-700'):'text-slate-900'}`}>{money(s.amount)}</p><p className="mt-1 text-[11px] text-slate-400">{s.sub}</p></div>)}</div>
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-3 sm:p-4"><div className="flex gap-2 overflow-x-auto pb-2">{tabs.map(t=><button key={t.id} type="button" onClick={()=>{setTab(t.id);setSearch("");}} className={`shrink-0 rounded-xl px-3 py-2.5 text-sm font-medium ${tab===t.id?'bg-blue-600 text-white':'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>{t.name}</button>)}</div><div className="mt-3 flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-900">{tabs.find(t=>t.id===tab)?.name} <span className="text-xs font-normal text-slate-400">({rows.length})</span></span><div className="relative w-full sm:w-64"><Search size={16} className="absolute left-3 top-3.5 text-slate-400"/><input aria-label="Search report" value={search} onChange={e=>setSearch(e.target.value)} className={input+" pl-9"} placeholder="Search report..."/></div></div></div>
          {rows.length===0?<div className="p-14 text-center text-sm text-slate-500">No records found for this selection.</div>:<>
            <div className="divide-y divide-slate-100 md:hidden">{rows.map((item,index)=>{const values=rowValues(item);return <article key={`${tab}-${(item as {id:number}).id}-${index}`} className="space-y-2.5 p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="break-all text-sm font-semibold text-slate-900">{String(tab==='expenses'||tab==='collections'?values[1]:values[0]||'—')}</p><p className="mt-1 text-xs text-slate-500">{String(tab==='expenses'||tab==='collections'?values[0]:values[2]||'—')}</p></div><p className="shrink-0 text-sm font-bold text-slate-900">{money(values[values.length-1])}</p></div><div className="grid grid-cols-2 gap-x-3 gap-y-2">{columns.slice(1,-1).map((col,i)=><div key={col} className="min-w-0"><p className="text-[11px] text-slate-400">{col}</p><p className="break-words text-xs text-slate-700">{typeof values[i+1]==='number'?money(values[i+1]):String(values[i+1]??'—')}</p></div>)}</div></article>})}</div>
            <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{columns.map(h=><th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{rows.map((r,index)=><tr key={`${tab}-${(r as {id:number}).id}-${index}`} className="hover:bg-slate-50">{rowValues(r).map((value,i)=><td key={i} className="max-w-52 px-4 py-3 text-slate-700">{typeof value==='number'?<span className="whitespace-nowrap font-medium">{money(value)}</span>:<span className="break-words">{String(value??'—')}</span>}</td>)}</tr>)}</tbody></table></div>
          </>}
        </section>
        <p className="flex items-start gap-2 text-xs leading-5 text-slate-500"><TrendingUp size={14} className="mt-0.5 shrink-0"/>Gross margin = deal amount minus trip expenses. It is not cash in hand: receivables are shown separately. Refunds reduce net collections.</p>
      </>}
    </>}
  </div>;
}
export default function ReportsPage(){return <AdminShell><ReportsContent/></AdminShell>;}
