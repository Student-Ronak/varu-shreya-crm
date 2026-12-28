"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay } from "swiper/modules";
import {
  ArrowUpRight,
  ChevronRight,
  Search,
  X,
  CarFront,
  Luggage,
  MapPin,
  MessageCircle,
  Snowflake,
  Users,
  Wind,
} from "lucide-react";
import "swiper/css";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const rawPhone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /\D/g,
  "",
);
const normalizedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
const whatsapp = /^[1-9]\d{7,14}$/.test(normalizedPhone) ? normalizedPhone : "";

export type TaxiRoute = {
  listing_id: number;
  route_id: number;
  route_name: string;
  route_slug: string;
  distance_km: number | string | null;
  effective_price: number | string | null;
  multiple_options: boolean;
  route_cab_count?: number;
};

export type Taxi = {
  id: number;
  slug: string | null;
  car_name: string;
  car_model: string | null;
  cab_type_id: number;
  cab_type_name: string | null;
  seating_capacity: number;
  luggage_capacity: number;
  ac_type: "ac" | "non_ac";
  image: string | null;
  car_description: string | null;
  details_key: string;
  route_count: number;
  routes: TaxiRoute[];
};

function imageUrl(image: string | null) {
  if (!image) return "";
  if (/^https?:\/\//i.test(image)) return image;
  return `${API_BASE}/uploads/taxi-listings/${encodeURIComponent(image)}`;
}

export function TaxiPhoto({ taxi }: { taxi: Taxi }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(taxi.image);
  return (
    <div className="relative flex h-[178px] items-center justify-center overflow-hidden bg-white px-3 pt-8 pb-3 sm:h-[186px]">
      <span className="absolute left-3 top-3 z-10 rounded-md bg-[#fff3d9] px-3 py-1.5 text-[11px] font-semibold text-[#946817]">
        {taxi.cab_type_name || "Cab"}
      </span>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={taxi.car_name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.035]"
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-slate-400">
          <CarFront size={52} strokeWidth={1.2} aria-hidden="true" />
          <span className="text-xs">Image unavailable</span>
        </div>
      )}
    </div>
  );
}

export function routeHref(route: TaxiRoute) {
  return `/cabs/${encodeURIComponent(route.route_slug)}`;
}

export function fareText(route: TaxiRoute) {
  if (
    route.effective_price == null ||
    !Number.isFinite(Number(route.effective_price))
  )
    return "On request";
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(route.effective_price));
  return route.multiple_options ? `From ${amount}` : amount;
}

export function taxiEnquiryUrl(taxi: Taxi, route?: TaxiRoute) {
  const message = `Hello Varu Shreya, I would like to enquire about ${taxi.car_name}${route ? ` for ${route.route_name}` : ""}. Please share availability and total fare.`;
  const enquiryParams = new URLSearchParams({
    listing: String(route?.listing_id ?? taxi.id),
  });
  if (route?.route_slug) enquiryParams.set("route", route.route_slug);
  return whatsapp
    ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
    : `/contact?${enquiryParams.toString()}`;
}

function RouteRow({
  route,
  showCount = false,
}: {
  route: TaxiRoute;
  showCount?: boolean;
}) {
  return (
    <Link
      href={routeHref(route)}
      className="group/route flex items-center gap-2 rounded-md border border-[#e8edf1] bg-[#fafbfd] px-2.5 py-2.5 transition-colors hover:border-[#d4b16a] hover:bg-[#fffaf0]"
    >
      <MapPin size={14} className="shrink-0 text-[#b88a2e]" />
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-medium leading-4 text-[#31465a] group-hover/route:text-[#996c21]">
          {route.route_name}
        </p>
        {showCount && typeof route.route_cab_count === "number" && (
          <p className="mt-0.5 text-[11px] text-slate-500">
            {route.route_cab_count} cab{" "}
            {route.route_cab_count === 1 ? "option" : "options"}
          </p>
        )}
      </div>
      <span className="shrink-0 whitespace-nowrap text-[12px] font-bold text-[#102941]">
        {fareText(route)}
      </span>
      <ChevronRight size={13} className="shrink-0 text-[#b88a2e]" />
    </Link>
  );
}

function TaxiCard({ taxi }: { taxi: Taxi }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const routes = taxi.routes || [];
  const singleRoute = routes.length === 1 ? routes[0] : undefined;
  const enquiryUrl = taxiEnquiryUrl(taxi, singleRoute);
  const AirIcon = taxi.ac_type === "ac" ? Snowflake : Wind;
  const specs = [
    { icon: Users, label: `${taxi.seating_capacity} Seats` },
    { icon: Luggage, label: `${taxi.luggage_capacity} Bags` },
    { icon: AirIcon, label: taxi.ac_type === "ac" ? "AC" : "Non AC" },
  ];

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[13px] border border-[#dce3e9] bg-white transition-colors hover:border-[#c7a35e]">
      <TaxiPhoto key={taxi.image || "no-image"} taxi={taxi} />
      <div className="flex flex-1 flex-col border-t border-[#edf0f3] p-3.5">
        <h3 className="text-[16px] font-bold leading-6 text-[#102941]">
          {taxi.car_name}
        </h3>
        {taxi.car_model && taxi.car_model !== taxi.car_name && (
          <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
            {taxi.car_model}
          </p>
        )}

        <div className="mt-3 grid grid-cols-3 divide-x divide-[#e6ebf0] rounded-lg bg-[#f7f9fb] py-2.5">
          {specs.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex min-w-0 flex-col items-center gap-1 px-1 text-center"
            >
              <Icon
                size={17}
                strokeWidth={1.8}
                className="text-[#b88a2e]"
                aria-hidden="true"
              />
              <span className="text-[12px] font-medium text-[#31465a]">
                {label}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3 flex-1 border-t border-[#edf0f3] pt-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h4 className="text-[12px] font-bold text-[#102941]">
              Available Routes
            </h4>
            <span className="text-[11px] text-slate-500">
              {routes.length} {routes.length === 1 ? "route" : "routes"}
            </span>
          </div>
          <div className="space-y-1.5">
            {routes.slice(0, 3).map((route) => (
              <RouteRow key={route.route_id} route={route} />
            ))}
          </div>
          {routes.length > 3 && (
            <button
              type="button"
              onClick={() => dialogRef.current?.showModal()}
              className="mt-2 text-[11px] font-semibold text-[#9b7128] hover:underline"
            >
              + {routes.length - 3} More Routes
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2  pt-3">
          {singleRoute ? (
            <Link
              href={routeHref(singleRoute)}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-[#cbd7e2] px-1.5 text-center text-[11px] font-semibold text-[#102941] hover:border-[#b88a2e] hover:bg-[#fffaf0]"
            >
              View Route Cabs <ArrowUpRight size={13} className="shrink-0" />
            </Link>
          ) : (
            <button
              type="button"
              disabled={!routes.length}
              onClick={() => dialogRef.current?.showModal()}
              className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md border border-[#cbd7e2] px-1.5 text-center text-[11px] font-semibold text-[#102941] hover:border-[#b88a2e] hover:bg-[#fffaf0] disabled:opacity-50"
            >
              View All Routes <ArrowUpRight size={13} className="shrink-0" />
            </button>
          )}
          <a
            href={enquiryUrl}
            target={whatsapp ? "_blank" : undefined}
            rel={whatsapp ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-md bg-[#102c47] px-1.5 text-center text-[11px] font-semibold text-white hover:bg-[#1f4968]"
          >
            <MessageCircle size={13} className="shrink-0" /> Enquire Now
          </a>
        </div>
      </div>
      <dialog
        ref={dialogRef}
        className="m-auto max-h-[85dvh] w-[calc(100%-32px)] max-w-[490px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-0 text-[#102941] backdrop:bg-[#102941]/60"
        aria-label={`Available routes for ${taxi.car_name}`}
      >
        <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-slate-100 bg-white p-4">
          <div>
            <h3 className="text-[18px] font-bold">{taxi.car_name}</h3>
            <p className="mt-1 text-[12px] text-slate-500">
              Choose a route to see all available cabs.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close routes"
            onClick={() => dialogRef.current?.close()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-2 p-4">
          {routes.map((route) => (
            <RouteRow key={route.route_id} route={route} showCount />
          ))}
        </div>
      </dialog>
    </article>
  );
}

export default function TaxiFleetSection({ all = false }: { all?: boolean }) {
  const [taxis, setTaxis] = useState<Taxi[]>([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        setLoading(true);
        setError(false);
        const response = await fetch(
          `${API_BASE}/api/public/taxi-fleet${all ? "?all=1" : ""}`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Unable to fetch taxis");
        const result = await response.json();
        if (!result.success || !Array.isArray(result.listings)) {
          throw new Error("Invalid taxi response");
        }
        if (!controller.signal.aborted) setTaxis(result.listings);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry, all]);

  const categories = useMemo(() => {
    const values = new Map<string, string>();
    taxis.forEach((taxi) => {
      const key = String(taxi.cab_type_id);
      if (taxi.cab_type_name) values.set(key, taxi.cab_type_name);
    });
    return [
      { id: "all", name: "All Cabs" },
      ...Array.from(values, ([id, name]) => ({ id, name })),
    ];
  }, [taxis]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return taxis.filter((taxi) => {
      const matchesCategory =
        category === "all" || String(taxi.cab_type_id) === category;
      const haystack = [
        taxi.car_name,
        taxi.car_model,
        taxi.cab_type_name,
        ...taxi.routes.map((route) => route.route_name),
      ]
        .join(" ")
        .toLowerCase();
      return matchesCategory && (!query || haystack.includes(query));
    });
  }, [category, taxis, search]);

  return (
    <section
      id="taxi-fleet"
      aria-labelledby="taxi-fleet-heading"
      className="w-full overflow-hidden bg-white py-6 md:py-9"
    >
      <div className="container-xl">
        <div className="text-center">
          <h2
            id="taxi-fleet-heading"
            className="text-[25px] font-bold leading-tight tracking-tight text-[#102941] md:text-[31px]"
          >
            {all ? "Explore All Cabs" : "Our Premium Taxi Fleet"}
          </h2>
          <p className="mt-2 text-[13px] leading-6 text-slate-500">
            Choose the right cab for your journey.
          </p>
        </div>

        {all && (
          <div className="relative mx-auto mt-5 max-w-[420px]">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              aria-label="Search cabs or routes"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search cabs or routes"
              className="h-11 w-full rounded-lg border border-[#dce3e9] bg-white pl-10 pr-4 text-sm text-[#102941] outline-none focus:border-[#b88a2e]"
            />
          </div>
        )}

        {!loading && !error && taxis.length > 0 && (
          <div
            role="group"
            aria-label="Filter taxi category"
            className="mt-5 flex gap-2 overflow-x-auto pb-2 sm:justify-center"
          >
            {categories.map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={category === tab.id}
                onClick={() => setCategory(tab.id)}
                className={`shrink-0 rounded-md border px-4 py-2.5 text-[12px] font-semibold transition-colors ${category === tab.id ? "border-[#e8b22b] bg-[#f3bf42] text-[#102941]" : "border-[#dce3e9] bg-white text-[#31465a] hover:border-[#c7a35e]"}`}
              >
                {tab.name}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div
            aria-label="Loading taxis"
            aria-busy="true"
            className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-xl border border-[#dce3e9] motion-reduce:animate-none"
              >
                <div className="h-[180px] rounded-t-xl bg-slate-100" />
                <div className="space-y-4 p-4">
                  <div className="h-5 w-3/4 rounded bg-slate-100" />
                  <div className="h-12 rounded-lg bg-slate-100" />
                  <div className="h-10 rounded-lg bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-slate-200 p-8 text-center"
          >
            <p className="text-sm font-semibold text-[#102941]">
              Unable to load taxis
            </p>
            <button
              type="button"
              onClick={() => setRetry((n) => n + 1)}
              className="mt-3 rounded-md border border-[#dce3e9] px-4 py-2 text-xs font-semibold text-[#102941]"
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="mt-5 rounded-xl border border-slate-200 p-8 text-center">
            <CarFront size={28} className="mx-auto text-[#b88a2e]" />
            <p className="mt-3 text-sm text-slate-600">
              {all ? "No matching cabs found." : "No featured taxis available."}
            </p>
            <Link
              href="/#popular-routes"
              className="mt-2 inline-flex text-sm font-semibold text-[#102941] hover:underline"
            >
              Browse taxi routes
            </Link>
          </div>
        )}

        {!all && !loading && !error && visible.length > 0 && (
          <Swiper
            key={category}
            modules={[Autoplay, A11y]}
            slidesPerView={1.15}
            spaceBetween={12}
            rewind
            watchOverflow
            speed={600}
            autoplay={
              visible.length > 1
                ? {
                    delay: 3500,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            breakpoints={{
              480: { slidesPerView: 1.5, spaceBetween: 14 },
              640: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 18 },
              1280: { slidesPerView: 3, spaceBetween: 18 },
            }}
            aria-label="Featured taxi fleet"
            className="mt-4 !pb-2"
          >
            {visible.map((taxi) => (
              <SwiperSlide key={taxi.id} className="!h-auto">
                <TaxiCard taxi={taxi} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
        {all && !loading && !error && visible.length > 0 && (
          <>
            <p className="mt-4 text-[13px] font-medium text-slate-600">
              Showing {visible.length} cab options
            </p>
            <div className="mt-3 grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((taxi) => (
                <TaxiCard key={taxi.id} taxi={taxi} />
              ))}
            </div>
          </>
        )}
        {!all && (
          <div className="mt-5 text-center">
            <Link
              href="/cabs"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#c9a65e] px-6 text-[13px] font-semibold text-[#102941] transition-colors hover:bg-[#fff6e3]"
            >
              View All Cabs <ArrowUpRight size={15} />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
