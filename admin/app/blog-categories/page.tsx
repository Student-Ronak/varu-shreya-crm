"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, Pencil, Plus, RefreshCw, Search, Tags, Trash2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type BlogCategory = { id: number; name: string; slug: string; blog_count: number };
const PAGE_SIZE = 10;

function ListContent() {
  const { can } = useAuth();
  const canView = can("blog_categories", "can_view");
  const canAdd = can("blog_categories", "can_add");
  const canEdit = can("blog_categories", "can_edit");
  const canDelete = can("blog_categories", "can_delete");
  const [items, setItems] = useState<BlogCategory[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!canView) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const result = await api<{ success: boolean; categories: BlogCategory[]; message?: string }>("/api/blog-categories", { signal });
      if (signal?.aborted) return;
      if (!result.success || !Array.isArray(result.categories)) throw new Error(result.message || "Unable to load blog categories");
      setItems(result.categories);
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Unable to load blog categories");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [canView]);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);

  const filtered = useMemo(() => items.filter((item) => `${item.name} ${item.slug} ${item.id}`.toLowerCase().includes(search.trim().toLowerCase())), [items, search]);
  const maxPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, maxPages);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(offset, offset + PAGE_SIZE);

  async function remove(item: BlogCategory) {
    if (!canDelete || deleting !== null) return;
    if (Number(item.blog_count) > 0) { setError(`Cannot delete "${item.name}": ${item.blog_count} blog(s) use this category. Reassign them first.`); return; }
    if (!window.confirm(`Delete blog category "${item.name}" permanently?`)) return;
    setDeleting(item.id); setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(`/api/blog-categories/${item.id}`, { method: "DELETE" });
      if (!result.success) throw new Error(result.message || "Unable to delete category");
      setItems((old) => old.filter((c) => c.id !== item.id));
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete category"); }
    finally { setDeleting(null); }
  }

  return <div className="w-full min-w-0 space-y-4 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">Blog Categories</h1><p className="mt-1 text-sm text-slate-500">Manage categories for your blog posts.</p></div>
      {canAdd && <Link href="/blog-categories/add" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16}/> Add Category</Link>}
    </div>
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Total Categories</p><p className="text-2xl font-bold">{items.length}</p></div>
      <div className="rounded-xl border bg-white p-4"><p className="text-xs text-slate-500">Blogs Assigned</p><p className="text-2xl font-bold">{items.reduce((n, c) => n + Number(c.blog_count || 0), 0)}</p></div>
    </div>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <div className="flex items-center gap-2 text-sm font-bold"><Tags size={17} className="text-blue-600"/> Category List ({filtered.length})</div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative min-w-0 flex-1 sm:w-72"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or slug" className="h-10 w-full rounded-lg border pl-9 pr-3 text-sm" /></div>
          <button type="button" aria-label="Refresh categories" title="Refresh" disabled={loading} onClick={() => setRevision((x) => x + 1)} className="rounded-lg border p-2.5"><RefreshCw size={17} className={loading ? "animate-spin" : ""}/></button>
        </div>
      </div>
      {error && <div role="alert" className="m-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={16}/>{error}</div>}
      {!canView ? <p className="p-10 text-center text-sm text-rose-600">Access denied: blog category view permission required.</p> : loading ?
        <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><Loader2 className="animate-spin" size={18}/>Loading categories...</div> : visible.length === 0 ?
        <p className="p-10 text-center text-sm text-slate-500">No blog categories found.</p> :
        <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">#</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Slug</th><th className="px-3 py-3 text-center">Blogs</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y">{visible.map((item, index) => <tr key={item.id} className="hover:bg-slate-50">
            <td className="px-4 py-3 text-slate-500">{offset + index + 1}</td><td className="px-3 py-3 font-semibold">{item.name}</td><td className="px-3 py-3 text-slate-600">{item.slug}</td><td className="px-3 py-3 text-center">{item.blog_count || 0}</td>
            <td className="px-4 py-3"><div className="flex justify-end gap-2">
              {canEdit && <Link href={`/blog-categories/edit/${item.id}`} title="Edit category" aria-label={`Edit ${item.name}`} className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-700"><Pencil size={16}/></Link>}
              {canDelete && <button type="button" onClick={() => void remove(item)} disabled={deleting !== null} title={Number(item.blog_count) ? "Reassign linked blogs before deletion" : "Delete category"} aria-label={`Delete ${item.name}`} className="rounded-lg border border-rose-100 bg-rose-50 p-2 text-rose-700 disabled:opacity-50">{deleting === item.id ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16}/>}</button>}
            </div></td>
          </tr>)}</tbody>
        </table></div>}
      {canView && !loading && filtered.length > PAGE_SIZE && <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-slate-500"><span>Showing {offset + 1}–{Math.min(offset + PAGE_SIZE, filtered.length)} of {filtered.length}</span><div className="flex items-center gap-2"><button disabled={currentPage === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page" className="rounded-md border p-1.5 disabled:opacity-40"><ChevronLeft size={16}/></button>{currentPage} / {maxPages}<button disabled={currentPage >= maxPages} onClick={() => setPage((p) => Math.min(maxPages, p + 1))} aria-label="Next page" className="rounded-md border p-1.5 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>}
    </section>
  </div>;
}
export default function BlogCategoryListPage() { return <AdminShell><ListContent/></AdminShell>; }
