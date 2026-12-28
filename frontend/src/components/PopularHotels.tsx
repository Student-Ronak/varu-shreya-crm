"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay } from "swiper/modules";
import { ArrowUpRight, Building2, Check, MapPin, Star } from "lucide-react";
import "swiper/css";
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
          size={14}
          fill="#d5a127"
          stroke="#d5a127"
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
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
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
function HotelCard({ hotel }: { hotel: Hotel }) {
  const price = priceOf(hotel.starting_price);
  const href = `/hotels?hotel=${encodeURIComponent(hotel.slug)}`;
  const amenities = hotel.amenities || [];
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#dce3e9] bg-white transition-colors hover:border-[#c5a057]">
      <Link
        href={href}
        aria-label={`View ${hotel.hotel_name}`}
        className="relative block overflow-hidden"
      >
        <HotelPhoto
          key={hotel.cover_image || "empty"}
          hotel={hotel}
          className="aspect-[16/10] w-full"
        />
        <span className="absolute left-3 top-3 rounded-md bg-[#102c47] px-3 py-1.5 text-[11px] font-semibold text-white">
          {categoryLabel(hotel.hotel_category)}
        </span>
        {Number(hotel.star_rating) > 0 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-md bg-white px-2.5 py-2 text-[10px] font-semibold text-[#102c47]">
            <Stars rating={hotel.star_rating} />
            <span className="whitespace-nowrap">{hotel.star_rating} Star</span>
          </div>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4 sm:p-4.5">
        <Link href={href} className="block">
          <h3
            title={hotel.hotel_name}
            className="line-clamp-2 text-[18px] font-bold leading-[24px] tracking-tight text-[#102c47] group-hover:text-[#9c7425]"
          >
            {hotel.hotel_name}
          </h3>
        </Link>
        {locationOf(hotel) && (
          <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-[18px] text-[#596b7e]">
            <MapPin size={15} className="mt-0.5 shrink-0 text-[#af852b]" />
            <span className="line-clamp-1">{locationOf(hotel)}</span>
          </p>
        )}
        {amenities.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {amenities.slice(0, 3).map((a) => (
              <span
                key={a.id}
                className="inline-flex min-w-0 items-center gap-1 rounded-md border border-[#e9edf1] bg-[#f8fafb] px-2 py-1.5 text-[11px] font-medium text-[#40566a]"
              >
                <Check
                  size={12}
                  className="shrink-0 text-[#a97d23]"
                  aria-hidden="true"
                />
                {a.amenity_name}
              </span>
            ))}
            {amenities.length > 3 && (
              <span className="self-center text-[11px] text-slate-500">
                +{amenities.length - 3} more
              </span>
            )}
          </div>
        )}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#e9edf1] pt-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                {price === null ? "Room tariff" : "Starting from"}
              </p>
              <p className="mt-1 font-bold leading-tight text-[#102c47]">
                <span className="text-[25px] tracking-tight">
                  {price === null ? "On request" : rupees(price)}
                </span>
                {price !== null && (
                  <span className="ml-1.5 text-[12px] font-normal text-slate-500">
                    / night
                  </span>
                )}
              </p>
            </div>
            <Link
              href={href}
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-md bg-[#102c47] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[#204967] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c5a057] sm:flex-none"
            >
              View Hotel <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function PopularHotels() {
  const { hotels, loading, error, retry } = useHotels(true);
  const [city, setCity] = useState("all");
  const cities = useMemo(() => {
    const values = new Map<string, string>();
    hotels.forEach((h) => {
      if (h.city_name) values.set(String(h.city_id), h.city_name);
    });
    return [...values].sort((a, b) => a[1].localeCompare(b[1]));
  }, [hotels]);

  const activeCity =
    city === "all" || cities.some(([id]) => id === city) ? city : "all";
  const visible =
    activeCity === "all"
      ? hotels
      : hotels.filter((h) => String(h.city_id) === activeCity);
  const count = visible.length;
  // Desktop cards retain col-4 width (one third). Center insufficient slides.

  return (
    <section
      id="hotels"
      aria-labelledby="popular-hotels-heading"
      className="w-full bg-white py-7 md:py-10"
    >
      <div className="container-xl">
        <div className="text-center">
          <h2
            id="popular-hotels-heading"
            className="text-[25px] font-bold leading-tight tracking-tight text-[#102c47] md:text-[31px]"
          >
            Popular <span className="text-[#b78b2d]">Hotels &amp; Stays</span>
          </h2>
          <p className="mt-2 text-[13px] leading-5 text-[#61748a]">
            Find a comfortable stay for your next journey.
          </p>
        </div>

        {hotels.length > 0 && (
          <div
            className="mt-5 overflow-x-auto pb-2"
            aria-label="Hotel city filters"
          >
            <div className="mx-auto flex w-max max-w-none items-center gap-2">
              {[["all", "All Hotels"], ...cities].map(([id, label]) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={activeCity === id}
                  onClick={() => setCity(id)}
                  className={`shrink-0 whitespace-nowrap rounded-md border px-4 py-2.5 text-[12px] font-semibold transition-colors ${activeCity === id ? "border-[#e2b12c] bg-[#f4c344] text-[#102c47]" : "border-[#dce3e9] bg-white text-[#31465a] hover:border-[#c7a35e]"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div
            aria-busy="true"
            className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-[365px] animate-pulse rounded-xl border border-slate-200 bg-slate-50 motion-reduce:animate-none"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-600"
          >
            Unable to load hotels.{" "}
            <button
              type="button"
              onClick={retry}
              className="ml-2 font-semibold text-[#102c47] underline"
            >
              Try again
            </button>
          </div>
        ) : count === 0 ? (
          <p className="mt-5 rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
            No featured hotels available.
          </p>
        ) : (
          <div className="mt-4">
            <Swiper
              key={`${activeCity}-${count}`}
              modules={[Autoplay, A11y]}
              slidesPerView={1.1}
              centerInsufficientSlides
              spaceBetween={14}
              rewind
              watchOverflow
              speed={600}
              autoplay={
                count > 1
                  ? {
                      delay: 3500,
                      disableOnInteraction: false,
                      pauseOnMouseEnter: true,
                    }
                  : false
              }
              breakpoints={{
                480: { slidesPerView: 1.5, spaceBetween: 15 },
                640: { slidesPerView: 2, spaceBetween: 16 },
                1024: { slidesPerView: 3, spaceBetween: 20 },
              }}
              className="!pb-1"
              aria-label="Popular hotels"
            >
              {visible.map((hotel) => (
                <SwiperSlide key={hotel.id} className="!h-auto">
                  <HotelCard hotel={hotel} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        )}
        <div className="mt-5 text-center">
          <Link
            href="/hotels"
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[#c9a65e] bg-white px-5 text-[12px] font-semibold text-[#102c47] transition-colors hover:bg-[#fff6e3]"
          >
            View All Hotels <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
