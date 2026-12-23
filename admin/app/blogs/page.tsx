"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ImageIcon, Loader2, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { blogImageUrl } from "@/components/blogs/BlogForm";

type Blog = { id: number; category_id: number; category_name: string | null; heading: string; url: string; short_des: string | null; image: string | null; created_at: string };
type Category = { id: number; name: string; slug: string };
const PAGE_SIZE = 10;
function BlogList() {
  const { can } = useAuth();
  const canView = can("blogs", "can_view");
  const canAdd = can("blogs", "can_add");
  const canEdit = can("blogs", "can_edit");
  const canDelete = can("blogs", "can_delete");
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async (signal?: AbortSignal) => {
    if (!canView) { setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const [result, cats] = await Promise.all([
        api<{ success: boolean; blogs: Blog[]; message?: string }>("/api/blogs", { signal }),
        api<{ success: boolean; categories: Category[]; message?: string }>("/api/blogs/categories", { signal }),
      ]);
      if (signal?.aborted) return;
      if (!result.success || !Array.isArray(result.blogs)) throw new Error(result.message || "Unable to load blogs");
      if (!cats.success) throw new Error(cats.message || "Unable to load categories");
      setBlogs(result.blogs);
      setCategories(cats.categories || []);
    } catch (e) { if (!signal?.aborted) setError(e instanceof Error ? e.message : "Unable to load blogs"); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [canView]);
  useEffect(() => { const controller = new AbortController(); void reload(controller.signal); return () => controller.abort(); }, [reload, revision]);
  const filtered = useMemo(() => blogs.filter(b =>
    (!category || String(b.category_id) === category) &&
    (!query.trim() || [b.heading, b.url, b.category_name, b.short_des].some(v => String(v || "").toLowerCase().includes(query.trim().toLowerCase())))
  ), [blogs, query, category]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  async function remove(b: Blog) {
    if (!canDelete || deleting !== null || !window.confirm(`Delete blog "${b.heading}" permanently? This also deletes its uploaded image.`)) return;
    setDeleting(b.id); setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(`/api/blogs/${b.id}`, { method: "DELETE" });
      if (!result.success) throw new Error(result.message || "Unable to delete blog");
      setBlogs(prev => prev.filter(item => item.id !== b.id));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete blog"); }
    finally { setDeleting(null); }
  }
  return <div className="w-full min-w-0 space-y-4 pb-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Blogs</h1><p className="mt-1 text-sm text-slate-500">Manage blog articles, images, categories and SEO content.</p></div>{canAdd && <Link href="/blogs/add" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16}/>Add Blog</Link>}</div>
    <div className="rounded-xl border bg-white px-4 py-3 text-sm"><span className="text-slate-500">Total Blogs</span><span className="ml-3 text-xl font-bold">{blogs.length}</span></div>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4"><h2 className="font-semibold">Blog List ({filtered.length})</h2><div className="flex flex-wrap gap-2"><select aria-label="Filter blog category" className="rounded-lg border px-3 py-2 text-sm" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}><option value="">All Categories</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-400" size={17}/><input aria-label="Search blogs" className="w-60 rounded-lg border py-2 pl-9 pr-3 text-sm" placeholder="Search heading or URL" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}/></div><button aria-label="Refresh blogs" title="Refresh" type="button" onClick={() => setRevision(v => v + 1)} disabled={loading} className="rounded-lg border p-2"><RefreshCw size={17} className={loading ? "animate-spin" : ""}/></button></div></div>
      {error && <div className="m-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {!canView ? <p className="p-10 text-center text-sm text-rose-600">Access denied: missing blogs view permission.</p> : loading ? <div className="flex items-center justify-center gap-2 p-12 text-slate-500"><Loader2 className="animate-spin"/>Loading blogs...</div> : visible.length === 0 ? <p className="p-12 text-center text-sm text-slate-500">No blogs found.</p> :
      <div className="overflow-x-auto"><table className="w-full min-w-[750px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Blog</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">URL Slug</th><th className="px-3 py-3">Created</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{visible.map(b => { const src = blogImageUrl(b.image); return <tr key={b.id} className="hover:bg-slate-50"><td className="px-4 py-3"><div className="flex items-center gap-3"><div className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">{src ? <Image src={src} alt={b.heading} fill unoptimized className="object-cover"/> : <ImageIcon size={20} className="text-slate-400"/>}</div><div><p className="max-w-[260px] truncate font-semibold" title={b.heading}>{b.heading}</p><p className="max-w-[260px] truncate text-xs text-slate-500">{b.short_des || `ID #${b.id}`}</p></div></div></td><td className="px-3 py-3">{b.category_name || "—"}</td><td className="px-3 py-3 text-slate-600">{b.url}</td><td className="px-3 py-3 text-slate-600">{b.created_at ? new Date(b.created_at).toLocaleDateString("en-IN") : "—"}</td><td className="px-4 py-3"><div className="flex justify-end gap-2">{canEdit && <Link href={`/blogs/edit/${b.id}`} title="Edit Blog" aria-label={`Edit ${b.heading}`} className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-700"><Pencil size={16}/></Link>}{canDelete && <button type="button" disabled={deleting !== null} onClick={() => void remove(b)} title="Delete Blog" aria-label={`Delete ${b.heading}`} className="rounded-lg border border-rose-100 bg-rose-50 p-2 text-rose-700 disabled:opacity-50">{deleting === b.id ? <Loader2 size={16} className="animate-spin"/> : <Trash2 size={16}/>}</button>}</div></td></tr>; })}</tbody></table></div>}
      {canView && !loading && filtered.length > PAGE_SIZE && <div className="flex items-center justify-between border-t px-4 py-3 text-xs text-slate-500"><span>Showing {(current - 1) * PAGE_SIZE + 1}–{Math.min(current * PAGE_SIZE, filtered.length)} of {filtered.length}</span><div className="flex items-center gap-2"><button type="button" disabled={current === 1} onClick={() => setPage(v => Math.max(1, v - 1))} aria-label="Previous page" className="rounded border p-1.5 disabled:opacity-40"><ChevronLeft size={16}/></button>{current} / {pages}<button type="button" disabled={current >= pages} onClick={() => setPage(v => Math.min(pages, v + 1))} aria-label="Next page" className="rounded border p-1.5 disabled:opacity-40"><ChevronRight size={16}/></button></div></div>}
    </section>
  </div>;
}
export default function BlogListPage() { return <AdminShell><BlogList/></AdminShell>; }
