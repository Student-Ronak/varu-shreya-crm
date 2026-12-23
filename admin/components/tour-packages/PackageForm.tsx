"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Trash2,
  Star,
  X,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const BASE = "/tour-packages";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const mediaUrl = (value?: string | null) => {
  if (!value) return null;

  if (/^https?:\/\//i.test(value)) return value;

  const normalized = value
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//i, "");

  const filename = normalized.split("/").pop();

  if (!filename) return null;

  return `${API_BASE}/uploads/tour-packages/${encodeURIComponent(filename)}`;
};
const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 220);
type Itinerary = { day_number: number; title: string; description: string };
type Media = {
  id: number;
  file: string;
  is_cover: number | boolean;
  sort_order: number;
};
type Package = {
  id: number;
  title: string;
  slug: string;
  package_code: string | null;
  category_id: number | null;
  destination_id: number | null;
  state_id: number | null;
  city_id: number | null;
  itinerary_pdf: string | null;
  short_description: string | null;
  description: string | null;
  duration_days: number;
  duration_nights: number;
  regular_price: number;
  offer_price: number | null;
  inclusions: string | null;
  exclusions: string | null;
  status: "draft" | "published" | "inactive";
  is_featured: number | boolean;
  itinerary: Itinerary[];
  media: Media[];
};
type Opts = {
  success: boolean;
  categories: { id: number; category_name: string }[];
  destinations: { id: number; name: string }[];
  states: { id: number; name: string }[];
};
const input =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const textArea =
  "min-h-24 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500";
const label = "block space-y-1.5 text-sm font-semibold text-slate-700";
const initial = {
  package_code: "",
  title: "",
  slug: "",
  category_id: "",
  destination_id: "",
  state_id: "",
  city_id: "",
  short_description: "",
  description: "",
  duration_days: "1",
  duration_nights: "0",
  regular_price: "0",
  offer_price: "",
  inclusions: "",
  exclusions: "",
  status: "draft",
  is_featured: false,
};

function Editor({ id }: { id?: string }) {
  const editing = Boolean(id),
    router = useRouter();
  const { can } = useAuth();
  const allowed = can("packages", editing ? "can_edit" : "can_add");
  const [values, setValues] = useState(initial);
  const [autoSlug, setAutoSlug] = useState(true);
  const [itinerary, setItinerary] = useState<Itinerary[]>([]);
  const [oldMedia, setOldMedia] = useState<Media[]>([]);
  const [removeIds, setRemoveIds] = useState<number[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [cover, setCover] = useState("");
  const [opts, setOpts] = useState<Opts>({
    success: true,
    categories: [],
    destinations: [],
    states: [],
  });
  const [cities, setCities] = useState<
    { id: number; name: string; state_id: number }[]
  >([]);
  const [pdf, setPdf] = useState<File | null>(null);
  const [existingPdf, setExistingPdf] = useState<string | null>(null);
  const [removePdf, setRemovePdf] = useState(false);
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);
  const update = (key: keyof typeof initial, value: string | boolean) =>
    setValues((p) => ({ ...p, [key]: value }));
  useEffect(() => {
    const urls = newImages.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [newImages]);
  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError("");
        const options = await api<Opts>("/api/tour-packages/lookups");
        if (!options.success) throw new Error("Unable to load package options");
        if (active) setOpts(options);
        if (editing) {
          const result = await api<{
            success: boolean;
            package: Package;
            message?: string;
          }>(`/api/tour-packages/${id}`);
          if (!result.success || !result.package)
            throw new Error(result.message || "Unable to load package");
          const p = result.package;
          if (active) {
            setValues({
              package_code: p.package_code || "",
              title: p.title || "",
              slug: p.slug || "",
              category_id: String(p.category_id || ""),
              destination_id: String(p.destination_id || ""),
              state_id: String(p.state_id || ""),
              city_id: String(p.city_id || ""),
              short_description: p.short_description || "",
              description: p.description || "",
              duration_days: String(p.duration_days || 1),
              duration_nights: String(p.duration_nights ?? 0),
              regular_price: String(p.regular_price ?? 0),
              offer_price: p.offer_price == null ? "" : String(p.offer_price),
              inclusions: p.inclusions || "",
              exclusions: p.exclusions || "",
              status: p.status || "draft",
              is_featured: Number(p.is_featured) === 1,
            });
            setExistingPdf(p.itinerary_pdf || null);
            setAutoSlug(false);
            setItinerary(p.itinerary || []);
            setOldMedia(p.media || []);
            const selected =
              p.media?.find((m) => Number(m.is_cover) === 1) || p.media?.[0];
            setCover(selected ? `old:${selected.id}` : "");
          }
        }
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Unable to load form");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, editing, allowed]);
  useEffect(() => {
    if (!allowed || !values.state_id) {
      setCities([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        const result = await api<{
          success: boolean;
          cities: { id: number; name: string; state_id: number }[];
          message?: string;
        }>(`/api/tour-packages/lookups/cities?state_id=${values.state_id}`);
        if (active) {
          if (!result.success)
            throw new Error(result.message || "Unable to load cities");
          setCities(result.cities || []);
        }
      } catch (e) {
        if (active) {
          setCities([]);
          setError(e instanceof Error ? e.message : "Unable to load cities");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [allowed, values.state_id]);
  const kept = oldMedia.filter((m) => !removeIds.includes(Number(m.id)));
  const imageCount = kept.length + newImages.length;
  const onImages = (files: FileList | null) => {
    if (!files) return;
    const incoming = Array.from(files);
    if (
      incoming.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
          f.size > 5 * 1024 * 1024,
      )
    ) {
      setError("Only JPG/PNG/WEBP images up to 5 MB each");
      return;
    }
    if (imageCount + incoming.length > 5) {
      setError("Maximum 5 images total (existing + new)");
      return;
    }
    setNewImages((p) => [...p, ...incoming]);
    setError("");
  };
  const removeOld = (mediaId: number) => {
    setRemoveIds((p) => [...p, mediaId]);
    if (cover === `old:${mediaId}`) setCover("");
  };
  const removeNew = (index: number) => {
    setNewImages((p) => p.filter((_, i) => i !== index));
    if (cover.startsWith("new:")) {
      const current = Number(cover.slice(4));
      setCover(
        current === index ? "" : current > index ? `new:${current - 1}` : cover,
      );
    }
  };
  const addDay = () => {
    const last = itinerary.reduce(
      (max, d) => Math.max(max, Number(d.day_number)),
      0,
    );
    if (last >= Number(values.duration_days)) {
      setError("Increase duration days to add more itinerary days");
      return;
    }
    setItinerary((p) => [
      ...p,
      { day_number: last + 1, title: "", description: "" },
    ]);
  };
  const setDay = (i: number, key: keyof Itinerary, value: string) =>
    setItinerary((p) =>
      p.map((d, j) =>
        i === j
          ? { ...d, [key]: key === "day_number" ? Number(value) : value }
          : d,
      ),
    );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!allowed || saving) return;
    if (!values.title.trim() || !values.slug.trim()) {
      setError("Title and slug required");
      return;
    }
    if (itinerary.some((d) => !d.title.trim())) {
      setError("Each itinerary day needs a title");
      return;
    }
    if (imageCount > 5) {
      setError("Maximum 5 images");
      return;
    }
    if (values.city_id && !values.state_id) {
      setError("Select state before city");
      return;
    }
    if (
      pdf &&
      (pdf.type !== "application/pdf" || pdf.size > 10 * 1024 * 1024)
    ) {
      setError("PDF must be 10 MB or smaller");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = new FormData();
      for (const [key, value] of Object.entries(values))
        body.append(
          key,
          typeof value === "boolean" ? (value ? "1" : "0") : value,
        );
      body.append("itinerary", JSON.stringify(itinerary));
      body.append("remove_media_ids", JSON.stringify(removeIds));
      if (cover.startsWith("old:"))
        body.append("cover_media_id", cover.slice(4));
      if (cover.startsWith("new:"))
        body.append("cover_new_index", cover.slice(4));
      newImages.forEach((file) => body.append("images", file));
      if (pdf) body.append("itinerary_pdf", pdf);
      if (removePdf) body.append("remove_itinerary_pdf", "1");
      const result = await api<{ success: boolean; message?: string }>(
        editing ? `/api/tour-packages/${id}` : "/api/tour-packages",
        { method: editing ? "PUT" : "POST", body },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to save package");
      router.replace(BASE);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save package");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="w-full min-w-0 space-y-4 pb-8">
      <div className="flex items-center gap-3">
        <Link
          href={BASE}
          className="rounded-lg border bg-white p-2"
          aria-label="Back to packages"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {editing ? "Edit Package" : "Add Tour Package"}
          </h1>
          <p className="text-xs text-slate-500">
            Category, destination, pricing, itinerary and up to 5 gallery images
          </p>
        </div>
      </div>
      {!allowed ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          Access denied
        </p>
      ) : loading ? (
        <div className="rounded-xl border bg-white p-10 text-center text-sm">
          <Loader2 className="mr-2 inline animate-spin" />
          Loading package...
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-4 text-base font-bold">Package Information</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className={label}>
                Package Title *
                <input
                  required
                  maxLength={200}
                  className={input}
                  value={values.title}
                  onChange={(e) => {
                    update("title", e.target.value);
                    if (autoSlug) update("slug", slugify(e.target.value));
                  }}
                  placeholder="Char Dham Yatra"
                />
              </label>
              <label className={label}>
                URL Slug *
                <input
                  required
                  maxLength={220}
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  className={input}
                  value={values.slug}
                  onChange={(e) => {
                    update("slug", slugify(e.target.value));
                    setAutoSlug(false);
                  }}
                  placeholder="char-dham-yatra-10-nights"
                />
              </label>
              <label className={label}>
                Package Code
                <input
                  maxLength={30}
                  className={input}
                  value={values.package_code}
                  onChange={(e) => update("package_code", e.target.value)}
                  placeholder="VS-001"
                />
              </label>
              <label className={label}>
                Category
                <select
                  className={input}
                  value={values.category_id}
                  onChange={(e) => update("category_id", e.target.value)}
                >
                  <option value="">Select Category</option>
                  {opts.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.category_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Destination
                <select
                  className={input}
                  value={values.destination_id}
                  onChange={(e) => update("destination_id", e.target.value)}
                >
                  <option value="">Select Destination</option>
                  {opts.destinations.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                State
                <select
                  className={input}
                  value={values.state_id}
                  onChange={(e) =>
                    setValues((p) => ({
                      ...p,
                      state_id: e.target.value,
                      city_id: "",
                    }))
                  }
                >
                  <option value="">Select State</option>
                  {opts.states.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                City (Optional)
                <select
                  className={input}
                  disabled={!values.state_id}
                  value={values.city_id}
                  onChange={(e) => update("city_id", e.target.value)}
                >
                  <option value="">Select City</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Status
                <select
                  className={input}
                  value={values.status}
                  onChange={(e) => update("status", e.target.value)}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="inactive">Inactive</option>
                </select>
              </label>
              <label className={label}>
                Duration (Days)
                <input
                  type="number"
                  min="1"
                  max="365"
                  required
                  className={input}
                  value={values.duration_days}
                  onChange={(e) => update("duration_days", e.target.value)}
                />
              </label>
              <label className={label}>
                Duration (Nights)
                <input
                  type="number"
                  min="0"
                  max="364"
                  required
                  className={input}
                  value={values.duration_nights}
                  onChange={(e) => update("duration_nights", e.target.value)}
                />
              </label>
              <label className={label}>
                Regular Price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className={input}
                  value={values.regular_price}
                  onChange={(e) => update("regular_price", e.target.value)}
                />
              </label>
              <label className={label}>
                Offer Price (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className={input}
                  value={values.offer_price}
                  onChange={(e) => update("offer_price", e.target.value)}
                  placeholder="Optional"
                />
              </label>
              <label className="flex items-center gap-2 pt-6 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={values.is_featured}
                  onChange={(e) => update("is_featured", e.target.checked)}
                />{" "}
                Featured Package
              </label>
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <h2 className="mb-4 text-base font-bold">Description & Services</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className={label}>
                Short Description
                <textarea
                  className={textArea}
                  value={values.short_description}
                  onChange={(e) => update("short_description", e.target.value)}
                />
              </label>
              <label className={label}>
                Full Overview
                <textarea
                  className={textArea}
                  value={values.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </label>
              <label className={label}>
                Inclusions
                <textarea
                  className={textArea}
                  value={values.inclusions}
                  onChange={(e) => update("inclusions", e.target.value)}
                  placeholder="One item per line"
                />
              </label>
              <label className={label}>
                Exclusions
                <textarea
                  className={textArea}
                  value={values.exclusions}
                  onChange={(e) => update("exclusions", e.target.value)}
                  placeholder="One item per line"
                />
              </label>
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold">Image Gallery</h2>
                <p className="text-xs text-slate-500">
                  Up to 5 photos total. Select one as cover image. No video or
                  FAQ.
                </p>
              </div>
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold ${imageCount >= 5 ? "pointer-events-none opacity-50" : ""}`}
              >
                <ImagePlus size={16} /> Add Photos ({imageCount}/5)
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={imageCount >= 5}
                  onChange={(e) => {
                    onImages(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {kept.map((m) => (
                <div
                  key={`old-${m.id}`}
                  className="overflow-hidden rounded-lg border"
                >
                  <div className="relative h-28 bg-slate-100">
                    {mediaUrl(m.file) && (
                      <Image
                        src={mediaUrl(m.file)!}
                        alt="Package photo"
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-2">
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="radio"
                        name="cover"
                        checked={cover === `old:${m.id}`}
                        onChange={() => setCover(`old:${m.id}`)}
                      />
                      <Star size={12} /> Cover
                    </label>
                    <button
                      type="button"
                      aria-label="Remove image"
                      className="text-rose-600"
                      onClick={() => removeOld(m.id)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
              {newImages.map((file, i) => (
                <div
                  key={`new-${i}-${file.name}`}
                  className="overflow-hidden rounded-lg border"
                >
                  <div className="relative h-28 bg-slate-100">
                    {previews[i] && (
                      <Image
                        src={previews[i]}
                        alt={file.name}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-2">
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="radio"
                        name="cover"
                        checked={cover === `new:${i}`}
                        onChange={() => setCover(`new:${i}`)}
                      />
                      <Star size={12} /> Cover
                    </label>
                    <button
                      type="button"
                      aria-label="Remove new image"
                      className="text-rose-600"
                      onClick={() => removeNew(i)}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <FileText size={19} className="text-blue-600" />
              <div>
                <h2 className="text-base font-bold">Itinerary PDF</h2>
                <p className="text-xs text-slate-500">
                  Optional PDF brochure, maximum 10 MB. Existing PDF can be
                  replaced or removed.
                </p>
              </div>
            </div>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="block w-full max-w-xl rounded-lg border border-slate-200 bg-white p-2 text-sm"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                if (
                  file &&
                  (file.type !== "application/pdf" ||
                    file.size > 10 * 1024 * 1024)
                ) {
                  setError("Choose a PDF up to 10 MB");
                  e.target.value = "";
                  return;
                }
                setPdf(file);
                setRemovePdf(false);
                setError("");
              }}
            />
            {pdf && (
              <p className="mt-2 text-sm text-emerald-700">
                Selected: {pdf.name}
              </p>
            )}
            {existingPdf && !removePdf && !pdf && (
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
                <a
                  className="font-semibold text-blue-600 underline"
                  href={mediaUrl(existingPdf) || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View current PDF
                </a>
                <button
                  type="button"
                  className="text-rose-600"
                  onClick={() => {
                    setRemovePdf(true);
                    setPdf(null);
                  }}
                >
                  Remove PDF
                </button>
              </div>
            )}
            {removePdf && (
              <button
                type="button"
                className="mt-2 text-sm text-blue-600"
                onClick={() => setRemovePdf(false)}
              >
                Undo remove PDF
              </button>
            )}
          </section>
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Day-wise Itinerary</h2>
                <p className="text-xs text-slate-500">
                  Add titles and descriptions for each tour day
                </p>
              </div>
              <button
                type="button"
                onClick={addDay}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold"
              >
                <Plus size={16} /> Add Day
              </button>
            </div>
            <div className="space-y-3">
              {itinerary.map((day, i) => (
                <div
                  key={i}
                  className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 md:grid-cols-[100px_1fr_2fr_40px]"
                >
                  <label className={label}>
                    Day
                    <input
                      className={input}
                      type="number"
                      min="1"
                      max={values.duration_days}
                      value={day.day_number}
                      onChange={(e) => setDay(i, "day_number", e.target.value)}
                    />
                  </label>
                  <label className={label}>
                    Title *
                    <input
                      required
                      maxLength={200}
                      className={input}
                      value={day.title}
                      onChange={(e) => setDay(i, "title", e.target.value)}
                    />
                  </label>
                  <label className={label}>
                    Description
                    <textarea
                      className={textArea}
                      value={day.description || ""}
                      onChange={(e) => setDay(i, "description", e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    title="Remove day"
                    aria-label="Remove itinerary day"
                    className="self-end rounded-lg border border-rose-200 p-2 text-rose-600"
                    onClick={() =>
                      setItinerary((p) => p.filter((_, index) => index !== i))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
              {itinerary.length === 0 && (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  No itinerary days yet. Click Add Day.
                </p>
              )}
            </div>
          </section>
          <div className="flex justify-end gap-2 rounded-xl border bg-white p-3">
            <Link
              href={BASE}
              className="rounded-lg border px-5 py-2 text-sm font-semibold"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}{" "}
              {saving
                ? "Saving..."
                : editing
                  ? "Update Package"
                  : "Save Package"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
export default function PackageForm({ id }: { id?: string }) {
  return (
    <AdminShell>
      <Editor id={id} />
    </AdminShell>
  );
}
