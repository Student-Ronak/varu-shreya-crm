"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { ArrowLeft, ImagePlus, Plus, Save, Trash2, X } from "lucide-react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
// Images are stored as filenames in the database; files live in uploads/hotels/.
// Normalize legacy "hotels/name.webp" rows while migrating old data.
const mediaUrl = (f: string) => {
  if (/^https?:\/\//i.test(f)) return f;
  const filename = f.replace(/\\/g, "/").split("/").pop() || "";
  return filename
    ? `${API_BASE}/uploads/hotels/${encodeURIComponent(filename)}`
    : "";
};
const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 230);
const input =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const label = "block space-y-1.5 text-sm font-medium text-slate-700";
const section =
  "space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";
const initial = {
  hotel_code: "",
  hotel_name: "",
  slug: "",
  hotel_category: "standard",
  star_rating: "",
  short_description: "",
  description: "",
  state_id: "",
  city_id: "",
  locality: "",
  address: "",
  map_link: "",
  check_in_time: "14:00",
  check_out_time: "11:00",
  contact_person: "",
  contact_mobile: "",
  contact_email: "",
  cancellation_policy: "",
  child_policy: "",
  extra_bed_policy: "",
  pet_policy: "not_allowed",
  id_proof_required: true,
  smoking_policy: "not_allowed",
  nearby_attractions: "",
  special_instructions: "",
  supplier_name: "",
  supplier_contact: "",
  commission_type: "",
  commission_value: "",
  payment_terms: "",
  internal_remarks: "",
  is_featured: false,
  is_active: true,
};
type FormDataState = typeof initial;
type Opt = { id: number; name: string };
type Amenity = { id: number; amenity_name: string };
type Img = { id: number; file: string; is_cover: number | boolean };
type Room = {
  room_type: string;
  room_name: string;
  total_rooms: string;
  max_adults: string;
  max_children: string;
  bed_type: string;
  base_price: string;
  offer_price: string;
  extra_adult_charge: string;
  extra_child_charge: string;
  meal_plan: string;
  description: string;
  is_active: boolean;
};
const newRoom = (): Room => ({
  room_type: "Deluxe",
  room_name: "",
  total_rooms: "1",
  max_adults: "2",
  max_children: "0",
  bed_type: "Double",
  base_price: "0",
  offer_price: "",
  extra_adult_charge: "0",
  extra_child_charge: "0",
  meal_plan: "EP",
  description: "",
  is_active: true,
});
type ExistingHotel = Partial<FormDataState> & {
  id: number;
  images: Img[];
  rooms: Array<Record<string, unknown>>;
  amenities: number[];
};
function Editor({ id }: { id?: string }) {
  const editing = Boolean(id),
    router = useRouter();
  const { can } = useAuth();
  const allowed = can("hotels", editing ? "can_edit" : "can_add");
  const [form, setForm] = useState<FormDataState>(initial),
    [states, setStates] = useState<Opt[]>([]),
    [cities, setCities] = useState<Opt[]>([]),
    [amenities, setAmenities] = useState<Amenity[]>([]),
    [selectedAmenities, setSelectedAmenities] = useState<number[]>([]),
    [rooms, setRooms] = useState<Room[]>([]);
  const [images, setImages] = useState<Img[]>([]),
    [removeIds, setRemoveIds] = useState<number[]>([]),
    [newImages, setNewImages] = useState<File[]>([]),
    [previews, setPreviews] = useState<string[]>([]),
    [cover, setCover] = useState("");
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  const update = (key: keyof FormDataState, value: string | boolean) =>
    setForm((old) => ({ ...old, [key]: value }));
  useEffect(() => {
    const urls = newImages.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach(URL.revokeObjectURL);
  }, [newImages]);
  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    let live = true;
    (async () => {
      try {
        const opts = await api<{
          success: boolean;
          states: Opt[];
          amenities: Amenity[];
          message?: string;
        }>("/api/hotels/lookups");
        if (!opts.success)
          throw Error(opts.message || "Unable to load lookups");
        if (live) {
          setStates(opts.states || []);
          setAmenities(opts.amenities || []);
        }
        if (editing) {
          const result = await api<{
            success: boolean;
            hotel: ExistingHotel;
            message?: string;
          }>(`/api/hotels/${id}`);
          if (!result.success || !result.hotel)
            throw Error(result.message || "Unable to load hotel");
          if (live) {
            const h = result.hotel;
            setForm(
              (prev) =>
                Object.fromEntries(
                  Object.keys(prev).map((k) => [
                    k,
                    (h as unknown as Record<string, unknown>)[k] == null
                      ? prev[k as keyof FormDataState]
                      : typeof prev[k as keyof FormDataState] === "boolean"
                        ? Boolean(
                            Number(
                              (h as unknown as Record<string, unknown>)[k],
                            ),
                          )
                        : String((h as unknown as Record<string, unknown>)[k]),
                  ]),
                ) as FormDataState,
            );
            setSelectedAmenities((h.amenities || []).map(Number));
            setImages(h.images || []);
            setCover(
              h.images?.find((x) => Number(x.is_cover) === 1)
                ? `old:${h.images.find((x) => Number(x.is_cover) === 1)?.id}`
                : h.images?.[0]
                  ? `old:${h.images[0].id}`
                  : "",
            );
            setRooms(
              (h.rooms || []).map(
                (r) =>
                  Object.fromEntries(
                    Object.keys(newRoom()).map((k) => [
                      k,
                      k === "is_active"
                        ? Boolean(Number(r[k]))
                        : r[k] === null || r[k] === undefined
                          ? ""
                          : String(r[k]),
                    ]),
                  ) as Room,
              ),
            );
          }
        }
      } catch (e) {
        if (live)
          setError(
            e instanceof Error ? e.message : "Unable to load hotel form",
          );
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [id, editing, allowed]);
  useEffect(() => {
    if (!form.state_id) {
      setCities([]);
      return;
    }
    let active = true;
    api<{ success: boolean; cities: Opt[] }>(
      `/api/hotels/cities?state_id=${encodeURIComponent(form.state_id)}`,
    )
      .then((r) => {
        if (active) setCities(r.cities || []);
      })
      .catch(() => {
        if (active) setCities([]);
      });
    return () => {
      active = false;
    };
  }, [form.state_id]);
  const kept = images.filter((i) => !removeIds.includes(i.id)),
    count = kept.length + newImages.length;
  const addImages = (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files);
    if (count + list.length > 5) {
      setError("Only 5 hotel photos allowed (including existing images)");
      return;
    }
    if (
      list.some(
        (f) =>
          f.size > 5 * 1024 * 1024 ||
          !["image/jpeg", "image/png", "image/webp"].includes(f.type),
      )
    ) {
      setError("JPG/PNG/WebP images only, up to 5 MB each");
      return;
    }
    setNewImages((prev) => [...prev, ...list]);
    setError("");
  };
  const updateRoom = (idx: number, key: keyof Room, value: string | boolean) =>
    setRooms((old) =>
      old.map((r, i) => (idx === i ? { ...r, [key]: value } : r)),
    );
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!allowed || saving) return;
    if (!form.city_id) {
      setError("Select a city");
      return;
    }
    if (count > 5) {
      setError("Only 5 images allowed");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries(form).forEach(([k, v]) =>
        body.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v)),
      );
      body.append(
        "rooms",
        JSON.stringify(
          rooms.map((r) => ({
            ...r,
            total_rooms: Number(r.total_rooms),
            max_adults: Number(r.max_adults),
            max_children: Number(r.max_children),
            base_price: Number(r.base_price),
            offer_price: r.offer_price === "" ? null : Number(r.offer_price),
            extra_adult_charge: Number(r.extra_adult_charge),
            extra_child_charge: Number(r.extra_child_charge),
          })),
        ),
      );
      body.append("amenities", JSON.stringify(selectedAmenities));
      body.append("remove_image_ids", JSON.stringify(removeIds));
      body.append("cover", cover);
      newImages.forEach((file) => body.append("images", file));
      const result = await api<{ success: boolean; message?: string }>(
        editing ? `/api/hotels/${id}` : "/api/hotels",
        { method: editing ? "PUT" : "POST", body },
      );
      if (!result.success)
        throw Error(result.message || "Unable to save hotel");
      router.push("/hotels");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };
  if (!allowed)
    return (
      <div className="rounded-xl bg-white p-6 text-rose-600">
        Access denied: missing hotels {editing ? "edit" : "add"} permission.
      </div>
    );
  return (
    <div className="w-full min-w-0 space-y-4 pb-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link
            href="/hotels"
            className="inline-flex items-center gap-1 text-sm text-blue-600"
          >
            <ArrowLeft size={16} /> Back to Hotels
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {editing ? "Edit Hotel" : "Add Hotel"}
          </h1>
        </div>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}
      {loading ? (
        <div className="rounded-xl bg-white p-8 text-slate-500">
          Loading hotel details...
        </div>
      ) : (
        <form onSubmit={save} className="space-y-4">
          <section className={section}>
            <h2 className="text-lg font-bold">Basic Details</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className={label}>
                Hotel Code *
                <input
                  required
                  className={input}
                  value={form.hotel_code}
                  maxLength={40}
                  onChange={(e) => update("hotel_code", e.target.value)}
                />
              </label>
              <label className={label}>
                Hotel Name *
                <input
                  required
                  className={input}
                  value={form.hotel_name}
                  onChange={(e) => {
                    update("hotel_name", e.target.value);
                    if (
                      !editing &&
                      (form.slug === "" ||
                        form.slug === slugify(form.hotel_name))
                    )
                      update("slug", slugify(e.target.value));
                  }}
                />
              </label>
              <label className={label}>
                Slug *
                <input
                  required
                  className={input}
                  value={form.slug}
                  onChange={(e) => update("slug", slugify(e.target.value))}
                />
              </label>
              <label className={label}>
                Hotel Category
                <select
                  className={input}
                  value={form.hotel_category}
                  onChange={(e) => update("hotel_category", e.target.value)}
                >
                  {["budget", "standard", "deluxe", "luxury", "resort"].map(
                    (x) => (
                      <option key={x} value={x}>
                        {x.toUpperCase()}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label className={label}>
                Star Rating
                <select
                  className={input}
                  value={form.star_rating}
                  onChange={(e) => update("star_rating", e.target.value)}
                >
                  <option value="">Unrated</option>
                  {[1, 2, 3, 4, 5].map((x) => (
                    <option key={x} value={x}>
                      {x} Star
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Status
                <select
                  className={input}
                  value={form.is_active ? "1" : "0"}
                  onChange={(e) => update("is_active", e.target.value === "1")}
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => update("is_featured", e.target.checked)}
                />{" "}
                Featured Hotel
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className={label}>
                Short Description
                <textarea
                  className={input}
                  rows={3}
                  value={form.short_description}
                  onChange={(e) => update("short_description", e.target.value)}
                />
              </label>
              <label className={label}>
                Full Description
                <textarea
                  className={input}
                  rows={3}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                />
              </label>
            </div>
          </section>
          <section className={section}>
            <h2 className="text-lg font-bold">Location & Contact</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className={label}>
                State *
                <select
                  required
                  className={input}
                  value={form.state_id}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      state_id: e.target.value,
                      city_id: "",
                    }))
                  }
                >
                  <option value="">Select State</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                City *
                <select
                  required
                  className={input}
                  disabled={!form.state_id}
                  value={form.city_id}
                  onChange={(e) => update("city_id", e.target.value)}
                >
                  <option value="">Select City</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                Locality
                <input
                  className={input}
                  value={form.locality}
                  onChange={(e) => update("locality", e.target.value)}
                />
              </label>
              <label className={label}>
                Google Maps Link
                <input
                  className={input}
                  type="url"
                  value={form.map_link}
                  onChange={(e) => update("map_link", e.target.value)}
                />
              </label>
              <label className={label}>
                Check-in Time
                <input
                  className={input}
                  type="time"
                  value={form.check_in_time.slice(0, 5)}
                  onChange={(e) => update("check_in_time", e.target.value)}
                />
              </label>
              <label className={label}>
                Check-out Time
                <input
                  className={input}
                  type="time"
                  value={form.check_out_time.slice(0, 5)}
                  onChange={(e) => update("check_out_time", e.target.value)}
                />
              </label>
              <label className={label}>
                Contact Person
                <input
                  className={input}
                  value={form.contact_person}
                  onChange={(e) => update("contact_person", e.target.value)}
                />
              </label>
              <label className={label}>
                Contact Mobile
                <input
                  className={input}
                  value={form.contact_mobile}
                  onChange={(e) => update("contact_mobile", e.target.value)}
                />
              </label>
              <label className={label}>
                Contact Email
                <input
                  className={input}
                  type="email"
                  value={form.contact_email}
                  onChange={(e) => update("contact_email", e.target.value)}
                />
              </label>
            </div>
            <label className={label}>
              Full Address *
              <textarea
                required
                rows={2}
                className={input}
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
              />
            </label>
          </section>
          <section className={section}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Gallery</h2>
                <p className="text-xs text-slate-500">
                  Maximum 5 photos including cover.
                </p>
              </div>

              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  count >= 5 ? "pointer-events-none opacity-50" : ""
                }`}
              >
                <ImagePlus size={16} />
                Add Photos ({count}/5)
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  disabled={count >= 5}
                  onChange={(e) => {
                    addImages(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {kept.map((im) => (
                <div key={im.id} className="overflow-hidden rounded-lg border">
                  <img
                    src={mediaUrl(im.file)}
                    alt="Hotel"
                    className="h-32 w-full object-cover"
                  />

                  <div className="flex items-center justify-between p-2 text-xs">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="cover"
                        checked={cover === `old:${im.id}`}
                        onChange={() => setCover(`old:${im.id}`)}
                      />
                      Cover
                    </label>

                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() => {
                        setRemoveIds((prev) => [...prev, im.id]);

                        if (cover === `old:${im.id}`) {
                          setCover("");
                        }
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}

              {newImages.map((file, index) => (
                <div
                  key={`${index}-${file.name}`}
                  className="overflow-hidden rounded-lg border"
                >
                  {previews[index] ? (
                    <img
                      src={previews[index]}
                      alt={file.name}
                      className="h-32 w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-32 items-center justify-center bg-slate-100 text-xs text-slate-500">
                      Preview unavailable
                    </div>
                  )}

                  <div className="flex items-center justify-between p-2 text-xs">
                    <label className="flex items-center gap-1">
                      <input
                        type="radio"
                        name="cover"
                        checked={cover === `new:${index}`}
                        onChange={() => setCover(`new:${index}`)}
                      />
                      Cover
                    </label>

                    <button
                      type="button"
                      className="text-red-600"
                      onClick={() => {
                        setNewImages((prev) =>
                          prev.filter((_, i) => i !== index),
                        );
                        setCover("");
                      }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className={section}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Room Types & Pricing</h2>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                onClick={() => setRooms((p) => [...p, newRoom()])}
              >
                <Plus size={16} /> Add Room Type
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Rates are per night, per room. EP = no meals, CP = breakfast, MAP
              = breakfast & dinner, AP = all meals.
            </p>
            {rooms.length === 0 && (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                No rooms added. Click Add Room Type.
              </p>
            )}
            {rooms.map((room, i) => (
              <div
                key={i}
                className="space-y-3 rounded-lg border bg-slate-50 p-3"
              >
                <div className="flex items-center justify-between">
                  <b>Room #{i + 1}</b>
                  <button
                    type="button"
                    className="text-red-600"
                    onClick={() => setRooms((p) => p.filter((_, n) => n !== i))}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <label className={label}>
                    Room Type *
                    <select
                      className={input}
                      value={room.room_type}
                      onChange={(e) =>
                        updateRoom(i, "room_type", e.target.value)
                      }
                    >
                      {[
                        "Standard",
                        "Deluxe",
                        "Super Deluxe",
                        "Suite",
                        "Family",
                        "Dormitory",
                        "Other",
                      ].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label className={label}>
                    Room Name *
                    <input
                      required
                      className={input}
                      value={room.room_name}
                      onChange={(e) =>
                        updateRoom(i, "room_name", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Total Rooms
                    <input
                      required
                      type="number"
                      min="1"
                      className={input}
                      value={room.total_rooms}
                      onChange={(e) =>
                        updateRoom(i, "total_rooms", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Max Adults
                    <input
                      required
                      type="number"
                      min="1"
                      className={input}
                      value={room.max_adults}
                      onChange={(e) =>
                        updateRoom(i, "max_adults", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Max Children
                    <input
                      required
                      type="number"
                      min="0"
                      className={input}
                      value={room.max_children}
                      onChange={(e) =>
                        updateRoom(i, "max_children", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Bed Type
                    <input
                      className={input}
                      value={room.bed_type}
                      onChange={(e) =>
                        updateRoom(i, "bed_type", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Regular Price / Night ₹
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      className={input}
                      value={room.base_price}
                      onChange={(e) =>
                        updateRoom(i, "base_price", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Offer Price / Night ₹
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={input}
                      value={room.offer_price}
                      onChange={(e) =>
                        updateRoom(i, "offer_price", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Extra Adult ₹
                    <input
                      type="number"
                      min="0"
                      className={input}
                      value={room.extra_adult_charge}
                      onChange={(e) =>
                        updateRoom(i, "extra_adult_charge", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Extra Child ₹
                    <input
                      type="number"
                      min="0"
                      className={input}
                      value={room.extra_child_charge}
                      onChange={(e) =>
                        updateRoom(i, "extra_child_charge", e.target.value)
                      }
                    />
                  </label>
                  <label className={label}>
                    Meal Plan
                    <select
                      className={input}
                      value={room.meal_plan}
                      onChange={(e) =>
                        updateRoom(i, "meal_plan", e.target.value)
                      }
                    >
                      {["EP", "CP", "MAP", "AP"].map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                  <label className={label}>
                    Status
                    <select
                      className={input}
                      value={room.is_active ? "1" : "0"}
                      onChange={(e) =>
                        updateRoom(i, "is_active", e.target.value === "1")
                      }
                    >
                      <option value="1">Active</option>
                      <option value="0">Inactive</option>
                    </select>
                  </label>
                </div>
                <label className={label}>
                  Room Description
                  <textarea
                    className={input}
                    rows={2}
                    value={room.description}
                    onChange={(e) =>
                      updateRoom(i, "description", e.target.value)
                    }
                  />
                </label>
              </div>
            ))}
          </section>
          <section className={section}>
            <h2 className="text-lg font-bold">Hotel Amenities</h2>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {amenities.map((a) => (
                <label key={a.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(a.id)}
                    onChange={(e) =>
                      setSelectedAmenities((prev) =>
                        e.target.checked
                          ? [...prev, a.id]
                          : prev.filter((x) => x !== a.id),
                      )
                    }
                  />
                  {a.amenity_name}
                </label>
              ))}
            </div>
          </section>
          <section className={section}>
            <h2 className="text-lg font-bold">Policies & Information</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {(
                [
                  ["cancellation_policy", "Cancellation Policy"],
                  ["child_policy", "Child Policy"],
                  ["extra_bed_policy", "Extra Bed Policy"],
                  ["nearby_attractions", "Nearby Attractions"],
                  ["special_instructions", "Special Instructions"],
                ] as const
              ).map(([key, title]) => (
                <label key={key} className={label}>
                  {title}
                  <textarea
                    className={input}
                    rows={2}
                    value={form[key]}
                    onChange={(e) => update(key, e.target.value)}
                  />
                </label>
              ))}
              <label className={label}>
                Pet Policy
                <select
                  className={input}
                  value={form.pet_policy}
                  onChange={(e) => update("pet_policy", e.target.value)}
                >
                  <option value="not_allowed">Not Allowed</option>
                  <option value="allowed">Allowed</option>
                  <option value="on_request">On Request</option>
                </select>
              </label>
              <label className={label}>
                Smoking Policy
                <select
                  className={input}
                  value={form.smoking_policy}
                  onChange={(e) => update("smoking_policy", e.target.value)}
                >
                  <option value="not_allowed">Not Allowed</option>
                  <option value="allowed">Allowed</option>
                  <option value="designated_areas">Designated Areas</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.id_proof_required}
                  onChange={(e) =>
                    update("id_proof_required", e.target.checked)
                  }
                />{" "}
                ID Proof Required
              </label>
            </div>
          </section>
          <section className={section}>
            <h2 className="text-lg font-bold">
              Internal CRM / Supplier Details
            </h2>
            <p className="text-xs text-slate-500">
              Admin-only: do not expose supplier terms or commission in public
              website APIs.
            </p>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className={label}>
                Supplier Name
                <input
                  className={input}
                  value={form.supplier_name}
                  onChange={(e) => update("supplier_name", e.target.value)}
                />
              </label>
              <label className={label}>
                Supplier Contact
                <input
                  className={input}
                  value={form.supplier_contact}
                  onChange={(e) => update("supplier_contact", e.target.value)}
                />
              </label>
              <label className={label}>
                Commission Type
                <select
                  className={input}
                  value={form.commission_type}
                  onChange={(e) => update("commission_type", e.target.value)}
                >
                  <option value="">Not Set</option>
                  <option value="fixed">Fixed</option>
                  <option value="percentage">Percentage</option>
                </select>
              </label>
              <label className={label}>
                Commission Value
                <input
                  className={input}
                  type="number"
                  step="0.01"
                  min="0"
                  value={form.commission_value}
                  onChange={(e) => update("commission_value", e.target.value)}
                />
              </label>
              <label className={label}>
                Payment Terms
                <textarea
                  className={input}
                  rows={2}
                  value={form.payment_terms}
                  onChange={(e) => update("payment_terms", e.target.value)}
                />
              </label>
              <label className={label}>
                Internal Remarks
                <textarea
                  className={input}
                  rows={2}
                  value={form.internal_remarks}
                  onChange={(e) => update("internal_remarks", e.target.value)}
                />
              </label>
            </div>
          </section>
          <div className="flex justify-end gap-3 rounded-xl border bg-white p-4">
            <Link
              href="/hotels"
              className="rounded-lg border px-5 py-2 text-sm"
            >
              Cancel
            </Link>
            <button
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? "Saving..." : editing ? "Update Hotel" : "Save Hotel"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
export default function HotelForm({ id }: { id?: string }) {
  return (
    <AdminShell>
      <Editor id={id} />
    </AdminShell>
  );
}
