"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImagePlus, Loader2, Save, X } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const BASE = "/categories";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export type Category = {
  id: number;
  category_name: string;
  slug: string;
  image: string | null;
  sort_order: number;
  is_active: number | boolean;
};

export const categoryImageUrl = (image: string | null) => {
  if (!image) return null;

  if (/^https?:\/\//i.test(image)) return image;

  const normalized = image
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//i, "");

  const filename = normalized.split("/").pop();

  if (!filename) return null;

  return `${API_BASE}/uploads/tour-categories/${encodeURIComponent(filename)}`;
};

export const makeSlug = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 170);

export default function CategoryForm({ id }: { id?: string }) {
  const editing = Boolean(id);
  const { can } = useAuth();
  const allowed = can("categories", editing ? "can_edit" : "can_add");
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugManual, setSlugManual] = useState(false);
  const [sortOrder, setSortOrder] = useState("0");
  const [active, setActive] = useState("1");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  useEffect(() => {
    if (!editing || !allowed) {
      setLoading(false);
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const response = await api<{
          success: boolean;
          category: Category;
          message?: string;
        }>(`/api/tour-categories/${id}`);
        if (!response.success || !response.category)
          throw new Error(response.message || "Category not found");
        if (!mounted) return;
        const c = response.category;
        setName(c.category_name);
        setSlug(c.slug);
        setSlugManual(true);
        setSortOrder(String(c.sort_order ?? 0));
        setActive(String(Number(c.is_active)));
        setExistingImage(c.image);
      } catch (err) {
        if (mounted)
          setError(
            err instanceof Error ? err.message : "Unable to load category",
          );
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id, editing, allowed]);

  const handleName = (value: string) => {
    setName(value);
    if (!slugManual) setSlug(makeSlug(value));
  };

  const onFile = (file?: File) => {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 3 * 1024 * 1024
    ) {
      setError("Please choose JPG, PNG or WEBP image up to 3 MB.");
      return;
    }
    setImageFile(file);
    setRemoveImage(false);
    setError("");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || saving) return;
    if (!name.trim() || !slug.trim()) {
      setError("Category name and URL slug are required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = new FormData();
      body.append("category_name", name.trim());
      body.append("slug", slug.trim());
      body.append("sort_order", sortOrder);
      body.append("is_active", active);
      if (imageFile) body.append("image", imageFile);
      if (removeImage) body.append("remove_image", "1");
      const response = await api<{ success: boolean; message?: string }>(
        editing ? `/api/tour-categories/${id}` : "/api/tour-categories",
        { method: editing ? "PUT" : "POST", body },
      );
      if (!response.success)
        throw new Error(response.message || "Unable to save category");
      router.replace(BASE);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save category");
    } finally {
      setSaving(false);
    }
  }

  const shown =
    preview || (!removeImage ? categoryImageUrl(existingImage) : null);
  const inputClass =
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  return (
    <div className="w-full min-w-0 space-y-4 pb-6">
      <div className="flex items-center gap-3">
        <Link
          href={BASE}
          aria-label="Back to categories"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
        >
          <ArrowLeft size={17} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {editing ? "Edit Tour Category" : "Add Tour Category"}
          </h1>
          <p className="text-xs text-slate-500">
            Package categories such as Holiday, Tirth Yatra and Honeymoon
          </p>
        </div>
      </div>
      {!allowed ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          You do not have permission to {editing ? "edit" : "add"} categories.
        </div>
      ) : loading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
          <Loader2 className="inline animate-spin" /> Loading category...
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-sm font-bold text-slate-900">
              Category Information
            </h2>
            <p className="text-xs text-slate-500">
              Fields marked * are required.
            </p>
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
              >
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2">
              <label className="min-w-0 space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">
                  Category Name *
                </span>
                <input
                  required
                  maxLength={150}
                  value={name}
                  onChange={(e) => handleName(e.target.value)}
                  placeholder="e.g. Holiday Packages"
                  className={inputClass}
                />
              </label>
              <label className="min-w-0 space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">
                  Slug (Auto Generated) *
                </span>
                <input
                  required
                  maxLength={170}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  value={slug}
                  onChange={(e) => {
                    setSlug(makeSlug(e.target.value));
                    setSlugManual(true);
                  }}
                  placeholder="holiday-packages"
                  className={inputClass}
                />
                <span className="block text-xs text-slate-400">
                  Editable URL slug; must be unique. For Hindi names, enter an
                  English slug.
                </span>
              </label>
              <label className="min-w-0 space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">
                  Sort Order
                </span>
                <input
                  type="number"
                  min="0"
                  max="1000000"
                  step="1"
                  required
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="min-w-0 space-y-1.5">
                <span className="block text-sm font-semibold text-slate-700">
                  Status
                </span>
                <select
                  value={active}
                  onChange={(e) => setActive(e.target.value)}
                  className={inputClass}
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </label>
            </div>
            <div className="border-t border-slate-100 pt-5">
              <span className="mb-3 block text-sm font-semibold text-slate-700">
                Category Image (Optional)
              </span>
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative flex h-28 w-36 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-slate-300 bg-slate-50">
                  {shown ? (
                    <Image
                      src={shown}
                      alt="Category image"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlus size={28} className="text-slate-400" />
                  )}
                </div>
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50">
                    <ImagePlus size={16} />{" "}
                    {shown ? "Change Image" : "Upload Image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => onFile(e.target.files?.[0])}
                    />
                  </label>
                  <p className="text-xs text-slate-500">
                    JPG, PNG or WEBP • Max 3 MB
                  </p>
                  {shown && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null);
                        setRemoveImage(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600"
                    >
                      <X size={13} /> Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3 sm:px-6">
            <Link
              href={BASE}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {saving
                ? "Saving..."
                : editing
                  ? "Update Category"
                  : "Save Category"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
