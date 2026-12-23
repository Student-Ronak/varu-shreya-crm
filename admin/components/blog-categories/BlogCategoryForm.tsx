"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type BlogCategory = { id: number; name: string; slug: string };
const slugify = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 180);
const inputClass = "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500";

function Editor({ id }: { id?: string }) {
  const editing = Boolean(id);
  const router = useRouter();
  const { can } = useAuth();
  const allowed = can("blog_categories", editing ? "can_edit" : "can_add");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [manualSlug, setManualSlug] = useState(false);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing || !allowed) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    void api<{ success: boolean; category: BlogCategory; message?: string }>(`/api/blog-categories/${id}`)
      .then((result) => {
        if (!result.success || !result.category) throw new Error(result.message || "Unable to load category");
        if (!active) return;
        setName(result.category.name);
        setSlug(result.category.slug);
        setManualSlug(true);
      })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Unable to load category"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, editing, allowed]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || saving) return;
    if (!name.trim() || !slug.trim()) { setError("Name and slug are required"); return; }
    setSaving(true); setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(editing ? `/api/blog-categories/${id}` : "/api/blog-categories", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({ name: name.trim(), slug: slug.trim() }),
      });
      if (!result.success) throw new Error(result.message || "Unable to save category");
      router.replace("/blog-categories");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category");
    } finally { setSaving(false); }
  }

  return (
    <div className="w-full min-w-0 space-y-4 pb-8">
      <div className="flex items-center gap-3">
        <Link href="/blog-categories" aria-label="Back" className="rounded-lg border bg-white p-2"><ArrowLeft size={18}/></Link>
        <div><h1 className="text-2xl font-bold text-slate-900">{editing ? "Edit Blog Category" : "Add Blog Category"}</h1><p className="text-sm text-slate-500">Manage the categories used by your blog posts.</p></div>
      </div>
      {!allowed ? <div className="rounded-lg border bg-white p-5 text-rose-600">Access denied: blog category {editing ? "edit" : "add"} permission required.</div> : loading ?
        <div className="rounded-lg border bg-white p-8 text-slate-500"><Loader2 className="mr-2 inline animate-spin" size={18}/>Loading category...</div> :
        <form onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-sm font-semibold text-slate-700">Category Name *
              <input className={inputClass} value={name} required maxLength={150} onChange={(e) => {
                const next = e.target.value; setName(next); if (!manualSlug) setSlug(slugify(next));
              }} placeholder="Travel Tips"/>
            </label>
            <label className="space-y-1.5 text-sm font-semibold text-slate-700">URL Slug *
              <input className={inputClass} value={slug} required maxLength={180} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" onChange={(e) => { setSlug(slugify(e.target.value)); setManualSlug(true); }} placeholder="travel-tips"/>
              <span className="block text-xs font-normal text-slate-500">Must be unique. You can edit the automatically generated slug.</span>
            </label>
          </div>
          <div className="flex justify-end gap-3 border-t pt-4">
            <Link href="/blog-categories" className="rounded-lg border px-4 py-2 text-sm">Cancel</Link>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {saving ? <Loader2 size={16} className="animate-spin"/> : <Save size={16}/>} {saving ? "Saving..." : editing ? "Update Category" : "Save Category"}
            </button>
          </div>
        </form>}
    </div>
  );
}

export default function BlogCategoryForm({ id }: { id?: string }) {
  return <AdminShell><Editor id={id}/></AdminShell>;
}
