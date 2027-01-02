"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
import {
  Building2,
  MapPin,
  Star,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  MessageCircle,
  Search,
  SlidersHorizontal,
} from "lucide-react";
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

type Amenity = { id: number; amenity_name: string };
type Room = {
  id: number;
  room_name: string;
  room_type: string;
  max_adults: number;
  max_children: number;
  bed_type: string | null;
  meal_plan: string;
  base_price: string | number | null;
  offer_price: string | number | null;
  effective_price: number | null;
};
type Hotel = {
  id: number;
  hotel_name: string;
  slug: string;
  hotel_category: string;
  star_rating: number | null;
  short_description: string | null;
  state_id: number;
  city_id: number;
  city_name: string | null;
  state_name: string | null;
  locality: string | null;
  cover_image: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  starting_price: number | string | null;
  rooms: Room[];
  amenities: Amenity[];
};

function priceOf(raw: string | number | null | undefined): number | null {
  if (raw == null || String(raw).trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function rupees(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(n);
}

function categoryLabel(value: string) {
  return value
    ? value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Hotel";
}

function locationOf(hotel: Hotel) {
  return [hotel.locality, hotel.city_name, hotel.state_name]
    .filter(Boolean)
    .join(", ");
}

function imageUrl(file: string | null) {
  if (!file) return "";
  const name = file.replace(/^hotels\//i, "");
  return `${API_BASE}/uploads/hotels/${encodeURIComponent(name)}`;
}

function enquiryUrl(hotel: Hotel, whatsapp: string, room?: Room) {
  const message = `Hello Varu Shreya Tours & Travels, I would like to enquire about ${hotel.hotel_name}${hotel.city_name ? ` in ${hotel.city_name}` : ""}${room ? ` (${room.room_name})` : ""}. Please share room availability and total tariff.`;

  const params = new URLSearchParams({ hotel: hotel.slug });

  if (room) params.set("room", String(room.id));

  return whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
    : `/contact?${params.toString()}`;
}

function Stars({ rating }: { rating: number | null }) {
  const count = Math.min(5, Math.max(0, Math.floor(Number(rating) || 0)));
  if (!count) return null;
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`${count} star hotel`}
    >
      {Array.from({ length: count }, (_, i) => (
        <Star
          key={i}
          size={12}
          fill="#c99a31"
          stroke="#c99a31"
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

function HotelPhoto({ hotel, className }: { hotel: Hotel; className: string }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(hotel.cover_image);
  return (
    <div className={`relative overflow-hidden bg-[#f3f6f8] ${className}`}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={hotel.hotel_name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
          <Building2 size={38} strokeWidth={1.3} />
          <span className="text-xs">Image unavailable</span>
        </div>
      )}
    </div>
  );
}

function useHotels(featured: boolean) {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(false);
      try {
        const response = await fetch(
          `${API_BASE}/api/public/hotels${featured ? "?featured=1" : ""}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw new Error("Unable to load hotels");
        const data = await response.json();
        if (!data.success || !Array.isArray(data.hotels))
          throw new Error("Invalid hotel response");
        if (!controller.signal.aborted) setHotels(data.hotels);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [featured, retry]);
  return { hotels, loading, error, retry: () => setRetry((n) => n + 1) };
}
type Option = { id: string; label: string; count: number };
type Filters = {
  city: string;
  categories: string[];
  stars: string[];
  amenities: string[];
  min: string;
  max: string;
  search: string;
  hotel: string;
  sort: string;
};
const initialFilters: Filters = {
  city: "",
  categories: [],
  stars: [],
  amenities: [],
  min: "",
  max: "",
  search: "",
  hotel: "",
  sort: "recommended",
};

function collect(
  hotels: Hotel[],
  getValues: (h: Hotel) => { id: string; label: string }[],
): Option[] {
  const map = new Map<string, Option>();
  for (const h of hotels) {
    const seen = new Set<string>();
    for (const v of getValues(h)) {
      if (!v.id || !v.label || seen.has(v.id)) continue;
      seen.add(v.id);
      map.set(v.id, { ...v, count: (map.get(v.id)?.count || 0) + 1 });
    }
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
}

function invalidRange(f: Filters) {
  return (
    (f.min !== "" && (!Number.isFinite(Number(f.min)) || Number(f.min) < 0)) ||
    (f.max !== "" && (!Number.isFinite(Number(f.max)) || Number(f.max) < 0)) ||
    (f.min !== "" && f.max !== "" && Number(f.min) > Number(f.max))
  );
}

function filterHotels(hotels: Hotel[], f: Filters): Hotel[] {
  if (invalidRange(f)) return [];
  const q = f.search.trim().toLowerCase();
  const result = hotels.filter((h) => {
    if (f.hotel && h.slug !== f.hotel) return false;
    if (f.city && String(h.city_id) !== f.city) return false;
    if (f.categories.length && !f.categories.includes(h.hotel_category))
      return false;
    if (f.stars.length && !f.stars.includes(String(h.star_rating)))
      return false;
    if (f.amenities.some((id) => !h.amenities.some((a) => String(a.id) === id)))
      return false;
    if (
      q &&
      ![h.hotel_name, h.city_name, h.state_name, h.locality]
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
      return false;
    const price = priceOf(h.starting_price);
    if (f.min !== "" && (price === null || price < Number(f.min))) return false;
    if (f.max !== "" && (price === null || price > Number(f.max))) return false;
    return true;
  });
  if (f.sort === "price-low" || f.sort === "price-high") {
    result.sort((a, b) => {
      const x = priceOf(a.starting_price),
        y = priceOf(b.starting_price);
      return x === null
        ? y === null
          ? 0
          : 1
        : y === null
          ? -1
          : f.sort === "price-low"
            ? x - y
            : y - x;
    });
  } else if (f.sort === "stars")
    result.sort(
      (a, b) => (Number(b.star_rating) || 0) - (Number(a.star_rating) || 0),
    );
  else if (f.sort === "name")
    result.sort((a, b) => a.hotel_name.localeCompare(b.hotel_name));
  return result;
}

function CheckGroup({
  title,
  options,
  selected,
  toggle,
}: {
  title: string;
  options: Option[];
  selected: string[];
  toggle: (id: string) => void;
}) {
  if (!options.length) return null;
  return (
    <fieldset className="m-0 border-0 border-b border-[#e7ebef] px-5 py-4">
      <legend className="sr-only">{title}</legend>
      <p
        aria-hidden="true"
        className="mb-3 text-[13px] font-bold text-[#102c47]"
      >
        {title}
      </p>
      <div className="max-h-[210px] space-y-3 overflow-y-auto pr-1">
        {options.map((o) => (
          <label
            key={o.id}
            className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#435568]"
          >
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 accent-[#102c47]"
              checked={selected.includes(o.id)}
              onChange={() => toggle(o.id)}
            />
            <span className="flex-1">{o.label}</span>
            <span className="text-[11px] text-slate-500">{o.count}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function HotelRow({
  hotel,
  initiallyOpen,
}: {
  hotel: Hotel;
  initiallyOpen: boolean;
}) {
  const { details } = useWebsiteDetails();

  const rawPhone = (details?.phone1 || "").replace(/\D/g, "");
  const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
  const whatsapp = /^[1-9]\d{7,14}$/.test(phone) ? phone : "";

  const [open, setOpen] = useState(initiallyOpen);
  const price = priceOf(hotel.starting_price);
  return (
    <article className="overflow-hidden rounded-xl border border-[#dce3e9] bg-white transition-colors hover:border-[#c6a35d]">
      <div className="grid items-start gap-4 p-4 sm:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[172px_minmax(0,1fr)_155px] xl:grid-cols-[224px_minmax(0,1fr)_185px] xl:gap-5 xl:p-5">
        <HotelPhoto
          key={hotel.cover_image || "empty"}
          hotel={hotel}
          className="h-[205px] rounded-lg sm:h-[165px] xl:h-[188px]"
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#fff4da] px-2 py-1 text-[11px] font-semibold text-[#947024]">
              {categoryLabel(hotel.hotel_category)}
            </span>
            <Stars rating={hotel.star_rating} />
          </div>
          <h3 className="mt-2 text-[20px] font-bold leading-tight text-[#102c47]">
            <Link
              href={`/hotels/${encodeURIComponent(hotel.slug)}`}
              className="hover:text-[#b98534]"
            >
              {hotel.hotel_name}
            </Link>
          </h3>
          {locationOf(hotel) && (
            <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-5 text-slate-600">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#b58a31]" />
              {locationOf(hotel)}
            </p>
          )}
          {hotel.short_description && (
            <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[#61748a]">
              {hotel.short_description}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {hotel.amenities.slice(0, 5).map((a) => (
              <span
                key={a.id}
                className="flex items-center gap-1 rounded-md bg-[#f4f7f9] px-2 py-1.5 text-[11px] text-[#40546a]"
              >
                <Check size={12} className="text-[#a6802b]" />
                {a.amenity_name}
              </span>
            ))}
            {hotel.amenities.length > 5 && (
              <span className="self-center text-[11px] font-medium text-slate-500">
                +{hotel.amenities.length - 5} more
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-3 border-t border-[#e7ebef] pt-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between lg:col-span-1 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          <div className="lg:text-right">
            <p className="text-[11px] text-slate-500">
              {price === null ? "Room tariff" : "Starting from"}
            </p>
            <p className="mt-1 text-[25px] font-extrabold leading-tight text-[#102c47]">
              {price === null ? "On request" : rupees(price)}
            </p>
            {price !== null && (
              <p className="mt-1 text-[11px] text-slate-500">
                per night · extras may apply
              </p>
            )}
          </div>
          <a
            href={enquiryUrl(hotel, whatsapp)}
            target={whatsapp ? "_blank" : undefined}
            rel={whatsapp ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md bg-[#102c47] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#214865]"
          >
            <MessageCircle size={15} /> Enquire Now
          </a>
          <Link
            href={`/hotels/${encodeURIComponent(hotel.slug)}`}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-[#c6a35d] px-3 py-2 text-[12px] font-semibold text-[#102c47] hover:bg-[#fff6e3]"
          >
            View Hotel <ChevronRight size={15} />
          </Link>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-[#d5dfe7] px-3 py-2 text-[12px] font-semibold text-[#102c47] hover:border-[#c7a35e]"
          >
            {open ? "Hide Rooms" : "View Rooms"}{" "}
            <ChevronDown size={15} className={open ? "rotate-180" : ""} />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#e7ebef] bg-[#faf9f6] px-4 py-3 text-[12px] text-[#40546a] xl:px-5">
        <span className="font-semibold text-[#102c47]">
          {hotel.rooms.length} listed{" "}
          {hotel.rooms.length === 1 ? "room type" : "room types"}
        </span>
        {hotel.check_in_time && (
          <span className="flex items-center gap-1">
            <Clock size={13} className="text-[#b58a31]" /> Check-in{" "}
            {hotel.check_in_time.slice(0, 5)}
          </span>
        )}
        {hotel.check_out_time && (
          <span>Check-out {hotel.check_out_time.slice(0, 5)}</span>
        )}
      </div>
      {open && (
        <div className="space-y-3 border-t border-[#e7ebef] p-4 xl:p-5">
          <h4 className="font-bold text-[#102c47]">Room Types &amp; Tariffs</h4>
          {!hotel.rooms.length && (
            <p className="text-sm text-slate-500">
              Contact us for room options.
            </p>
          )}
          {hotel.rooms.map((room) => {
            const p = priceOf(room.effective_price),
              base = priceOf(room.base_price);
            const discounted = p !== null && base !== null && base > p;
            return (
              <div
                key={room.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#e7ebef] p-3"
              >
                <div>
                  <p className="font-semibold text-[#102c47]">
                    {room.room_name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {[
                      categoryLabel(room.room_type),
                      room.bed_type,
                      room.meal_plan,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Up to {room.max_adults} adults · {room.max_children}{" "}
                    children
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    {discounted && (
                      <p className="text-xs text-slate-500 line-through">
                        {rupees(base!)}
                      </p>
                    )}
                    <p className="font-bold text-[#102c47]">
                      {p === null ? "On request" : rupees(p)}
                      {p !== null && (
                        <span className="text-[11px] font-normal text-slate-500">
                          {" "}
                          / night
                        </span>
                      )}
                    </p>
                  </div>
                  <a
                    href={enquiryUrl(hotel, whatsapp, room)}
                    target={whatsapp ? "_blank" : undefined}
                    rel={whatsapp ? "noopener noreferrer" : undefined}
                    className="rounded-md border border-[#c9a65e] px-3 py-2 text-xs font-semibold text-[#102c47] hover:bg-[#fff6e3]"
                  >
                    Enquire
                  </a>
                </div>
              </div>
            );
          })}
          {hotel.amenities.length > 5 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-[#102c47]">
                All Amenities
              </p>
              <div className="flex flex-wrap gap-2">
                {hotel.amenities.map((a) => (
                  <span
                    key={a.id}
                    className="rounded bg-[#f4f7f9] px-2 py-1 text-xs text-slate-600"
                  >
                    {a.amenity_name}
                  </span>
                ))}
              </div>
            </div>
          )}
          <p className="text-[11px] text-slate-500">
            Tariffs and room availability are confirmed on enquiry.
          </p>
        </div>
      )}
    </article>
  );
}

export default function HotelsPage() {
  const { hotels, loading, error, retry } = useHotels(false);
  const [f, setF] = useState<Filters>(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    // Homepage links use ?hotel=slug until a dedicated details page is built.
    const hotel =
      new URLSearchParams(window.location.search).get("hotel") || "";
    setF((v) => ({ ...v, hotel }));
  }, []);
  const cities = useMemo(
    () =>
      collect(hotels, (h) =>
        h.city_name ? [{ id: String(h.city_id), label: h.city_name }] : [],
      ),
    [hotels],
  );
  const categories = useMemo(
    () =>
      collect(hotels, (h) => [
        { id: h.hotel_category, label: categoryLabel(h.hotel_category) },
      ]),
    [hotels],
  );
  const stars = useMemo(
    () =>
      collect(hotels, (h) =>
        h.star_rating
          ? [{ id: String(h.star_rating), label: `${h.star_rating} Star` }]
          : [],
      ).sort((a, b) => Number(b.id) - Number(a.id)),
    [hotels],
  );
  const amenities = useMemo(
    () =>
      collect(hotels, (h) =>
        h.amenities.map((a) => ({ id: String(a.id), label: a.amenity_name })),
      ),
    [hotels],
  );
  const results = useMemo(() => filterHotels(hotels, f), [hotels, f]);
  const selectedHotel = f.hotel
    ? hotels.find((h) => h.slug === f.hotel)
    : undefined;
  const active =
    f.categories.length +
    f.stars.length +
    f.amenities.length +
    Number(!!f.city) +
    Number(!!f.search.trim()) +
    Number(!!f.hotel) +
    Number(f.min !== "" || f.max !== "");
  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setF((v) => ({ ...v, [key]: value }));
  }
  function toggle(key: "categories" | "stars" | "amenities", value: string) {
    setF((v) => ({
      ...v,
      [key]: v[key].includes(value)
        ? v[key].filter((i) => i !== value)
        : [...v[key], value],
    }));
  }
  function clear() {
    setF(initialFilters);
    if (window.location.search)
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname,
      );
  }

  return (
    <main className="min-h-[60vh] bg-[#f5f7fa]">
      <title>Hotels &amp; Stays | Varu Shreya Tours &amp; Travels</title>
      <meta
        name="description"
        content="Explore hotels by destination, category, room tariff and amenities with Varu Shreya Tours & Travels."
      />
      <section className="relative isolate flex min-h-[200px] items-center justify-center overflow-hidden bg-[#102941] px-5 text-center text-white sm:min-h-[235px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=80"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-[#071b31]/65" />
        <div>
          <h1 className="text-[30px] font-bold sm:text-[38px]">
            Hotels &amp; Stays
          </h1>
          <p className="mt-2 text-[13px] text-white/85">
            Compare hotel options and find the right stay for your journey.
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-xs text-white/80"
          >
            <Link href="/" className="hover:text-[#f3bf42]">
              Home
            </Link>
            <ChevronRight size={13} />
            <span aria-current="page">Hotels</span>
          </nav>
        </div>
      </section>
      <section className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        {/* Online hotel search — opens the existing search page. */}
        <div className="mb-5 flex flex-col gap-4 rounded-xl border border-[#dfe5eb] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5 lg:mb-6">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#f8f1df] text-[#a6802b]">
              <Search size={23} aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#102c47] sm:text-xl">
                Search Hotels Online
              </h2>
              <p className="mt-1 text-sm leading-5 text-slate-500">
                Explore more hotels, compare indicative rates and enquire about
                your stay.
              </p>
            </div>
          </div>
          <Link
            href="/hotel-search"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#102c47] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1d4568] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a6802b]"
          >
            <Search size={17} aria-hidden="true" />
            Search Online
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[245px_minmax(0,1fr)] xl:grid-cols-[265px_minmax(0,1fr)] xl:gap-6">
          <aside className="overflow-hidden rounded-xl border border-[#e0e6ec] bg-white lg:sticky lg:top-[100px] lg:max-h-[calc(100dvh-120px)] lg:overflow-y-auto">
            <div className="flex min-h-[55px] items-center justify-between gap-2 bg-[#102c47] px-5 text-white">
              <h2 className="flex items-center gap-2 text-[15px] font-bold">
                <SlidersHorizontal size={17} /> Filters{" "}
                {active > 0 && (
                  <span className="rounded bg-white/15 px-1.5 text-xs">
                    {active}
                  </span>
                )}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={clear}
                  className="text-xs font-semibold text-[#f0ce83] hover:underline"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  aria-label={filtersOpen ? "Hide filters" : "Show filters"}
                  aria-expanded={filtersOpen}
                  aria-controls="hotel-filters"
                  onClick={() => setFiltersOpen((v) => !v)}
                  className="flex h-9 w-8 items-center justify-center lg:hidden"
                >
                  <ChevronDown
                    size={19}
                    className={filtersOpen ? "rotate-180" : ""}
                  />
                </button>
              </div>
            </div>
            <div
              id="hotel-filters"
              className={filtersOpen ? "block" : "hidden lg:block"}
            >
              <div className="border-b border-[#e7ebef] p-5">
                <label
                  htmlFor="hotel-search"
                  className="mb-2 block text-[13px] font-bold text-[#102c47]"
                >
                  Search hotels
                </label>
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="hotel-search"
                    value={f.search}
                    onChange={(e) => update("search", e.target.value)}
                    placeholder="Hotel or destination"
                    className="h-10 w-full rounded-md border border-[#dce3e9] pl-8 pr-2 text-xs outline-none focus:border-[#b88a2e]"
                  />
                </div>
              </div>
              <div className="border-b border-[#e7ebef] p-5">
                <label
                  htmlFor="hotel-city"
                  className="mb-2 block text-[13px] font-bold text-[#102c47]"
                >
                  Destination
                </label>
                <select
                  id="hotel-city"
                  className="h-10 w-full rounded-md border border-[#dce3e9] bg-white px-2 text-xs text-[#31465a]"
                  value={f.city}
                  onChange={(e) => update("city", e.target.value)}
                >
                  <option value="">All cities</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({c.count})
                    </option>
                  ))}
                </select>
              </div>
              <CheckGroup
                title="Hotel Category"
                options={categories}
                selected={f.categories}
                toggle={(v) => toggle("categories", v)}
              />
              <CheckGroup
                title="Star Rating"
                options={stars}
                selected={f.stars}
                toggle={(v) => toggle("stars", v)}
              />
              <fieldset className="m-0 border-0 border-b border-[#e7ebef] p-5">
                <legend className="sr-only">Price range</legend>
                <p className="text-[13px] font-bold text-[#102c47]">
                  Price range
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Starting tariff per night (₹)
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-slate-500">
                    Min
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={f.min}
                      onChange={(e) => update("min", e.target.value)}
                      placeholder="0"
                      className="mt-1 h-10 w-full rounded-md border border-[#dce3e9] px-2 text-sm text-[#102c47]"
                    />
                  </label>
                  <label className="text-[11px] text-slate-500">
                    Max
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={f.max}
                      onChange={(e) => update("max", e.target.value)}
                      placeholder="Any"
                      className="mt-1 h-10 w-full rounded-md border border-[#dce3e9] px-2 text-sm text-[#102c47]"
                    />
                  </label>
                </div>
                {invalidRange(f) && (
                  <p role="alert" className="mt-2 text-xs text-red-700">
                    Enter a valid minimum and maximum.
                  </p>
                )}
              </fieldset>
              <CheckGroup
                title="Amenities"
                options={amenities}
                selected={f.amenities}
                toggle={(v) => toggle("amenities", v)}
              />
              <div className="p-5 lg:hidden">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="w-full rounded-md bg-[#102c47] py-3 text-xs font-semibold text-white"
                >
                  Show {results.length} hotels
                </button>
              </div>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[23px] font-bold tracking-tight text-[#102c47]">
                  Available Hotels
                </h2>
                <p aria-live="polite" className="mt-1 text-xs text-slate-500">
                  {loading
                    ? "Loading hotels..."
                    : error
                      ? "Unable to load hotels"
                      : `${results.length} of ${hotels.length} hotels`}
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-500">
                Sort by
                <select
                  value={f.sort}
                  onChange={(e) => update("sort", e.target.value)}
                  className="h-10 rounded-md border border-[#dce3e9] bg-white px-3 text-xs font-medium text-[#102c47]"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="stars">Star Rating</option>
                  <option value="name">Name: A to Z</option>
                </select>
              </label>
            </div>
            {f.hotel && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#eadcbf] bg-[#fffaf0] p-3 text-xs text-[#102c47]">
                <span>
                  {selectedHotel ? selectedHotel.hotel_name : "Selected hotel"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    update("hotel", "");
                    window.history.replaceState(
                      window.history.state,
                      "",
                      window.location.pathname,
                    );
                  }}
                  className="font-semibold text-[#956d26] hover:underline"
                >
                  Show all hotels
                </button>
              </div>
            )}
            {loading ? (
              <div aria-busy="true" className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white motion-reduce:animate-none"
                  />
                ))}
              </div>
            ) : error ? (
              <div
                role="alert"
                className="rounded-xl border border-slate-200 bg-white p-10 text-center"
              >
                <p className="text-sm font-semibold text-[#102c47]">
                  Unable to load hotels
                </p>
                <button
                  type="button"
                  onClick={retry}
                  className="mt-3 text-sm font-semibold text-[#a6802b] underline"
                >
                  Try again
                </button>
              </div>
            ) : !results.length ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                <Building2 size={32} className="mx-auto text-[#b58a31]" />
                <p className="mt-3 text-sm font-semibold text-[#102c47]">
                  {invalidRange(f)
                    ? "Check your price range"
                    : "No matching hotels found"}
                </p>
                <button
                  type="button"
                  onClick={clear}
                  className="mt-3 text-xs font-semibold text-[#956d26] underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((hotel) => (
                  <HotelRow
                    key={`${hotel.id}-${f.hotel === hotel.slug}`}
                    hotel={hotel}
                    initiallyOpen={f.hotel === hotel.slug}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
