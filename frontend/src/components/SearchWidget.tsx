"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Building2,
  CarFront,
  ChevronDown,
  Compass,
  MapPin,
  Search,
  Users,
} from "lucide-react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
type Service = "cabs" | "packages" | "hotels";
type Fare = number | string | null;
type Route = {
  route_id: number;
  route_name: string;
  route_slug: string;
  effective_price: Fare;
};
type Cab = {
  id: number;
  car_name: string;
  cab_type_id: number;
  cab_type_name: string | null;
  seating_capacity: number;
  routes: Route[];
};
type Tour = {
  id: number;
  title: string;
  slug: string;
  city_name: string | null;
  state_name: string | null;
  category_name: string | null;
  duration_days: number;
  duration_nights: number;
  effective_price: Fare;
  regular_price: Fare;
  offer_price: Fare;
};
type Hotel = {
  id: number;
  hotel_name: string;
  slug: string;
  city_id: number;
  city_name: string | null;
  state_name: string | null;
  hotel_category: string;
  star_rating: number | null;
  starting_price: Fare;
};
type Filters = {
  route: string;
  cabType: string;
  seats: string;
  destination: string;
  category: string;
  budget: string;
  duration: string;
  stars: string;
};
type Option = { value: string; label: string };
type Result = {
  key: string;
  title: string;
  detail: string;
  price: number | null;
  suffix: string;
  href: string;
};
type Catalog = { cabs: Cab[]; packages: Tour[]; hotels: Hotel[] };

const tabs = [
  {
    key: "cabs",
    label: "Cabs",
    icon: CarFront,
    title: "Find a cab for your journey",
    action: "Search Cabs",
    href: "/cabs",
  },
  {
    key: "packages",
    label: "Tour Packages",
    icon: Compass,
    title: "Find your next holiday or pilgrimage",
    action: "Search Packages",
    href: "/packages",
  },
  {
    key: "hotels",
    label: "Hotels",
    icon: Building2,
    title: "Find your next stay",
    action: "Search Hotels",
    href: "/hotels",
  },
] as const;

const emptyFilters: Filters = {
  route: "",
  cabType: "",
  seats: "",
  destination: "",
  category: "",
  budget: "",
  duration: "",
  stars: "",
};
const initialCatalog: Catalog = { cabs: [], packages: [], hotels: [] };
const endpoints = {
  cabs: { path: "/api/public/taxi-fleet?all=1", key: "listings" },
  packages: { path: "/api/public/tour-packages", key: "packages" },
  hotels: { path: "/api/public/hotels", key: "hotels" },
} as const;

function numericPrice(raw: Fare | undefined) {
  if (raw == null || String(raw).trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
function money(n: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(n);
}
function options(items: Option[]): Option[] {
  const unique = new Map<string, Option>();
  for (const x of items)
    if (x.value && x.label && !unique.has(x.value)) unique.set(x.value, x);
  return [...unique.values()].sort((a, b) => a.label.localeCompare(b.label));
}
function destinationOf(city: string | null, state: string | null) {
  return [city, state].filter(Boolean).join(", ");
}
function categoryLabel(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function findResults(service: Service, catalog: Catalog, f: Filters): Result[] {
  const max = f.budget ? Number(f.budget) : Infinity;
  const inBudget = (price: number | null) =>
    !f.budget || (price !== null && price <= max);

  if (service === "cabs") {
    const byRoute = new Map<
      string,
      { name: string; count: number; fare: number | null }
    >();
    for (const cab of catalog.cabs) {
      if (f.cabType && String(cab.cab_type_id) !== f.cabType) continue;
      if (f.seats && Number(cab.seating_capacity) < Number(f.seats)) continue;
      const seen = new Set<string>();
      for (const r of cab.routes || []) {
        if (!r.route_slug || (f.route && r.route_slug !== f.route)) continue;
        if (seen.has(r.route_slug)) continue;
        seen.add(r.route_slug);
        const fare = numericPrice(r.effective_price);
        const prev = byRoute.get(r.route_slug) || {
          name: r.route_name,
          count: 0,
          fare: null,
        };
        prev.count++;
        if (fare !== null && (prev.fare === null || fare < prev.fare))
          prev.fare = fare;
        byRoute.set(r.route_slug, prev);
      }
    }
    return [...byRoute].map(([slug, r]) => ({
      key: slug,
      title: r.name,
      detail: `${r.count} matching ${r.count === 1 ? "cab option" : "cab options"}`,
      price: r.fare,
      suffix: "base fare",
      href: `/cabs/${encodeURIComponent(slug)}`,
    }));
  }

  if (service === "packages") {
    return catalog.packages
      .filter((p) => {
        const price = numericPrice(
          p.effective_price ?? p.offer_price ?? p.regular_price,
        );
        const days = Number(p.duration_days);
        return (
          p.slug &&
          (!f.destination ||
            destinationOf(p.city_name, p.state_name) === f.destination) &&
          (!f.category || p.category_name === f.category) &&
          inBudget(price) &&
          (!f.duration ||
            (f.duration === "1-3"
              ? days >= 1 && days <= 3
              : f.duration === "4-6"
                ? days >= 4 && days <= 6
                : f.duration === "7-10"
                  ? days >= 7 && days <= 10
                  : days > 10))
        );
      })
      .map((p) => ({
        key: String(p.id),
        title: p.title,
        detail: [
          p.category_name,
          destinationOf(p.city_name, p.state_name),
          `${p.duration_days}D / ${p.duration_nights}N`,
        ]
          .filter(Boolean)
          .join(" · "),
        price: numericPrice(
          p.effective_price ?? p.offer_price ?? p.regular_price,
        ),
        suffix: "package price",
        href: `/packages/${encodeURIComponent(p.slug)}`,
      }));
  }

  return catalog.hotels
    .filter(
      (h) =>
        h.slug &&
        (!f.destination || String(h.city_id) === f.destination) &&
        (!f.category || h.hotel_category === f.category) &&
        (!f.stars || Number(h.star_rating) === Number(f.stars)) &&
        inBudget(numericPrice(h.starting_price)),
    )
    .map((h) => ({
      key: String(h.id),
      title: h.hotel_name,
      detail: [
        destinationOf(h.city_name, h.state_name),
        categoryLabel(h.hotel_category || ""),
        h.star_rating ? `${h.star_rating} Star` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      price: numericPrice(h.starting_price),
      suffix: "/ night",
      href: `/hotels?hotel=${encodeURIComponent(h.slug)}`,
    }));
}

function SelectField({
  id,
  label,
  value,
  onChange,
  choices,
  placeholder,
  icon,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  choices: Option[];
  placeholder: string;
  icon?: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-[12px] font-semibold text-[#506274]"
      >
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#ae8430]">
            {icon}
          </span>
        )}
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`h-[48px] w-full min-w-0 appearance-none rounded-md border border-[#dce3e9] bg-white pr-8 text-[13px] font-medium text-[#102c47] outline-none focus:border-[#c9a65e] focus:ring-2 focus:ring-[#f5e6c7] ${icon ? "pl-10" : "pl-3"}`}
        >
          <option value="">{placeholder}</option>
          {choices.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
      </div>
    </div>
  );
}

const seatOptions = [1, 2, 3, 4, 5, 6, 8, 12, 16].map((n) => ({
  value: String(n),
  label: `${n} ${n === 1 ? "Traveller" : "Travellers"}`,
}));
const packageBudgets = [5000, 10000, 15000, 25000, 50000].map((n) => ({
  value: String(n),
  label: `Up to ${money(n)}`,
}));
const hotelBudgets = [1500, 2500, 5000, 7500, 10000, 20000].map((n) => ({
  value: String(n),
  label: `Up to ${money(n)}`,
}));
const durations = [
  { value: "1-3", label: "1–3 Days" },
  { value: "4-6", label: "4–6 Days" },
  { value: "7-10", label: "7–10 Days" },
  { value: "11+", label: "11+ Days" },
];

export default function SearchWidget() {
  const [service, setService] = useState<Service>("cabs");
  const [catalog, setCatalog] = useState<Catalog>(initialCatalog);
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [submitted, setSubmitted] = useState(false);
  const [retry, setRetry] = useState(0);
  const [shown, setShown] = useState(6);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setStatus("loading");
      try {
        const endpoint = endpoints[service];
        const response = await fetch(API_BASE + endpoint.path, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unable to load search options");
        const data = await response.json();
        const items = data[endpoint.key];
        if (!data.success || !Array.isArray(items))
          throw new Error("Invalid search response");
        if (controller.signal.aborted) return;
        setCatalog((prev) => ({ ...prev, [service]: items }));
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }
    void load();
    return () => controller.abort();
  }, [service, retry]);

  const active = tabs.find((t) => t.key === service)!;
  const choices = useMemo(() => {
    return {
      routes: options(
        catalog.cabs.flatMap((c) =>
          (c.routes || []).map((r) => ({
            value: r.route_slug,
            label: r.route_name,
          })),
        ),
      ),
      cabTypes: options(
        catalog.cabs.map((c) => ({
          value: String(c.cab_type_id),
          label: c.cab_type_name || "",
        })),
      ),
      packageDestinations: options(
        catalog.packages.map((p) => ({
          value: destinationOf(p.city_name, p.state_name),
          label: destinationOf(p.city_name, p.state_name),
        })),
      ),
      packageCategories: options(
        catalog.packages.map((p) => ({
          value: p.category_name || "",
          label: p.category_name || "",
        })),
      ),
      hotelDestinations: options(
        catalog.hotels.map((h) => ({
          value: String(h.city_id),
          label: destinationOf(h.city_name, h.state_name),
        })),
      ),
      hotelCategories: options(
        catalog.hotels.map((h) => ({
          value: h.hotel_category || "",
          label: categoryLabel(h.hotel_category || ""),
        })),
      ),
      hotelStars: options(
        catalog.hotels
          .filter((h) => Number(h.star_rating) > 0)
          .map((h) => ({
            value: String(h.star_rating),
            label: `${h.star_rating} Star`,
          })),
      ).reverse(),
    };
  }, [catalog]);

  const results = useMemo(
    () => findResults(service, catalog, filters),
    [service, catalog, filters],
  );
  function update<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setSubmitted(false);
    setShown(6);
  }
  function changeService(next: Service) {
    if (next === service) return;
    setService(next);
    setFilters(emptyFilters);
    setSubmitted(false);
    setShown(6);
    setStatus("loading");
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status !== "ready") return;
    setSubmitted(true);
    setShown(6);
  }

  return (
    <section
      id="search"
      aria-label="Travel search"
      className="relative z-20 rounded-2xl border border-[#e5ebf0] bg-white shadow-[0_12px_36px_rgba(16,44,71,.10)]"
    >
      <div className="grid grid-cols-3 border-b border-[#e8edf2] px-3 sm:px-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = service === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={selected}
              onClick={() => changeService(tab.key)}
              className={`relative flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1.5 border-b-[3px] px-1.5 py-3 text-center text-[12px] font-semibold transition-colors sm:min-h-[64px] sm:flex-row sm:gap-2.5 sm:text-[15px] ${selected ? "border-[#c69a44] text-[#102c47]" : "border-transparent text-[#61748a] hover:text-[#102c47]"}`}
            >
              <Icon
                size={20}
                strokeWidth={selected ? 2.1 : 1.7}
                className={selected ? "text-[#b88a31]" : "text-slate-400"}
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={submit} className="px-4 pb-5 pt-5 sm:px-6 md:px-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-[#102c47]">
            {active.title}
          </h2>
          <Link
            href={active.href}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#956d26] hover:underline"
          >
            Browse all <ArrowRight size={14} />
          </Link>
        </div>
        {status === "loading" && (
          <p role="status" className="mb-3 text-xs text-slate-500">
            Loading search options…
          </p>
        )}
        {status === "error" && (
          <div
            role="alert"
            className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-[#fff6e5] px-3 py-2 text-xs text-[#896120]"
          >
            Unable to load search options.{" "}
            <button
              type="button"
              onClick={() => {
                setStatus("loading");
                setRetry((n) => n + 1);
              }}
              className="font-semibold underline"
            >
              Try again
            </button>
            <Link href={active.href} className="font-semibold underline">
              Browse all
            </Link>
          </div>
        )}

        <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {service === "cabs" && (
            <>
              <div className="lg:col-span-2">
                <SelectField
                  id="search-route"
                  label="Pickup & drop route"
                  value={filters.route}
                  onChange={(v) => update("route", v)}
                  choices={choices.routes}
                  placeholder="All available routes"
                  icon={<MapPin size={17} />}
                />
              </div>
              <SelectField
                id="search-cab-type"
                label="Cab type"
                value={filters.cabType}
                onChange={(v) => update("cabType", v)}
                choices={choices.cabTypes}
                placeholder="All Cabs"
                icon={<CarFront size={16} />}
              />
              <SelectField
                id="search-seats"
                label="Passengers"
                value={filters.seats}
                onChange={(v) => update("seats", v)}
                choices={seatOptions}
                placeholder="Any capacity"
                icon={<Users size={16} />}
              />
            </>
          )}
          {service === "packages" && (
            <>
              <SelectField
                id="search-package-city"
                label="Destination"
                value={filters.destination}
                onChange={(v) => update("destination", v)}
                choices={choices.packageDestinations}
                placeholder="All destinations"
                icon={<MapPin size={16} />}
              />
              <SelectField
                id="search-package-category"
                label="Package type"
                value={filters.category}
                onChange={(v) => update("category", v)}
                choices={choices.packageCategories}
                placeholder="All packages"
              />
              <SelectField
                id="search-package-duration"
                label="Duration"
                value={filters.duration}
                onChange={(v) => update("duration", v)}
                choices={durations}
                placeholder="Any duration"
              />
              <SelectField
                id="search-package-budget"
                label="Budget"
                value={filters.budget}
                onChange={(v) => update("budget", v)}
                choices={packageBudgets}
                placeholder="Any budget"
              />
            </>
          )}
          {service === "hotels" && (
            <>
              <SelectField
                id="search-hotel-city"
                label="Destination"
                value={filters.destination}
                onChange={(v) => update("destination", v)}
                choices={choices.hotelDestinations}
                placeholder="All cities"
                icon={<MapPin size={16} />}
              />
              <SelectField
                id="search-hotel-category"
                label="Hotel category"
                value={filters.category}
                onChange={(v) => update("category", v)}
                choices={choices.hotelCategories}
                placeholder="All categories"
              />
              <SelectField
                id="search-hotel-stars"
                label="Star rating"
                value={filters.stars}
                onChange={(v) => update("stars", v)}
                choices={choices.hotelStars}
                placeholder="Any rating"
              />
              <SelectField
                id="search-hotel-budget"
                label="Price / night"
                value={filters.budget}
                onChange={(v) => update("budget", v)}
                choices={hotelBudgets}
                placeholder="Any budget"
              />
            </>
          )}
          <button
            type="submit"
            disabled={status !== "ready"}
            className="flex h-[48px] w-full items-center justify-center gap-2 rounded-md bg-[#f0bf49] px-3 text-[13px] font-bold text-[#102c47] transition hover:bg-[#e6ae30] disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2 lg:col-span-1"
          >
            <Search size={17} />
            {active.action}
          </button>
        </div>
      </form>

      {submitted && status === "ready" && (
        <div className="border-t border-[#e8edf2] px-4 pb-5 pt-4 sm:px-6 md:px-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p role="status" className="text-sm font-bold text-[#102c47]">
              {results.length}{" "}
              {service === "cabs"
                ? "matching routes"
                : service === "packages"
                  ? "matching packages"
                  : "matching hotels"}
            </p>
            <button
              type="button"
              onClick={() => {
                setFilters(emptyFilters);
                setSubmitted(false);
              }}
              className="text-xs font-semibold text-[#956d26] hover:underline"
            >
              Clear search
            </button>
          </div>
          {results.length === 0 ? (
            <p className="rounded-md bg-[#f7f9fb] p-4 text-sm text-slate-600">
              No matching options. Try another selection or{" "}
              <Link
                href={active.href}
                className="font-semibold text-[#102c47] underline"
              >
                browse all
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {results.slice(0, shown).map((r) => (
                <Link
                  key={r.key}
                  href={r.href}
                  className="group flex min-w-0 flex-col justify-between rounded-lg border border-[#e3e9ee] bg-[#fafbfd] p-3.5 transition-colors hover:border-[#c9a65e] hover:bg-white"
                >
                  <div>
                    <h3 className="text-[14px] font-bold text-[#102c47]">
                      {r.title}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      {r.detail}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#e9edf1] pt-3">
                    <span className="text-[13px] font-bold text-[#102c47]">
                      {r.price === null ? (
                        "On request"
                      ) : (
                        <>
                          From {money(r.price)}{" "}
                          <span className="text-[10px] font-normal text-slate-500">
                            {r.suffix}
                          </span>
                        </>
                      )}
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-[#b88a31]" />
                  </div>
                </Link>
              ))}
            </div>
          )}
          {results.length > shown && (
            <button
              type="button"
              onClick={() => setShown((n) => n + 6)}
              className="mt-3 rounded-md border border-[#dce3e9] px-4 py-2 text-xs font-semibold text-[#102c47] hover:border-[#c9a65e]"
            >
              Show more results
            </button>
          )}
          <p className="mt-3 text-[11px] text-slate-500">
            Prices and availability are confirmed on enquiry.
          </p>
        </div>
      )}
    </section>
  );
}
