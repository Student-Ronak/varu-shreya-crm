"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Faq = { id: number; question: string; answer: string };
const PAGE_SIZE = 10;

function FaqList() {
  const { can } = useAuth();
  const canView = can("faqs", "can_view");
  const canAdd = can("faqs", "can_add");
  const canEdit = can("faqs", "can_edit");
  const canDelete = can("faqs", "can_delete");
  const [items, setItems] = useState<Faq[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (signal: AbortSignal) => {
    if (!canView) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const result = await api<{ success: boolean; faqs: Faq[]; message?: string }>("/api/faqs", { signal });
      if (signal.aborted) return;
      if (!result.success || !Array.isArray(result.faqs)) throw new Error(result.message || "Unable to load FAQs");
      setItems(result.faqs);
    } catch (e) {
      if (!signal.aborted) setError(e instanceof Error ? e.message : "Unable to load FAQs");
    } finally { if (!signal.aborted) setLoading(false); }
  }, [canView]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, refresh]);

  const filtered = useMemo(() => items.filter(f => `${f.question} ${f.answer} ${f.id}`.toLowerCase().includes(search.trim().toLowerCase())), [items, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(offset, offset + PAGE_SIZE);

  const remove = async (faq: Faq) => {
    if (!canDelete || deleting !== null) return;
    if (!window.confirm(`Delete FAQ #${faq.id}? This cannot be undone.\n\n${faq.question}`)) return;
    setDeleting(faq.id); setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(`/api/faqs/${faq.id}`, { method: "DELETE" });
      if (!result.success) throw new Error(result.message || "Unable to delete FAQ");
      setItems(prev => prev.filter(f => f.id !== faq.id));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete FAQ"); }
    finally { setDeleting(null); }
  };

  return <div className="w-full min-w-0 space-y-4 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">FAQs</h1><p className="mt-1 text-sm text-slate-500">Manage questions and answers for your website.</p></div>
      {canAdd && <Link href="/faqs/add" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"><Plus size={16}/>Add FAQ</Link>}
    </div>
    <div className="rounded-xl border bg-white p-4"><span className="text-xs text-slate-500">Total FAQs</span><div className="text-2xl font-bold">{items.length}</div></div>
    <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <strong className="text-sm">FAQ List ({filtered.length})</strong>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-72"><Search size={16} className="absolute left-3 top-3 text-slate-400"/>
            <input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search questions or answers..." className="h-10 w-full rounded-lg border pl-9 pr-3 text-sm"/>
          </div>
          <button type="button" title="Refresh" disabled={loading} onClick={()=>setRefresh(v=>v+1)} className="rounded-lg border p-2.5"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/></button>
        </div>
      </div>
      {error && <div className="m-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16}/>{error}</div>}
      {!canView ? <div className="p-10 text-center text-rose-600">Access denied</div>
      : loading ? <div className="flex justify-center gap-2 p-12 text-slate-500"><Loader2 className="animate-spin"/>Loading FAQs...</div>
      : !visible.length ? <p className="p-12 text-center text-sm text-slate-500">No FAQs found.</p>
      : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Question</th><th className="px-4 py-3">Answer</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y">{visible.map(f=><tr key={f.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 text-slate-500">{f.id}</td>
            <td className="max-w-[350px] px-4 py-3 font-medium">{f.question}</td>
            <td className="max-w-[480px] px-4 py-3 text-slate-600"><p className="line-clamp-2 whitespace-pre-line">{f.answer}</p></td>
            <td className="px-4 py-3"><div className="flex justify-end gap-2">
              {canEdit && <Link href={`/faqs/edit/${f.id}`} title="Edit" className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-700"><Pencil size={16}/></Link>}
              {canDelete && <button type="button" title="Delete" disabled={deleting!==null} onClick={()=>void remove(f)} className="rounded-lg border border-rose-100 bg-rose-50 p-2 text-rose-700 disabled:opacity-50">{deleting===f.id?<Loader2 size={16} className="animate-spin"/>:<Trash2 size={16}/>}</button>}
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      {canView && !loading && filtered.length > PAGE_SIZE && <div className="flex items-center justify-between border-t p-3 text-xs text-slate-500"><span>Showing {offset+1}–{Math.min(offset+PAGE_SIZE,filtered.length)} of {filtered.length}</span><div className="flex items-center gap-2"><button disabled={currentPage===1} onClick={()=>setPage(v=>Math.max(1,v-1))} className="rounded border p-1.5 disabled:opacity-40"><ChevronLeft size={16}/></button>{currentPage}/{pages}<button disabled={currentPage>=pages} onClick={()=>setPage(v=>Math.min(pages,v+1))} className="rounded border p-1.5 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>}
    </section>
  </div>;
}
export default function FaqListPage() { return <AdminShell><FaqList/></AdminShell>; }
