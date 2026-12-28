"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  ChevronDown,
  ChevronRight,
  Clock3,
  Luggage,
  Route as RouteIcon,
  SlidersHorizontal,
  Snowflake,
  Users,
  X,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
const UPLOAD_URL = `${API_URL}/uploads/taxi-listings`;
const ROUTE_IMAGE_URL = `${API_URL}/uploads/taxi-routes`;
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
const HERO_FALLBACK =
  process.env.NEXT_PUBLIC_TAXI_HERO_IMAGE ||
  "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=85";
const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /\D/g,
  "",
);

type Amount = string | number;
type RouteInfo = {
  id: number;
  name: string;
  slug: string;
  short_description: string | null;
  image?: string | null;
  trip_type_name: string | null;
  distance_km: Amount | null;
  duration_minutes: Amount | null;
};
type Listing = {
  id: number;
  route_id: number;
  cab_type_id: number;
  cab_type_name: string | null;
  car_name: string;
  car_model: string | null;
  seating_capacity: Amount;
  luggage_capacity: Amount;
  ac_type: "ac" | "non_ac";
  car_description: string | null;
  image: string | null;
  regular_price: Amount;
  offer_price: Amount | null;
  effective_price: Amount;
  taxes_charges: Amount;
  included_km: Amount | null;
  extra_km_charge: Amount | null;
  driver_allowance: Amount;
  toll_included: Amount | boolean;
  parking_included: Amount | boolean;
  night_charge: Amount;
};
type Sort = "recommended" | "price-asc" | "price-desc" | "seats-desc";
type ResponseData = { route: RouteInfo; listings: Listing[] };

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
function money(value: Amount) {
  return currency.format(Number(value));
}
function fare(cab: Listing) {
  return Number(cab.effective_price);
}
function cabType(cab: Listing) {
  return cab.cab_type_name || "Other cab type";
}
function included(value: Amount | boolean) {
  return value === true || Number(value) === 1;
}
function duration(value: Amount | null) {
  if (value == null || !Number.isFinite(Number(value)) || Number(value) <= 0)
    return "";
  const mins = Math.round(Number(value));
  return [
    Math.floor(mins / 60) ? `${Math.floor(mins / 60)}h` : "",
    mins % 60 ? `${mins % 60}m` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
function toggle<T>(values: T[], value: T) {
  return values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
}

function RouteHero({ route }: { route: RouteInfo }) {
  const photo = route.image
    ? `${ROUTE_IMAGE_URL}/${encodeURIComponent(route.image)}`
    : HERO_FALLBACK;
  const [image, setImage] = useState(photo);

  return (
    <section className="vs-taxi-hero relative flex min-h-[225px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[250px]">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
          onError={() =>
            setImage((current) =>
              current === HERO_FALLBACK ? "" : HERO_FALLBACK,
            )
          }
        />
      )}
      <div className="absolute inset-0 bg-[#071b31]/70" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[850px] px-5 py-8 text-center">
        {route.trip_type_name && (
          <span className="inline-flex items-center gap-2 rounded-full border border-[#eec66d]/60 bg-[#d7a133]/15 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#ffd077]">
            <CarFront size={13} /> {route.trip_type_name}
          </span>
        )}
        <h1 className="font-display mt-3 text-[30px] font-bold leading-tight text-white sm:text-[38px]">
          {route.name}
        </h1>
        {route.short_description && (
          <p className="mx-auto mt-2 max-w-[600px] text-[13px] leading-6 text-white/85">
            {route.short_description}
          </p>
        )}
        <nav
          aria-label="Breadcrumb"
          className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[12px] text-white/80"
        >
          <Link href="/" className="hover:text-[#f4c778]">
            Home
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link href="/#popular-routes" className="hover:text-[#f4c778]">
            Cabs
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span aria-current="page" className="font-semibold text-white">
            {route.name}
          </span>
        </nav>
      </div>
    </section>
  );
}

function CabCard({ cab, route }: { cab: Listing; route: RouteInfo }) {
  const { details } = useWebsiteDetails();

  const rawPhone = (details?.phone1 || "").replace(/\D/g, "");

  const normalizedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

  const WHATSAPP = /^[1-9]\d{7,14}$/.test(normalizedPhone)
    ? normalizedPhone
    : "";

  const [imageFailed, setImageFailed] = useState(false);
  const price = fare(cab);
  const regular = Number(cab.regular_price);

  const discount =
    regular > 0 && price < regular
      ? Math.round(((regular - price) / regular) * 100)
      : 0;

  const message = `Hello Varu Shreya, I would like to enquire about ${cab.car_name} (${cab.car_model || cabType(cab)}) for ${route.name}. Listed base fare: ${money(price)}. Please confirm availability and total charges. Listing ID: ${cab.id}.`;

  const contactUrl = `/contact?route=${encodeURIComponent(route.slug)}&listing=${cab.id}`;

  const enquiry = WHATSAPP
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`
    : contactUrl;

  return (
    <article className="vs-taxi-card">
      <div className="vs-taxi-card-main">
        <div className="vs-taxi-car-image">
          {cab.image && !imageFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`${UPLOAD_URL}/${encodeURIComponent(cab.image)}`}
              alt={cab.car_name}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <CarFront
              size={66}
              strokeWidth={1.2}
              aria-label="Cab image unavailable"
            />
          )}
        </div>
        <div className="vs-taxi-car-info">
          <p className="vs-taxi-type">{cabType(cab)}</p>
          <h2>{cab.car_name}</h2>
          {cab.car_model && <p className="vs-taxi-model">{cab.car_model}</p>}
          <div className="vs-taxi-features">
            <span>
              <Users size={15} /> {cab.seating_capacity} seats
            </span>
            <span>
              <Luggage size={15} /> {cab.luggage_capacity} bags
            </span>
            <span>
              <Snowflake size={15} /> {cab.ac_type === "ac" ? "AC" : "Non-AC"}
            </span>
          </div>
          {cab.car_description && (
            <p className="vs-taxi-description">{cab.car_description}</p>
          )}
        </div>
        <div className="vs-taxi-price">
          {price < regular && (
            <div className="vs-taxi-discount">
              {discount > 0 && <span>{discount}% off</span>}
              <del>{money(cab.regular_price)}</del>
            </div>
          )}
          <strong>{money(price)}</strong>
          <small>Base fare</small>
          {Number(cab.taxes_charges) > 0 && (
            <small>+ {money(cab.taxes_charges)} taxes / charges</small>
          )}
          <a
            href={enquiry}
            {...(WHATSAPP
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="vs-taxi-enquire"
          >
            Enquire Now <ArrowRight size={15} />
          </a>
        </div>
      </div>
      <details className="vs-taxi-fare-details">
        <summary>
          <span>
            {cab.included_km != null
              ? `${Number(cab.included_km)} km included`
              : "Trip charges"}
            <span className="vs-taxi-detail-label"> · Fare details</span>
          </span>
          <ChevronDown size={17} />
        </summary>
        <dl>
          <div>
            <dt>Extra km charge</dt>
            <dd>
              {cab.extra_km_charge != null
                ? `${money(cab.extra_km_charge)}/km`
                : "On enquiry"}
            </dd>
          </div>
          <div>
            <dt>Taxes / charges</dt>
            <dd>{money(cab.taxes_charges)}</dd>
          </div>
          <div>
            <dt>Driver allowance</dt>
            <dd>{money(cab.driver_allowance)}</dd>
          </div>
          <div>
            <dt>Night charge</dt>
            <dd>{money(cab.night_charge)}</dd>
          </div>
          <div>
            <dt>Toll</dt>
            <dd>{included(cab.toll_included) ? "Included" : "Not included"}</dd>
          </div>
          <div>
            <dt>Parking</dt>
            <dd>
              {included(cab.parking_included) ? "Included" : "Not included"}
            </dd>
          </div>
        </dl>
        <p>
          Confirm applicable extras and the final payable amount before booking.
        </p>
      </details>
    </article>
  );
}

function PageLoading() {
  return (
    <main className="vs-taxi-page" aria-busy="true">
      <div className="vs-taxi-hero relative flex min-h-[225px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[250px]">
        <p className="text-sm font-medium">Finding cabs for your route…</p>
      </div>
      <div className="vs-taxi-container">
        <div className="vs-taxi-loading">Loading available cabs…</div>
      </div>
    </main>
  );
}

export default function TaxiListingsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TaxiListingsContent />
    </Suspense>
  );
}

function TaxiListingsContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [result, setResult] = useState<ResponseData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [types, setTypes] = useState<number[]>([]);
  const [seats, setSeats] = useState<number[]>([]);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState<Sort>("recommended");
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setLoading(true);
    setError("");
    setTypes([]);
    setSeats([]);
    setMin("");
    setMax("");
    setSort("recommended");
    async function load() {
      try {
        const response = await fetch(
          `${API_URL}/api/public/taxi-listings/${encodeURIComponent(slug)}`,
          {
            cache: "no-store",
            signal: controller.signal,
            headers: { Accept: "application/json" },
          },
        );
        const data = await response.json().catch(() => null);
        if (
          !response.ok ||
          !data?.success ||
          !data.route ||
          !Array.isArray(data.listings)
        ) {
          throw new Error(
            data?.message || `Unable to load cabs (HTTP ${response.status})`,
          );
        }
        if (!controller.signal.aborted)
          setResult({ route: data.route, listings: data.listings });
      } catch (err) {
        if (!controller.signal.aborted)
          setError(err instanceof Error ? err.message : "Unable to load cabs");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [slug, attempt]);

  const listings = useMemo(() => result?.listings || [], [result]);
  const cabTypes = useMemo(() => {
    const options = new Map<number, { name: string; count: number }>();
    listings.forEach((cab) => {
      const key = Number(cab.cab_type_id);
      const old = options.get(key);
      options.set(key, { name: cabType(cab), count: (old?.count || 0) + 1 });
    });
    return [...options.entries()].sort((a, b) =>
      a[1].name.localeCompare(b[1].name),
    );
  }, [listings]);
  const seatOptions = useMemo(() => {
    const counts = new Map<number, number>();
    listings.forEach((cab) => {
      const n = Number(cab.seating_capacity);
      if (Number.isFinite(n) && n > 0) counts.set(n, (counts.get(n) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => a[0] - b[0]);
  }, [listings]);
  const minValue = min === "" ? 0 : Number(min);
  const maxValue = max === "" ? Infinity : Number(max);
  const invalidPrice =
    !Number.isFinite(minValue) ||
    minValue < 0 ||
    (max !== "" && (!Number.isFinite(maxValue) || maxValue < minValue));
  const filtered = useMemo(() => {
    const matching = listings.filter(
      (cab) =>
        (!types.length || types.includes(Number(cab.cab_type_id))) &&
        (!seats.length || seats.includes(Number(cab.seating_capacity))) &&
        (invalidPrice || (fare(cab) >= minValue && fare(cab) <= maxValue)),
    );
    if (sort === "price-asc") matching.sort((a, b) => fare(a) - fare(b));
    if (sort === "price-desc") matching.sort((a, b) => fare(b) - fare(a));
    if (sort === "seats-desc")
      matching.sort(
        (a, b) => Number(b.seating_capacity) - Number(a.seating_capacity),
      );
    return matching;
  }, [listings, types, seats, minValue, maxValue, invalidPrice, sort]);
  const filterCount =
    types.length + seats.length + (min !== "" || max !== "" ? 1 : 0);
  function clearFilters() {
    setTypes([]);
    setSeats([]);
    setMin("");
    setMax("");
  }

  if (loading) return <PageLoading />;
  if (error || !result)
    return (
      <main className="vs-taxi-page">
        <div className="vs-taxi-container vs-taxi-empty">
          <Link href="/#popular-routes" className="vs-taxi-back">
            <ArrowLeft size={16} /> All routes
          </Link>
          <h1>Unable to load this route</h1>
          <p role="status">{error || "Route unavailable"}</p>
          <button
            onClick={() => setAttempt((a) => a + 1)}
            className="vs-taxi-enquire"
          >
            Try again
          </button>
        </div>
      </main>
    );
  const route = result.route;
  const tripDuration = duration(route.duration_minutes);

  return (
    <main className="vs-taxi-page">
      <RouteHero key={route.slug} route={route} />

      <div className="vs-taxi-container">
        <div className="vs-taxi-journey-bar">
          <div className="vs-taxi-journey-facts">
            {route.trip_type_name && (
              <span>
                <CarFront size={16} /> {route.trip_type_name}
              </span>
            )}
            {Number(route.distance_km) > 0 && (
              <span>
                <RouteIcon size={16} /> {Number(route.distance_km)} km
              </span>
            )}
            {tripDuration && (
              <span>
                <Clock3 size={16} /> {tripDuration} approx.
              </span>
            )}
          </div>
          <Link href="/#popular-routes" className="vs-taxi-change-route">
            Change route <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      <div className="vs-taxi-container vs-taxi-layout">
        <button
          className="vs-taxi-mobile-filter"
          type="button"
          aria-expanded={showFilters}
          aria-controls="cab-filters"
          onClick={() => setShowFilters((v) => !v)}
        >
          <SlidersHorizontal size={17} /> Filters{" "}
          {filterCount > 0 && `(${filterCount})`}
          {showFilters ? <X size={17} /> : <ChevronDown size={17} />}
        </button>

        <aside
          id="cab-filters"
          className={`vs-taxi-filters${showFilters ? " is-open" : ""}`}
        >
          <div className="vs-taxi-filter-heading">
            <h2>Filters</h2>
            <button type="button" onClick={clearFilters}>
              Clear all
            </button>
          </div>
          <fieldset>
            <legend>Cab type</legend>
            {cabTypes.map(([id, option]) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={types.includes(id)}
                  onChange={() => setTypes((v) => toggle(v, id))}
                />
                <span>{option.name}</span>
                <small>{option.count}</small>
              </label>
            ))}
            {!cabTypes.length && <p>No options available.</p>}
          </fieldset>
          <fieldset>
            <legend>Seating capacity</legend>
            {seatOptions.map(([count, total]) => (
              <label key={count}>
                <input
                  type="checkbox"
                  checked={seats.includes(count)}
                  onChange={() => setSeats((v) => toggle(v, count))}
                />
                <span>{count} seats</span>
                <small>{total}</small>
              </label>
            ))}
            {!seatOptions.length && <p>No options available.</p>}
          </fieldset>
          <fieldset>
            <legend>Price range</legend>
            <p>Base fare in ₹</p>
            <div className="vs-taxi-price-inputs">
              <label>
                Min
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={min}
                  onChange={(e) => setMin(e.target.value)}
                  placeholder="0"
                />
              </label>
              <label>
                Max
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  placeholder="Any"
                />
              </label>
            </div>
            {invalidPrice && (
              <p className="vs-taxi-invalid" role="status">
                Enter a valid range. Price filter is not applied.
              </p>
            )}
          </fieldset>
          <button
            className="vs-taxi-mobile-apply vs-taxi-enquire"
            onClick={() => setShowFilters(false)}
          >
            Show {filtered.length} cabs
          </button>
        </aside>

        <section className="vs-taxi-results" aria-label="Available cabs">
          <div className="vs-taxi-results-toolbar">
            <div>
              <h2>Available cabs</h2>
              <p aria-live="polite">
                {filtered.length} {filtered.length === 1 ? "cab" : "cabs"}{" "}
                available
              </p>
            </div>
            <label className="vs-taxi-sort">
              Sort by
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
              >
                <option value="recommended">Recommended</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="seats-desc">Seats: high to low</option>
              </select>
            </label>
          </div>
          {filtered.length ? (
            filtered.map((cab) => (
              <CabCard key={cab.id} cab={cab} route={route} />
            ))
          ) : (
            <div className="vs-taxi-empty">
              <CarFront size={42} strokeWidth={1.3} />
              <h2>
                {listings.length
                  ? "No cabs match your filters"
                  : "No cabs currently listed"}
              </h2>
              {listings.length ? (
                <button onClick={clearFilters} className="vs-taxi-enquire">
                  Clear filters
                </button>
              ) : (
                <Link className="vs-taxi-enquire" href="/#popular-routes">
                  Browse other routes
                </Link>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
