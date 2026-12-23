"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, Save, X } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
export function blogImageUrl(value?: string | null) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const filename = value.replace(/\\/g, "/").replace(/^\/+/, "").replace(/^uploads\//i, "").split("/").pop();
  return filename ? `${API_BASE}/uploads/blogs/${encodeURIComponent(filename)}` : null;
}
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 300);
const blank = { category_id: "", heading: "", url: "", short_des: "", meta_title: "", meta_keywords: "", meta_description: "", description: "" };
type Fields = typeof blank;
type Blog = { id: number; image: string | null } & Partial<Fields>;
type Category = { id: number; name: string; slug: string };
const control = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const label = "block space-y-1.5 text-sm font-semibold text-slate-700";
const panel = "space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";

function Editor({ id }: { id?: string }) {
  const editing = Boolean(id);
  const router = useRouter();
  const { can } = useAuth();
  const allowed = can("blogs", editing ? "can_edit" : "can_add");
  const [fields, setFields] = useState<Fields>(blank);
  const [categories, setCategories] = useState<Category[]>([]);
  const [slugManual, setSlugManual] = useState(false);
  const [image, setImage] = useState<File | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const change = (key: keyof Fields, value: string) => setFields(prev => ({ ...prev, [key]: value }));

  useEffect(() => {
    if (!image) { setPreview(null); return; }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  useEffect(() => {
    if (!allowed) { setLoading(false); return; }
    let live = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const result = await api<{ success: boolean; categories: Category[]; message?: string }>("/api/blogs/categories");
        if (!result.success) throw new Error(result.message || "Unable to load blog categories");
        if (live) setCategories(result.categories || []);
        if (editing) {
          const response = await api<{ success: boolean; blog: Blog; message?: string }>(`/api/blogs/${id}`);
          if (!response.success || !response.blog) throw new Error(response.message || "Unable to load blog");
          if (live) {
            const b = response.blog;
            setFields({
              category_id: String(b.category_id ?? ""), heading: b.heading || "", url: b.url || "",
              short_des: b.short_des || "", meta_title: b.meta_title || "", meta_keywords: b.meta_keywords || "",
              meta_description: b.meta_description || "", description: b.description || "",
            });
            setExistingImage(b.image || null);
            setSlugManual(true);
          }
        }
      } catch (e) {
        if (live) setError(e instanceof Error ? e.message : "Unable to load blog form");
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, [id, editing, allowed]);

  function onImage(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Only JPG, PNG or WEBP images up to 5 MB are allowed");
      return;
    }
    setImage(file);
    setRemoveImage(false);
    setError("");
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving || !allowed) return;
    if (!fields.category_id || !fields.heading.trim() || !fields.url.trim()) {
      setError("Category, heading and URL slug are required");
      return;
    }
    setSaving(true); setError("");
    try {
      const body = new FormData();
      Object.entries(fields).forEach(([key, value]) => body.append(key, value));
      if (image) body.append("image", image);
      if (removeImage) body.append("remove_image", "1");
      const result = await api<{ success: boolean; message?: string }>(editing ? `/api/blogs/${id}` : "/api/blogs", { method: editing ? "PUT" : "POST", body });
      if (!result.success) throw new Error(result.message || "Unable to save blog");
      router.replace("/blogs");
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save blog"); }
    finally { setSaving(false); }
  }
  const shown = preview || (!removeImage ? blogImageUrl(existingImage) : null);
  return (
    <div className="w-full min-w-0 space-y-4 pb-10">
      <div className="flex items-center gap-3"><Link href="/blogs" className="rounded-lg border bg-white p-2" aria-label="Back to blogs"><ArrowLeft size={18}/></Link><div><h1 className="text-2xl font-bold text-slate-900">{editing ? "Edit Blog" : "Add Blog"}</h1><p className="text-sm text-slate-500">Blog content, category, SEO and featured image</p></div></div>
      {!allowed ? <div className="rounded-lg bg-rose-50 p-4 text-rose-700">Access denied: missing blogs {editing ? "edit" : "add"} permission.</div> : loading ? <div className="rounded-xl border bg-white p-10 text-slate-500"><Loader2 className="mr-2 inline animate-spin"/>Loading blog...</div> :
      <form onSubmit={save} className="space-y-4">
        {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        <section className={panel}>
          <h2 className="text-lg font-bold">Blog Information</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <label className={label}>Blog Category *<select required value={fields.category_id} onChange={e => change("category_id", e.target.value)} className={control}><option value="">Select Category</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className={label}>Heading *<input required maxLength={255} className={control} value={fields.heading} onChange={e => { const heading = e.target.value; setFields(prev => ({ ...prev, heading, url: slugManual ? prev.url : slugify(heading) })); }}/></label>
            <label className={label}>URL Slug *<input required maxLength={300} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className={control} value={fields.url} onChange={e => { change("url", slugify(e.target.value)); setSlugManual(true); }} placeholder="char-dham-travel-guide"/></label>
          </div>
          <label className={label}>Short Description <span className="text-xs font-normal text-slate-400">({fields.short_des.length}/500)</span><textarea rows={3} maxLength={500} value={fields.short_des} onChange={e => change("short_des", e.target.value)} className={control}/></label>
          <label className={label}>Full Description (HTML or plain text)<textarea rows={12} value={fields.description} onChange={e => change("description", e.target.value)} className={`${control} min-h-56 font-normal`} placeholder="Write blog content here..."/></label>
        </section>
        <section className={panel}>
          <h2 className="text-lg font-bold">Blog Image</h2><p className="text-xs text-slate-500">One image · JPG/PNG/WEBP · Maximum 5 MB · database stores filename only</p>
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex h-36 w-56 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed bg-slate-50">{shown ? <Image src={shown} alt="Blog image" fill unoptimized className="object-cover"/> : <ImagePlus size={30} className="text-slate-400"/>}</div>
            <div className="space-y-3"><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium"><ImagePlus size={16}/>{shown ? "Change Image" : "Upload Image"}<input type="file" className="hidden" accept="image/jpeg,image/png,image/webp" onChange={e => { onImage(e.target.files?.[0]); e.target.value=""; }}/></label>
              {shown && <button type="button" className="flex items-center gap-1 text-sm text-rose-600" onClick={() => { setImage(null); setRemoveImage(true); }}><X size={15}/>Remove Image</button>}
            </div>
          </div>
        </section>
        <section className={panel}>
          <h2 className="text-lg font-bold">SEO Details</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <label className={label}>Meta Title<input maxLength={255} className={control} value={fields.meta_title} onChange={e => change("meta_title", e.target.value)} /></label>
            <label className={label}>Meta Keywords<input className={control} value={fields.meta_keywords} onChange={e => change("meta_keywords", e.target.value)} placeholder="travel, pilgrimage, char dham" /></label>
          </div>
          <label className={label}>Meta Description <span className="text-xs font-normal text-slate-400">({fields.meta_description.length}/500)</span><textarea maxLength={500} rows={3} className={control} value={fields.meta_description} onChange={e => change("meta_description", e.target.value)} /></label>
        </section>
        <div className="flex justify-end gap-3 rounded-xl border bg-white p-4"><Link href="/blogs" className="rounded-lg border px-5 py-2 text-sm">Cancel</Link><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"><Save size={16}/>{saving ? "Saving..." : editing ? "Update Blog" : "Save Blog"}</button></div>
      </form>}
    </div>
  );
}
export default function BlogForm({ id }: { id?: string }) { return <AdminShell><Editor id={id}/></AdminShell>; }
