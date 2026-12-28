"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Autoplay } from "swiper/modules";
import {
  ArrowRight,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Route as RouteIcon,
} from "lucide-react";
import "swiper/css";
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
const ROUTES_API = `${API_URL}/api/public/taxi-routes/popular`;
const IMAGE_URL = `${API_URL}/uploads/taxi-routes`;
type TaxiRoute = {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  trip_type_id: number;
  trip_type_name: string | null;
  pickup_city_name: string | null;
  drop_city_name: string | null;
  distance_km: number | string | null;
  duration_minutes: number | null;
  image: string | null;
  sort_order: number;
  is_active: number;
};
function formatDuration(minutes: number | null) {
  if (!minutes || !Number.isFinite(Number(minutes)) || minutes <= 0) return "";

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return [hours > 0 ? `${hours}h` : "", mins > 0 ? `${mins}m` : ""]
    .filter(Boolean)
    .join(" ");
}
function getImageUrl(image: string) {
  return `${IMAGE_URL}/${encodeURIComponent(image)}`;
}
function RouteCard({ route }: { route: TaxiRoute }) {
  const [imageError, setImageError] = useState(false);
  const duration = formatDuration(route.duration_minutes);
  const distance = Number(route.distance_km);
  const hasDistance = Number.isFinite(distance) && distance > 0;

  return (
    <article className="popular-route-card group flex h-full flex-col overflow-hidden rounded-2xl border bg-white">
      {/* Destination photograph */}
      <div className="popular-route-photo relative aspect-[16/10] overflow-hidden bg-[#edf1f4]">
        {route.image && !imageError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={getImageUrl(route.image)}
            alt={route.name}
            loading="lazy"
            onError={() => setImageError(true)}
            className="popular-route-img block h-full w-full object-cover"
          />
        ) : (
          <div className="popular-route-placeholder flex h-full w-full items-center justify-center">
            <div className="flex h-[70px] w-[70px] items-center justify-center rounded-full border border-white/30 bg-white/10 text-[#f7d391]">
              <CarFront size={35} strokeWidth={1.4} aria-hidden="true" />
            </div>
            <span className="sr-only">Route photo unavailable</span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="popular-route-image-shade pointer-events-none absolute inset-0"
        />
        <span className="popular-route-badge absolute left-3 top-3 inline-flex max-w-[90%] items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white">
          <CarFront
            size={13}
            className="shrink-0 text-[#f4cd81]"
            aria-hidden="true"
          />
          <span className="truncate">{route.trip_type_name || "Taxi"}</span>
        </span>
      </div>

      {/* Compact card content */}
      <div className="popular-route-body flex flex-1 flex-col px-4 pb-4 pt-4 sm:px-[18px] sm:pb-[18px]">
        <h3 className="text-[17px] font-bold leading-snug tracking-[-0.025em] text-[#102941] sm:text-[18px]">
          {route.name}
        </h3>

        {route.short_description?.trim() && (
          <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-[#586879]">
            {route.short_description}
          </p>
        )}

        <div className="mt-auto pt-3">
          <div className="popular-route-metrics flex min-h-10 flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-[#243c50]">
            {hasDistance && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="popular-route-metric-icon">
                  <RouteIcon size={14} strokeWidth={1.8} aria-hidden="true" />
                </span>
                {distance} km
              </span>
            )}
            {duration && (
              <span className="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="popular-route-metric-icon">
                  <Clock3 size={14} strokeWidth={1.8} aria-hidden="true" />
                </span>
                {duration}
              </span>
            )}
            {!hasDistance && !duration && (
              <span className="text-slate-500">Enquire for trip details</span>
            )}
          </div>

          <div className="mt-3">
            <Link
              href={`/cabs/${encodeURIComponent(route.slug)}`}
              className="popular-route-cta group/button relative isolate inline-flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-lg px-3 text-[13px] font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b98534]"
              aria-label={`View cabs for ${route.name}`}
            >
              View Cabs
              <ArrowRight
                size={14}
                className="text-[#f5d28a] transition-transform group-hover/button:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
function RouteSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-[#e2e7eb] bg-white">
      <div className="aspect-[16/10] bg-slate-200" />
      <div className="space-y-3 p-4">
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-9 rounded bg-slate-100" />
        <div className="flex justify-between">
          <div className="h-4 w-16 rounded bg-slate-200" />
          <div className="h-4 w-12 rounded bg-slate-200" />
        </div>
        <div className="border-t border-slate-100 pt-3">
          <div className="h-10 rounded-md bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
export default function PopularRoutes() {
  const swiperRef = useRef<SwiperInstance | null>(null);

  const [routes, setRoutes] = useState<TaxiRoute[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [snapIndex, setSnapIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(1);

  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [isLocked, setIsLocked] = useState(true);

  // ====================================
  // FETCH ROUTES
  // ====================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRoutes() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(ROUTES_API, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          const message =
            typeof data?.message === "string"
              ? data.message
              : response.statusText;
          throw new Error(
            `HTTP ${response.status}${message ? ": " + message : ""}`,
          );
        }

        if (!data?.success || !Array.isArray(data.routes)) {
          throw new Error("Invalid route response");
        }

        if (controller.signal.aborted) return;

        setRoutes(
          data.routes
            .filter((route: TaxiRoute) => Number(route.is_active) === 1)
            .sort(
              (a: TaxiRoute, b: TaxiRoute) =>
                Number(a.sort_order) - Number(b.sort_order) || b.id - a.id,
            ),
        );
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : "Unable to load routes";
        console.warn("Popular Routes API:", ROUTES_API, message);
        setError(message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void fetchRoutes();
    return () => controller.abort();
  }, [attempt]);

  // ====================================
  // SWIPER NAVIGATION STATE
  // ====================================

  function updateNavigation(swiper: SwiperInstance) {
    setIsBeginning(swiper.isBeginning);
    setIsEnd(swiper.isEnd);
    setIsLocked(swiper.isLocked);
    setSnapIndex(swiper.snapIndex ?? 0);
    setSnapCount(swiper.snapGrid?.length || 1);
  }

  if (!loading && !error && routes.length === 0) {
    return null;
  }

  return (
    <section
      id="popular-routes"
      aria-labelledby="popular-routes-title"
      className="popular-routes-section relative isolate w-full py-4 md:py-10"
    >
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* SECTION HEADING */}

        <div className="mb-6 text-center md:mb-8">
          <h2
            id="popular-routes-title"
            className="mt-2 text-[27px] font-bold leading-tight tracking-[-0.04em] text-[#102941] md:text-[36px]"
          >
            Popular Taxi <span className="text-[#9b6c25]">Routes</span>
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-5 text-slate-500 md:text-[14px]">
            Discover your next destination with comfortable cab journeys.
          </p>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className={
                  index === 0
                    ? "block"
                    : index === 1
                      ? "hidden sm:block"
                      : index === 2
                        ? "hidden lg:block"
                        : "hidden xl:block"
                }
              >
                <RouteSkeleton />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center"
          >
            <p className="text-sm font-semibold text-[#102941]">
              Popular routes are temporarily unavailable.
            </p>
            {process.env.NODE_ENV !== "production" && (
              <div className="mt-2 break-all text-xs text-slate-500">
                <p>{error}</p>
                <p>{ROUTES_API}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
              className="mt-4 rounded-lg bg-[#102941] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203e55]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* ROUTES SWIPER */}

            <Swiper
              modules={[Autoplay]}
              autoplay={{
                delay: 3500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
                stopOnLastSlide: false,
              }}
              onSwiper={(swiper) => {
                swiperRef.current = swiper;
                updateNavigation(swiper);
              }}
              onSlideChange={updateNavigation}
              onSnapIndexChange={updateNavigation}
              onSnapGridLengthChange={updateNavigation}
              onUpdate={updateNavigation}
              onResize={updateNavigation}
              onLock={updateNavigation}
              onUnlock={updateNavigation}
              slidesPerView={1.15}
              spaceBetween={14}
              speed={500}
              grabCursor
              watchOverflow
              breakpoints={{
                480: {
                  slidesPerView: 1.5,
                  spaceBetween: 14,
                },
                640: {
                  slidesPerView: 2,
                  spaceBetween: 16,
                },
                1024: {
                  slidesPerView: 3,
                  spaceBetween: 20,
                },
                1280: {
                  slidesPerView: 4,
                  spaceBetween: 20,
                },
              }}
              className="popular-routes-swiper !px-2 !pt-2 !pb-7"
            >
              {routes.map((route) => (
                <SwiperSlide key={route.id} className="!h-auto">
                  <RouteCard route={route} />
                </SwiperSlide>
              ))}
            </Swiper>

            {/* NAVIGATION BUTTONS */}
          </>
        )}
      </div>
    </section>
  );
}
