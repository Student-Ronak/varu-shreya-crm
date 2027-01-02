"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  Images,
  MapPin,
  Phone,
  Search,
  Star,
  X,
} from "lucide-react";
import TravelSearchBreadcrumb from "@/components/TravelSearchBreadcrumb";
import TravelSearchEnquiry from "@/components/TravelSearchEnquiry";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

const API =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "") + "/api/public/hotel-search";
type HotelImage = { thumbnail: string | null; original_image: string | null };
type Hotel = {
  provider: string;
  property_token: string | null;
  hotel_name: string;
  type: string | null;
  description: string | null;
  address: string | null;
  star_rating: number | null;
  overall_rating: number | null;
  review_count: number | null;
  currency: string;
  starting_price: number | null;
  total_rate: number | null;
  cover_image: string | null;
  images: HotelImage[];
  amenities: string[];
  check_in_time: string | null;
  check_out_time: string | null;
  location_rating: number | null;
  gps_coordinates: { latitude: number | null; longitude: number | null } | null;
  nearby_places: {
    name: string | null;
    transportations: { type: string | null; duration: string | null }[];
  }[];
};
type Stay = {
  q: string;
  check_in_date: string;
  check_out_date: string;
  adults: number;
  children: number;
  children_ages: number[];
};
type SearchResult = {
  success: boolean;
  provider: string;
  total: number;
  hotels: Hotel[];
  next_page_token: string | null;
  message?: string;
};

const money = (value: number | null) =>
  value == null
    ? "On request"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(value);
const fieldClass =
  "mt-1.5 h-12 w-full rounded-lg border border-[#dce3ea] bg-white px-3 text-sm text-[#102941] outline-none transition focus:border-[#b78d40] focus:ring-2 focus:ring-[#b78d40]/15";
function todayIndia() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  return ["year", "month", "day"]
    .map((k) => parts.find((p) => p.type === k)?.value)
    .join("-");
}
function addDay(s: string, n: number) {
  const d = new Date(s + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function formatDate(s: string) {
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(d.getTime())
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(d)
    : s;
}
function nights(s: Stay) {
  return Math.max(
    1,
    Math.round(
      (Date.parse(s.check_out_date) - Date.parse(s.check_in_date)) / 86400000,
    ),
  );
}
function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const n = digits.length === 10 ? "91" + digits : digits;
  return /^[1-9]\d{7,14}$/.test(n) ? n : "";
}
function Photo({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string | null;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  return src && !failed ? (
    // The provider returns HTTPS photo URLs; no Next image remote-domain configuration is required.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={"h-full w-full object-cover " + className}
    />
  ) : (
    <div className="grid h-full w-full place-items-center bg-[#edf1f4] text-[#7c8a97]">
      <div className="flex flex-col items-center gap-2">
        <Building2 size={32} />
        <span className="text-xs">Photo unavailable</span>
      </div>
    </div>
  );
}
function Rating({ hotel }: { hotel: Hotel }) {
  const rating = hotel.overall_rating;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {rating !== null && (
        <span className="inline-flex items-center gap-1 rounded-md bg-[#102941] px-2 py-1 text-xs font-semibold text-white">
          <Star size={12} className="fill-[#e7c574] text-[#e7c574]" />
          {rating.toFixed(1)}
        </span>
      )}
      {hotel.review_count !== null && (
        <span className="text-xs text-[#687a89]">
          {hotel.review_count.toLocaleString("en-IN")} reviews
        </span>
      )}
    </div>
  );
}
function Stars({ count }: { count: number | null }) {
  if (count === null || count <= 0) return null;
  return (
    <div aria-label={count + " star hotel"} className="flex items-center gap-1">
      {Array.from({ length: Math.min(5, Math.floor(count)) }, (_, i) => (
        <Star key={i} size={13} className="fill-[#c69b47] text-[#c69b47]" />
      ))}
    </div>
  );
}
function HotelCard({
  hotel,
  stay,
  onDetails,
}: {
  hotel: Hotel;
  stay: Stay;
  onDetails: () => void;
}) {
  return (
    <article className="group overflow-hidden rounded-xl border border-[#dfe6ec] bg-white shadow-[0_3px_14px_rgba(16,41,65,0.04)] transition hover:border-[#c9ad72]">
      <div className="grid sm:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_190px]">
        <button
          type="button"
          onClick={onDetails}
          aria-label={"View photos and details of " + hotel.hotel_name}
          className="relative block h-[208px] w-full overflow-hidden bg-[#edf1f4] text-left sm:h-full sm:min-h-[205px]"
        >
          <Photo
            key={hotel.cover_image}
            src={hotel.cover_image}
            alt={hotel.hotel_name}
            className="transition duration-500 group-hover:scale-[1.035]"
          />
          {hotel.images.length > 1 && (
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-[#0b263b]/80 px-2.5 py-1.5 text-[11px] font-medium text-white">
              <Images size={14} />
              {hotel.images.length} photos
            </span>
          )}
        </button>
        <div className="flex min-w-0 flex-col gap-2.5 p-4 sm:p-5">
          {(hotel.star_rating !== null ||
            hotel.overall_rating !== null ||
            hotel.review_count !== null) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Stars count={hotel.star_rating} />
              <Rating hotel={hotel} />
            </div>
          )}
          <div>
            <h3 className="leading-tight">
              <button
                type="button"
                onClick={onDetails}
                className="text-left text-[#102941] hover:text-[#a67e34]"
                style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.3 }}
              >
                {hotel.hotel_name}
              </button>
            </h3>
            {hotel.address && (
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-slate-500">
                <MapPin size={14} className="mt-0.5 shrink-0 text-[#af863e]" />
                {hotel.address}
              </p>
            )}
          </div>
          {hotel.description && (
            <p className="line-clamp-2 text-[13px] leading-6 text-[#536577]">
              {hotel.description}
            </p>
          )}
          {hotel.amenities.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2">
              {hotel.amenities.slice(0, 4).map((a, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1 text-[11px] text-[#536577]"
                >
                  <Check size={13} className="shrink-0 text-[#a98038]" />
                  {a}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[#edf0f3] p-4 sm:col-span-2 xl:col-span-1 xl:flex-col xl:items-end xl:justify-center xl:border-l xl:border-t-0 xl:text-right">
          <div>
            <p className="text-[11px] text-slate-500">
              {hotel.starting_price === null ? "Rate unavailable" : "Per night"}
            </p>
            <p className="mt-0.5 text-[25px] font-bold leading-tight tracking-tight">
              {money(hotel.starting_price)}
            </p>
            {hotel.total_rate !== null && (
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {money(hotel.total_rate)} / {nights(stay)} night
                {nights(stay) === 1 ? "" : "s"}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onDetails}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#102941] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#21455e] xl:mt-2 xl:w-full"
            style={{ fontSize: 13, fontWeight: 700 }}
          >
            View & enquire <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}

async function post<T>(
  path: string,
  body: unknown,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = await response.json();
  if (!response.ok || !data.success)
    throw new Error(data.message || "Unable to fetch hotels.");
  return data as T;
}
function HotelDetails({
  initial,
  stay,
  onClose,
  phone,
  call,
}: {
  initial: Hotel;
  stay: Stay;
  onClose: () => void;
  phone: string;
  call: string;
}) {
  const [hotel, setHotel] = useState(initial),
    [busy, setBusy] = useState(Boolean(initial.property_token)),
    [error, setError] = useState(""),
    [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (d.open) d.close();
      document.body.style.overflow = old;
    };
  }, []);
  useEffect(() => {
    if (!initial.property_token) return;
    const ctrl = new AbortController();
    post<{ hotel: Hotel }>(
      "/details",
      {
        property_token: initial.property_token,
        check_in_date: stay.check_in_date,
        check_out_date: stay.check_out_date,
        adults: stay.adults,
        children: stay.children,
        children_ages: stay.children_ages,
      },
      ctrl.signal,
    )
      .then((data) => {
        if (!ctrl.signal.aborted) {
          const h = data.hotel;
          setHotel({
            ...initial,
            ...h,
            images: h.images?.length ? h.images : initial.images,
            cover_image: h.cover_image || initial.cover_image,
          });
          setActive(0);
        }
      })
      .catch((e) => {
        if (!ctrl.signal.aborted)
          setError(
            e instanceof Error ? e.message : "Additional details unavailable.",
          );
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setBusy(false);
      });
    return () => ctrl.abort();
  }, [initial, stay]);
  const photos = hotel.images.length
    ? hotel.images
    : hotel.cover_image
      ? [{ thumbnail: hotel.cover_image, original_image: hotel.cover_image }]
      : [];
  const current = photos[active] || photos[0],
    currentSrc = current?.original_image || current?.thumbnail || null;
  const change = (step: number) =>
    setActive((i) =>
      photos.length ? (i + step + photos.length) % photos.length : 0,
    );
  const message = [
    "Hello Varu Shreya, I would like to enquire about this hotel.",
    "Hotel: " + hotel.hotel_name,
    "Destination: " + stay.q,
    "Check-in: " + stay.check_in_date,
    "Check-out: " + stay.check_out_date,
    "Guests: " + stay.adults + " adults, " + stay.children + " children",
    stay.children_ages.length
      ? "Child ages: " + stay.children_ages.join(", ")
      : "",
    "Indicative per-night fare: " + money(hotel.starting_price),
    hotel.total_rate !== null
      ? "Indicative total: " + money(hotel.total_rate)
      : "",
  ]
    .filter(Boolean)
    .join("\n");
  const hasLocation =
    hotel.gps_coordinates?.latitude != null &&
    hotel.gps_coordinates?.longitude != null;
  return (
    <dialog
      ref={dialog}
      aria-label={hotel.hotel_name + " details"}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        )
          return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          change(-1);
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          change(1);
        }
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[95%] max-w-[1080px] overflow-y-auto rounded-2xl border-0 bg-white p-0 text-[#102941] shadow-2xl backdrop:bg-[#081b2c]/70"
    >
      <div className="sticky top-0 z-20 flex items-start justify-between gap-3 border-b border-[#edf0f3] bg-white px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="mb-1.5">
            <Stars count={hotel.star_rating} />
          </div>
          <h2 className="text-[20px] font-semibold leading-tight tracking-tight sm:text-[25px]">
            {hotel.hotel_name}
          </h2>
          <div className="mt-2">
            <Rating hotel={hotel} />
          </div>
        </div>
        <button
          autoFocus
          type="button"
          onClick={onClose}
          aria-label="Close hotel details"
          className="rounded-full p-2 text-[#536577] hover:bg-slate-100"
        >
          <X size={21} />
        </button>
      </div>
      <div className="p-4 sm:p-6">
        {busy && (
          <p
            role="status"
            className="mb-4 rounded-lg bg-[#f4f7fa] px-3 py-2.5 text-xs text-slate-600"
          >
            Loading additional hotel details…
          </p>
        )}
        {error && (
          <p
            role="status"
            className="mb-4 rounded-lg bg-[#fff7e8] px-3 py-2.5 text-xs text-[#806128]"
          >
            {error} Showing available search details.
          </p>
        )}
        <div className="overflow-hidden rounded-xl border border-[#e2e8ee]">
          <div className="relative h-[235px] overflow-hidden bg-[#edf1f4] sm:h-[380px]">
            <Photo
              key={currentSrc}
              src={currentSrc}
              alt={hotel.hotel_name + " photo " + (active + 1)}
              eager
            />
            {photos.length > 1 && (
              <>
                <button
                  aria-label="Previous photo"
                  type="button"
                  onClick={() => change(-1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 shadow"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  aria-label="Next photo"
                  type="button"
                  onClick={() => change(1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2.5 shadow"
                >
                  <ChevronRight size={20} />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-[#102941]/80 px-3 py-1.5 text-xs font-medium text-white">
                  {active + 1} / {photos.length}
                </span>
              </>
            )}
          </div>
          {photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto p-2.5">
              {photos.map((p, i) => (
                <button
                  aria-label={"Select photo " + (i + 1)}
                  aria-pressed={i === active}
                  type="button"
                  key={i}
                  onClick={() => setActive(i)}
                  className={`h-14 w-20 shrink-0 overflow-hidden rounded-md border-2 sm:h-16 sm:w-24 ${i === active ? "border-[#c69b47]" : "border-transparent opacity-75 hover:opacity-100"}`}
                >
                  <Photo
                    src={p.thumbnail || p.original_image}
                    alt={hotel.hotel_name + " thumbnail " + (i + 1)}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="min-w-0 space-y-6">
            <section>
              <h3 className="text-lg font-semibold tracking-tight">
                About the hotel
              </h3>
              <p className="mt-2 text-sm leading-7 text-[#536577]">
                {hotel.description ||
                  "Additional hotel information is available on enquiry."}
              </p>
              {hotel.address && (
                <p className="mt-3 flex gap-2 text-sm leading-6 text-[#536577]">
                  <MapPin
                    size={17}
                    className="mt-0.5 shrink-0 text-[#b38a41]"
                  />
                  {hotel.address}
                </p>
              )}
              {hasLocation && (
                <a
                  href={
                    "https://www.google.com/maps/search/?api=1&query=" +
                    encodeURIComponent(
                      hotel.gps_coordinates!.latitude +
                        "," +
                        hotel.gps_coordinates!.longitude,
                    )
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#d6bd87] px-3 py-2 text-xs font-semibold"
                >
                  View on map <ArrowRight size={14} />
                </a>
              )}
            </section>
            <section className="border-t border-[#e9edf0] pt-5">
              <h3 className="text-lg font-semibold tracking-tight">
                Check-in & check-out
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  ["Check-in", hotel.check_in_time],
                  ["Check-out", hotel.check_out_time],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-[#f4f7f9] p-3">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="mt-1 text-sm font-semibold">
                      {value || "On request"}
                    </p>
                  </div>
                ))}
              </div>
            </section>
            {hotel.amenities.length > 0 && (
              <section className="border-t border-[#e9edf0] pt-5">
                <h3 className="text-lg font-semibold tracking-tight">
                  Amenities
                </h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {hotel.amenities.map((a, i) => (
                    <span
                      key={i}
                      className="flex items-center gap-2 text-sm text-[#536577]"
                    >
                      <Check size={16} className="shrink-0 text-[#b28a3f]" />
                      {a}
                    </span>
                  ))}
                </div>
              </section>
            )}
            {hotel.nearby_places.length > 0 && (
              <section className="border-t border-[#e9edf0] pt-5">
                <h3 className="text-lg font-semibold tracking-tight">
                  Nearby places
                </h3>
                <div className="mt-3 space-y-3">
                  {hotel.nearby_places.map((p, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm">
                      <MapPin
                        size={16}
                        className="mt-0.5 shrink-0 text-[#b28a3f]"
                      />
                      <div>
                        <p className="font-medium">{p.name}</p>
                        {p.transportations.length > 0 && (
                          <p className="mt-1 text-xs text-slate-500">
                            {p.transportations
                              .map((t) =>
                                [t.type, t.duration]
                                  .filter(Boolean)
                                  .join(" · "),
                              )
                              .join(" / ")}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
          <aside className="overflow-hidden rounded-xl border border-[#dce4eb] shadow-sm">
            <div className="bg-[#102941] p-5 text-white">
              <p className="text-xs text-[#e9d5aa]">
                Indicative per-night fare
              </p>
              <p className="mt-1 text-2xl font-semibold">
                {money(hotel.starting_price)}
              </p>
              {hotel.total_rate !== null && (
                <p className="mt-2 text-xs text-white/80">
                  {money(hotel.total_rate)} total / {nights(stay)} night
                  {nights(stay) > 1 ? "s" : ""}
                </p>
              )}
            </div>
            <div className="space-y-4 p-4">
              <div>
                <p className="font-semibold">Enquire about this stay</p>
                <p className="mt-2 text-xs leading-5 text-slate-600">
                  {formatDate(stay.check_in_date)} –{" "}
                  {formatDate(stay.check_out_date)} · {stay.adults} adult(s),{" "}
                  {stay.children} child(ren)
                </p>
              </div>
              <TravelSearchEnquiry
                kind="hotel"
                summary={message}
                travelDate={stay.check_in_date}
                travellers={stay.adults + stay.children}
                whatsapp={phone}
              />
              {call && (
                <a
                  href={"tel:+" + call}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[#d5ba7e] p-3 text-sm font-semibold"
                >
                  <Phone size={16} /> Call Now
                </a>
              )}
              {!phone && !call && (
                <Link
                  href="/contact"
                  className="block rounded-lg bg-[#102941] p-3 text-center text-sm font-semibold text-white"
                >
                  Contact Us
                </Link>
              )}
              <p className="text-[11px] leading-5 text-slate-500">
                Prices are indicative search results. Final room availability
                and tariff are confirmed on enquiry.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </dialog>
  );
}
export default function HotelSearchPage() {
  const { details } = useWebsiteDetails();
  const phone = normalizePhone(details?.phone1 || ""),
    call = normalizePhone(details?.phone2 || "") || phone;
  const [destination, setDestination] = useState("Agra"),
    [checkIn, setCheckIn] = useState(""),
    [checkOut, setCheckOut] = useState(""),
    [minDate, setMinDate] = useState("");
  const [adults, setAdults] = useState(2),
    [children, setChildren] = useState(0),
    [ages, setAges] = useState<number[]>([]);
  const [stay, setStay] = useState<Stay | null>(null),
    [hotels, setHotels] = useState<Hotel[]>([]),
    [nextPage, setNextPage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false),
    [loadingMore, setLoadingMore] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<Hotel | null>(null);
  const [stars, setStars] = useState<number[]>([]),
    [minRating, setMinRating] = useState("all"),
    [maxPrice, setMaxPrice] = useState(""),
    [amenities, setAmenities] = useState<string[]>([]),
    [sort, setSort] = useState("recommended"),
    [showFilters, setShowFilters] = useState(false);
  const requestRef = useRef<AbortController | null>(null),
    resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const today = todayIndia();
    setMinDate(today);
    setCheckIn(addDay(today, 1));
    setCheckOut(addDay(today, 3));
    return () => requestRef.current?.abort();
  }, []);
  function resetFilters() {
    setStars([]);
    setMinRating("all");
    setMaxPrice("");
    setAmenities([]);
    setSort("recommended");
  }
  function changeChildren(n: number) {
    setChildren(n);
    setAges((values) => Array.from({ length: n }, (_, i) => values[i] ?? 5));
  }
  async function search(e: FormEvent) {
    e.preventDefault();
    setError("");
    const q = destination.trim();
    if (q.length < 2) {
      setError("Enter a city or destination.");
      return;
    }
    if (
      !checkIn ||
      !checkOut ||
      checkIn < todayIndia() ||
      checkOut <= checkIn
    ) {
      setError("Select valid stay dates.");
      return;
    }
    const input: Stay = {
      q,
      check_in_date: checkIn,
      check_out_date: checkOut,
      adults,
      children,
      children_ages: [...ages],
    };
    requestRef.current?.abort();
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    setBusy(true);
    setLoadingMore(false);
    setSelected(null);
    try {
      const data = await post<SearchResult>("/search", input, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setStay(input);
      setHotels(Array.isArray(data.hotels) ? data.hotels : []);
      setNextPage(data.next_page_token || null);
      resetFilters();
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      );
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(e instanceof Error ? e.message : "Unable to search hotels.");
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  async function loadMore() {
    if (!nextPage || !stay || busy || loadingMore) return;
    setError("");
    setLoadingMore(true);
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    try {
      const d = await post<SearchResult>(
        "/search",
        { ...stay, next_page_token: nextPage },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setHotels((previous) => {
        const seen = new Set(
          previous.map((h) => h.property_token || h.hotel_name),
        );
        return [
          ...previous,
          ...d.hotels.filter((h) => {
            const k = h.property_token || h.hotel_name;
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          }),
        ];
      });
      setNextPage(
        d.next_page_token && d.next_page_token !== nextPage
          ? d.next_page_token
          : null,
      );
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(
          e instanceof Error ? e.message : "Unable to load more hotels.",
        );
    } finally {
      if (!ctrl.signal.aborted) setLoadingMore(false);
    }
  }
  const amenityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const h of hotels)
      for (const a of new Set(h.amenities))
        counts.set(a, (counts.get(a) || 0) + 1);
    return Array.from(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([a]) => a);
  }, [hotels]);
  const filtered = useMemo(() => {
    const list = hotels.filter(
      (h) =>
        (stars.length === 0 ||
          (h.star_rating !== null && stars.includes(h.star_rating))) &&
        (minRating === "all" ||
          (h.overall_rating !== null &&
            h.overall_rating >= Number(minRating))) &&
        (!maxPrice ||
          (h.starting_price !== null &&
            h.starting_price <= Number(maxPrice))) &&
        amenities.every((a) => h.amenities.includes(a)),
    );
    if (sort === "price_low")
      list.sort(
        (a, b) =>
          (a.starting_price ?? Infinity) - (b.starting_price ?? Infinity),
      );
    if (sort === "price_high")
      list.sort(
        (a, b) =>
          (b.starting_price ?? -Infinity) - (a.starting_price ?? -Infinity),
      );
    if (sort === "rating")
      list.sort(
        (a, b) =>
          (b.overall_rating ?? -Infinity) - (a.overall_rating ?? -Infinity),
      );
    return list;
  }, [hotels, stars, minRating, maxPrice, amenities, sort]);
  return (
    <main className="min-h-screen bg-[#f5f7f9] pb-14 font-sans text-[#102941]">
      <TravelSearchBreadcrumb kind="hotel" />
      <div className="container-xl relative mt-4 sm:-mt-14">
        <form
          onSubmit={search}
          className="relative z-20 rounded-2xl border border-[#e0e6ec] bg-white p-4 shadow-[0_10px_35px_rgba(16,41,65,0.09)] sm:p-6"
        >
          <div className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_88px_92px_166px]">
            <label className="text-xs font-semibold text-[#536577] sm:col-span-2 xl:col-span-1">
              Destination
              <div className="relative">
                <MapPin
                  size={17}
                  className="pointer-events-none absolute left-3 top-[22px] text-[#b58a40]"
                />
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="City or hotel name"
                  className={fieldClass + " pl-10"}
                />
              </div>
            </label>
            <label className="min-w-0 text-xs font-semibold text-[#536577]">
              Check-in
              <input
                type="date"
                required
                min={minDate || undefined}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  if (checkOut <= e.target.value)
                    setCheckOut(addDay(e.target.value, 1));
                }}
                className={fieldClass}
              />
            </label>
            <label className="min-w-0 text-xs font-semibold text-[#536577]">
              Check-out
              <input
                type="date"
                required
                min={checkIn ? addDay(checkIn, 1) : minDate || undefined}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="min-w-0 text-xs font-semibold text-[#536577]">
              Adults
              <select
                value={adults}
                onChange={(e) => setAdults(Number(e.target.value))}
                className={fieldClass}
              >
                {Array.from({ length: 16 }, (_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </select>
            </label>
            <label className="min-w-0 text-xs font-semibold text-[#536577]">
              Children
              <select
                value={children}
                onChange={(e) => changeChildren(Number(e.target.value))}
                className={fieldClass}
              >
                {Array.from({ length: 9 }, (_, i) => (
                  <option key={i}>{i}</option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={busy || loadingMore}
              className="flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#c89d4b] px-3 text-sm font-semibold text-[#102941] transition hover:bg-[#e5bd73] disabled:opacity-60 sm:col-span-2 xl:col-span-1"
              style={{ fontSize: 13, fontWeight: 700 }}
            >
              <Search size={17} className="shrink-0" />
              {busy ? "Searching…" : "Search Hotels"}
            </button>
          </div>
          {children > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf0f3] pt-4 sm:grid-cols-4 lg:grid-cols-8">
              {ages.map((age, i) => (
                <label key={i} className="text-xs font-medium text-[#536577]">
                  Child {i + 1} age
                  <select
                    value={age}
                    onChange={(e) =>
                      setAges((a) =>
                        a.map((v, k) => (k === i ? Number(e.target.value) : v)),
                      )
                    }
                    className={fieldClass}
                  >
                    {Array.from({ length: 18 }, (_, n) => (
                      <option key={n} value={n}>
                        {n} yrs
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </form>
        <section ref={resultRef} className="mt-8 scroll-mt-24">
          {!stay && !busy && (
            <div className="rounded-xl border border-[#dfe6ed] bg-white px-6 py-14 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#fff5df] text-[#aa8039]">
                <Building2 size={27} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">
                Search hotels by destination
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Choose your dates and guests to compare available hotel rates.
              </p>
            </div>
          )}
          {busy && (
            <div role="status" className="space-y-4">
              <p className="text-sm font-semibold text-[#536577]">
                Searching hotel options…
              </p>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-52 animate-pulse rounded-xl bg-slate-200"
                />
              ))}
            </div>
          )}
          {stay && !busy && (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-tight">
                    Hotels in {stay.q.replace(/^hotels?\s+in\s+/i, "")}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-[#687a89]">
                    <CalendarDays size={15} className="text-[#b28a3f]" />
                    {formatDate(stay.check_in_date)} –{" "}
                    {formatDate(stay.check_out_date)} · {nights(stay)} night
                    {nights(stay) > 1 ? "s" : ""} · {filtered.length} of{" "}
                    {hotels.length} loaded
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={showFilters}
                    onClick={() => setShowFilters((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#dfe6eb] bg-white px-3 py-2.5 text-xs font-semibold lg:hidden"
                  >
                    <Filter size={15} /> Filters
                  </button>
                  <select
                    aria-label="Sort hotel results"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="rounded-lg border border-[#dfe6eb] bg-white px-3 py-2.5 text-xs font-semibold"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price_low">Price: Low to high</option>
                    <option value="price_high">Price: High to low</option>
                    <option value="rating">Guest rating</option>
                  </select>
                </div>
              </div>
              <div className="grid items-start gap-5 lg:grid-cols-[235px_minmax(0,1fr)]">
                <aside
                  className={`rounded-xl border border-[#e0e7ed] bg-white p-5 lg:sticky lg:top-24 lg:block ${showFilters ? "block" : "hidden"}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Filters</h3>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="text-xs font-semibold text-[#9a722e]"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="mt-5 border-t border-[#edf0f3] pt-5">
                    <label className="text-sm font-semibold">
                      Max. price per night (₹)
                      <input
                        min={0}
                        type="number"
                        placeholder="Any price"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        className={fieldClass}
                      />
                    </label>
                  </div>
                  <div className="mt-5 border-t border-[#edf0f3] pt-5">
                    <h4 className="mb-3 text-sm font-semibold">Hotel class</h4>
                    <div className="space-y-3">
                      {[5, 4, 3, 2, 1].map((n) => (
                        <label
                          key={n}
                          className="flex items-center gap-2 text-sm text-[#536577]"
                        >
                          <input
                            type="checkbox"
                            checked={stars.includes(n)}
                            onChange={() =>
                              setStars((v) =>
                                v.includes(n)
                                  ? v.filter((x) => x !== n)
                                  : [...v, n],
                              )
                            }
                            className="accent-[#b58a40]"
                          />
                          <Stars count={n} />
                          <span>{n} star</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 border-t border-[#edf0f3] pt-5">
                    <h4 className="mb-3 text-sm font-semibold">Guest rating</h4>
                    <div className="space-y-3">
                      {[
                        ["all", "Any rating"],
                        ["4.5", "4.5 and above"],
                        ["4", "4 and above"],
                        ["3.5", "3.5 and above"],
                      ].map(([v, l]) => (
                        <label
                          key={v}
                          className="flex items-center gap-2 text-sm text-[#536577]"
                        >
                          <input
                            type="radio"
                            name="guest-rating"
                            checked={minRating === v}
                            onChange={() => setMinRating(v)}
                            className="accent-[#b58a40]"
                          />
                          {l}
                        </label>
                      ))}
                    </div>
                  </div>
                  {amenityOptions.length > 0 && (
                    <div className="mt-5 border-t border-[#edf0f3] pt-5">
                      <h4 className="mb-3 text-sm font-semibold">
                        Popular amenities
                      </h4>
                      <div className="space-y-3">
                        {amenityOptions.map((a) => (
                          <label
                            key={a}
                            className="flex items-center gap-2 text-sm leading-5 text-[#536577]"
                          >
                            <input
                              type="checkbox"
                              checked={amenities.includes(a)}
                              onChange={() =>
                                setAmenities((v) =>
                                  v.includes(a)
                                    ? v.filter((x) => x !== a)
                                    : [...v, a],
                                )
                              }
                              className="accent-[#b58a40]"
                            />
                            {a}
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                  <p className="mt-5 text-[11px] leading-5 text-slate-500">
                    Filters apply to loaded hotels.
                  </p>
                </aside>
                <div className="min-w-0 space-y-4">
                  {filtered.length ? (
                    filtered.map((h, i) => (
                      <HotelCard
                        key={(h.property_token || h.hotel_name) + "-" + i}
                        hotel={h}
                        stay={stay}
                        onDetails={() => setSelected(h)}
                      />
                    ))
                  ) : (
                    <div className="rounded-xl border border-[#dfe6ed] bg-white p-10 text-center">
                      <h3 className="font-semibold">No matching hotels</h3>
                      <p className="mt-2 text-sm text-slate-500">
                        Try different dates or filters.
                      </p>
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="mt-4 rounded-lg border px-4 py-2 text-sm font-semibold"
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                  {nextPage && (
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={loadMore}
                      className="mx-auto block rounded-lg border border-[#d4bd89] bg-white px-6 py-3 text-sm font-semibold transition hover:bg-[#fff8e9] disabled:opacity-60"
                    >
                      {loadingMore ? "Loading…" : "Load more hotels"}
                    </button>
                  )}
                  {error && !busy && (
                    <p
                      role="alert"
                      className="text-center text-sm text-red-700"
                    >
                      {error}
                    </p>
                  )}
                  <p className="text-xs leading-5 text-slate-500">
                    Online search rates are indicative and may change. Please
                    confirm your final room tariff and availability with our
                    travel team.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
      {selected && stay && (
        <HotelDetails
          key={selected.property_token || selected.hotel_name}
          initial={selected}
          stay={stay}
          onClose={() => setSelected(null)}
          phone={phone}
          call={call}
        />
      )}
    </main>
  );
}
