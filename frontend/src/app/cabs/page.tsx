"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  Search,
  SlidersHorizontal,
  CarFront,
  Luggage,
  MapPin,
  MessageCircle,
  Snowflake,
  Users,
  Wind,
} from "lucide-react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

type TaxiRoute = {
  listing_id: number;
  route_id: number;
  route_name: string;
  route_slug: string;
  distance_km: number | string | null;
  effective_price: number | string | null;
  multiple_options: boolean;
  route_cab_count?: number;
};

type Taxi = {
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

function TaxiPhoto({ taxi, list = false }: { taxi: Taxi; list?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(taxi.image);
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-white ${list ? "h-[160px] p-2 sm:h-[140px]" : "h-[178px] px-3 pt-8 pb-3 sm:h-[186px]"}`}
    >
      {!list && (
        <span className="absolute left-3 top-3 z-10 rounded-md bg-[#fff3d9] px-3 py-1.5 text-[11px] font-semibold text-[#946817]">
          {taxi.cab_type_name || "Cab"}
        </span>
      )}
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

function routeHref(route: TaxiRoute) {
  return `/cabs/${encodeURIComponent(route.route_slug)}`;
}

function fareText(route: TaxiRoute) {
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

function taxiEnquiryUrl(taxi: Taxi, whatsapp: string, route?: TaxiRoute) {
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

type FilterOption = { value: string; label: string; count: number };
type CabResult = { taxi: Taxi; routes: TaxiRoute[]; lowest: number | null };

function routePrice(route: TaxiRoute): number | null {
  const value = route.effective_price;
  if (value == null || String(value).trim() === "") return null;
  const price = Number(value);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

function money(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(price);
}

function collectOptions(
  taxis: Taxi[],
  value: (taxi: Taxi) => string,
  label: (taxi: Taxi) => string,
): FilterOption[] {
  const options = new Map<string, FilterOption>();
  for (const taxi of taxis) {
    const key = value(taxi);
    if (!key || !label(taxi)) continue;
    const existing = options.get(key);
    options.set(key, {
      value: key,
      label: label(taxi),
      count: (existing?.count || 0) + 1,
    });
  }
  return [...options.values()];
}

function CheckboxFilter({
  title,
  options,
  selected,
  onChange,
}: {
  title: string;
  options: FilterOption[];
  selected: string[];
  onChange: (value: string) => void;
}) {
  if (!options.length) return null;
  return (
    <fieldset className="m-0 border-0 border-b border-[#e7ebef] px-5 py-5">
      <legend className="sr-only">{title}</legend>
      <p
        aria-hidden="true"
        className="mb-3 text-[13px] font-bold text-[#102941]"
      >
        {title}
      </p>
      <div className="max-h-[200px] space-y-3 overflow-y-auto pr-1">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#435568]"
          >
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => onChange(option.value)}
              className="h-4 w-4 shrink-0 accent-[#102c47]"
            />
            <span className="flex-1">{option.label}</span>
            <span className="text-[11px] text-slate-500">{option.count}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function CabListRow({ result }: { result: CabResult }) {
  const { details } = useWebsiteDetails();

  const rawPhone = (details?.phone1 || "").replace(/\D/g, "");

  const normalizedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;

  const whatsapp = /^[1-9]\d{7,14}$/.test(normalizedPhone)
    ? normalizedPhone
    : "";

  const { taxi, routes, lowest } = result;
  const [expanded, setExpanded] = useState(false);

  const single = routes.length === 1 ? routes[0] : undefined;
  const enquiryUrl = taxiEnquiryUrl(taxi, whatsapp, single);

  const priceIsFrom = !single || single.multiple_options;
  const AirIcon = taxi.ac_type === "ac" ? Snowflake : Wind;
  return (
    <article className="overflow-hidden rounded-xl border border-[#dce3e9] bg-white transition-colors hover:border-[#c9a65e]">
      <div className="grid gap-4 p-4 sm:grid-cols-[150px_minmax(0,1fr)] lg:grid-cols-[140px_minmax(0,1fr)_155px] xl:grid-cols-[176px_minmax(0,1fr)_185px] xl:gap-5 xl:p-5">
        <div className="overflow-hidden rounded-lg border border-[#edf0f3] sm:self-start">
          <TaxiPhoto key={taxi.image || "no-image"} taxi={taxi} list />
        </div>
        <div className="min-w-0">
          <span className="inline-flex rounded bg-[#fff5df] px-2 py-1 text-[11px] font-semibold text-[#936b24]">
            {taxi.cab_type_name || "Cab"}
          </span>
          <h3 className="mt-2 text-[19px] font-bold leading-tight text-[#102941]">
            {taxi.car_name}
          </h3>
          {taxi.car_model && taxi.car_model !== taxi.car_name && (
            <p className="mt-1 text-[12px] text-slate-500">{taxi.car_model}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-[#31465a]">
            <span className="flex items-center gap-1.5">
              <Users size={15} className="text-[#b88a2e]" />
              {taxi.seating_capacity} seats
            </span>
            <span className="flex items-center gap-1.5">
              <Luggage size={15} className="text-[#b88a2e]" />
              {taxi.luggage_capacity} bags
            </span>
            <span className="flex items-center gap-1.5">
              <AirIcon size={15} className="text-[#b88a2e]" />
              {taxi.ac_type === "ac" ? "AC" : "Non AC"}
            </span>
          </div>
          {taxi.car_description && (
            <p className="mt-3 line-clamp-2 text-[12px] leading-5 text-slate-600">
              {taxi.car_description}
            </p>
          )}
          <p className="mt-3 text-[12px] font-semibold text-[#956d26]">
            {routes.length} available {routes.length === 1 ? "route" : "routes"}
          </p>
        </div>
        <div className="flex flex-col justify-center gap-3 border-t border-[#e7ebef] pt-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between lg:col-span-1 lg:flex-col lg:items-stretch lg:justify-center lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0 xl:pl-5">
          <div className="lg:text-right">
            {lowest !== null && (
              <p className="text-[11px] text-slate-500">
                {priceIsFrom ? "Starting from" : "Base fare"}
              </p>
            )}
            <p className="text-[25px] font-bold leading-tight tracking-tight text-[#102941]">
              {lowest !== null ? money(lowest) : "On request"}
            </p>
            {lowest !== null && (
              <p className="mt-1 text-[11px] text-slate-500">
                Extras may apply
              </p>
            )}
          </div>
          <a
            href={enquiryUrl}
            target={whatsapp ? "_blank" : undefined}
            rel={whatsapp ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#102c47] px-4 py-2.5 text-[12px] font-semibold text-white hover:bg-[#204967]"
          >
            <MessageCircle size={15} /> Enquire Now
          </a>
        </div>
      </div>
      <div className="border-t border-[#e7ebef] bg-[#faf9f5] px-4 py-3 xl:px-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[12px] font-bold text-[#102941]">
            Available Routes
          </p>
          {single && (
            <Link
              href={routeHref(single)}
              className="flex items-center gap-1 text-[12px] font-semibold text-[#946817] hover:underline"
            >
              View Route Cabs <ChevronRight size={14} />
            </Link>
          )}
          {routes.length > 2 && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="flex items-center gap-1 text-[12px] font-semibold text-[#946817] hover:underline"
            >
              {expanded ? "Show less" : "View All Routes"}{" "}
              <ChevronRight
                size={14}
                className={expanded ? "-rotate-90" : "rotate-90"}
              />
            </button>
          )}
        </div>
        <div
          className={`grid gap-2 ${routes.length > 1 ? "sm:grid-cols-2" : ""}`}
        >
          {(expanded ? routes : routes.slice(0, 2)).map((route) => (
            <RouteRow key={route.route_id} route={route} showCount />
          ))}
        </div>
      </div>
    </article>
  );
}

function AllCabsListing({
  taxis,
  loading,
  error,
  onRetry,
}: {
  taxis: Taxi[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) {
  const [types, setTypes] = useState<string[]>([]);
  const [cars, setCars] = useState<string[]>([]);
  const [seats, setSeats] = useState<string[]>([]);
  const [ac, setAc] = useState<string[]>([]);
  const [route, setRoute] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const toggle = (values: string[], value: string) =>
    values.includes(value)
      ? values.filter((v) => v !== value)
      : [...values, value];
  function clear() {
    setTypes([]);
    setCars([]);
    setSeats([]);
    setAc([]);
    setRoute("");
    setMin("");
    setMax("");
    setSearch("");
    setSort("recommended");
  }
  const typeOptions = useMemo(
    () =>
      collectOptions(
        taxis,
        (t) => String(t.cab_type_id),
        (t) => t.cab_type_name || "Other",
      ).sort((a, b) => a.label.localeCompare(b.label)),
    [taxis],
  );
  const carOptions = useMemo(
    () =>
      collectOptions(
        taxis,
        (t) => t.car_name.trim().toLowerCase(),
        (t) => t.car_name,
      ).sort((a, b) => a.label.localeCompare(b.label)),
    [taxis],
  );
  const seatOptions = useMemo(
    () =>
      collectOptions(
        taxis,
        (t) => String(t.seating_capacity),
        (t) => (t.seating_capacity ? `${t.seating_capacity} seats` : ""),
      ).sort((a, b) => Number(a.value) - Number(b.value)),
    [taxis],
  );
  const acOptions = useMemo(
    () =>
      collectOptions(
        taxis,
        (t) => t.ac_type,
        (t) => (t.ac_type === "ac" ? "AC" : "Non AC"),
      ),
    [taxis],
  );
  const routeOptions = useMemo(() => {
    const values = new Map<string, string>();
    taxis.forEach((t) =>
      t.routes.forEach((r) => values.set(String(r.route_id), r.route_name)),
    );
    return [...values].sort((a, b) => a[1].localeCompare(b[1]));
  }, [taxis]);
  const priceInvalid =
    (min !== "" && (!Number.isFinite(Number(min)) || Number(min) < 0)) ||
    (max !== "" && (!Number.isFinite(Number(max)) || Number(max) < 0)) ||
    (min !== "" && max !== "" && Number(min) > Number(max));
  const active =
    types.length +
    cars.length +
    seats.length +
    ac.length +
    Number(!!route) +
    Number(min !== "" || max !== "") +
    Number(!!search.trim());
  const results = useMemo(() => {
    if (priceInvalid) return [];
    const query = search.trim().toLowerCase();
    const matches: CabResult[] = [];
    for (const taxi of taxis) {
      if (types.length && !types.includes(String(taxi.cab_type_id))) continue;
      if (cars.length && !cars.includes(taxi.car_name.trim().toLowerCase()))
        continue;
      if (seats.length && !seats.includes(String(taxi.seating_capacity)))
        continue;
      if (ac.length && !ac.includes(taxi.ac_type)) continue;
      const carMatches =
        !query ||
        [taxi.car_name, taxi.car_model, taxi.cab_type_name]
          .join(" ")
          .toLowerCase()
          .includes(query);
      const routes = taxi.routes.filter((r) => {
        if (route && String(r.route_id) !== route) return false;
        if (!carMatches && !r.route_name.toLowerCase().includes(query))
          return false;
        const price = routePrice(r);
        if (min !== "" && (price === null || price < Number(min))) return false;
        if (max !== "" && (price === null || price > Number(max))) return false;
        return true;
      });
      if (!routes.length) continue;
      const prices = routes
        .map(routePrice)
        .filter((p): p is number => p !== null);
      matches.push({
        taxi,
        routes,
        lowest: prices.length ? Math.min(...prices) : null,
      });
    }
    if (sort === "price-low" || sort === "price-high") {
      matches.sort((a, b) =>
        a.lowest === null
          ? b.lowest === null
            ? 0
            : 1
          : b.lowest === null
            ? -1
            : sort === "price-low"
              ? a.lowest - b.lowest
              : b.lowest - a.lowest,
      );
    } else if (sort === "name")
      matches.sort((a, b) => a.taxi.car_name.localeCompare(b.taxi.car_name));
    return matches;
  }, [
    taxis,
    types,
    cars,
    seats,
    ac,
    route,
    min,
    max,
    search,
    sort,
    priceInvalid,
  ]);

  return (
    <section
      className="bg-[#f5f7fa] py-6 md:py-9"
      aria-labelledby="all-cabs-heading"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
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
                  className="text-[12px] font-semibold text-[#f0ce83] hover:underline"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  aria-label={filtersOpen ? "Hide filters" : "Show filters"}
                  aria-controls="all-cab-filter-options"
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((v) => !v)}
                  className="flex h-9 w-8 items-center justify-center lg:hidden"
                >
                  <ChevronRight
                    size={19}
                    className={filtersOpen ? "-rotate-90" : "rotate-90"}
                  />
                </button>
              </div>
            </div>
            <div
              id="all-cab-filter-options"
              className={filtersOpen ? "block" : "hidden lg:block"}
            >
              <div className="border-b border-[#e7ebef] p-5">
                <label
                  htmlFor="cab-search"
                  className="mb-2 block text-[13px] font-bold text-[#102941]"
                >
                  Search cabs
                </label>
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="cab-search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Car name or route"
                    className="h-10 w-full rounded-md border border-[#dce3e9] pl-8 pr-2 text-[12px] outline-none focus:border-[#b88a2e]"
                  />
                </div>
              </div>
              <div className="border-b border-[#e7ebef] p-5">
                <label
                  htmlFor="cab-route"
                  className="mb-2 block text-[13px] font-bold text-[#102941]"
                >
                  Route
                </label>
                <select
                  id="cab-route"
                  value={route}
                  onChange={(e) => setRoute(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#dce3e9] bg-white px-2 text-[12px] text-[#31465a]"
                >
                  <option value="">All routes</option>
                  {routeOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <CheckboxFilter
                title="Cab type"
                options={typeOptions}
                selected={types}
                onChange={(value) => setTypes((v) => toggle(v, value))}
              />
              <CheckboxFilter
                title="Car name"
                options={carOptions}
                selected={cars}
                onChange={(value) => setCars((v) => toggle(v, value))}
              />
              <CheckboxFilter
                title="Seating capacity"
                options={seatOptions}
                selected={seats}
                onChange={(value) => setSeats((v) => toggle(v, value))}
              />
              <CheckboxFilter
                title="AC type"
                options={acOptions}
                selected={ac}
                onChange={(value) => setAc((v) => toggle(v, value))}
              />
              <fieldset className="m-0 border-0 p-5">
                <legend className="sr-only">Price range</legend>
                <p className="text-[13px] font-bold text-[#102941]">
                  Price range
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Base fare in ₹
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-slate-500">
                    Min
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={min}
                      onChange={(e) => setMin(e.target.value)}
                      placeholder="0"
                      className="mt-1 h-10 w-full rounded-md border border-[#dce3e9] px-2 text-sm text-[#102941]"
                    />
                  </label>
                  <label className="text-[11px] text-slate-500">
                    Max
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={max}
                      onChange={(e) => setMax(e.target.value)}
                      placeholder="Any"
                      className="mt-1 h-10 w-full rounded-md border border-[#dce3e9] px-2 text-sm text-[#102941]"
                    />
                  </label>
                </div>
                {priceInvalid && (
                  <p role="alert" className="mt-2 text-xs text-red-700">
                    Enter a valid minimum and maximum fare.
                  </p>
                )}
              </fieldset>
              <div className="px-5 pb-5 lg:hidden">
                <button
                  type="button"
                  onClick={() => setFiltersOpen(false)}
                  className="w-full rounded-md bg-[#102c47] py-3 text-xs font-semibold text-white"
                >
                  Show {results.length} cabs
                </button>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="all-cabs-heading"
                  className="text-[23px] font-bold tracking-tight text-[#102941]"
                >
                  Available Cabs
                </h2>
                <p
                  aria-live="polite"
                  className="mt-0.5 text-[12px] text-slate-500"
                >
                  {loading
                    ? "Loading cabs..."
                    : error
                      ? "Unable to load cabs"
                      : `${results.length} of ${taxis.length} cab options`}
                </p>
              </div>
              <label className="flex items-center gap-2 text-[12px] text-slate-500">
                Sort by
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="h-10 rounded-md border border-[#dce3e9] bg-white px-3 text-[12px] font-medium text-[#102941]"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name">Car name: A to Z</option>
                </select>
              </label>
            </div>
            {loading ? (
              <div aria-busy="true" className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="flex h-52 animate-pulse gap-4 rounded-xl border border-slate-200 bg-white p-5 motion-reduce:animate-none"
                  >
                    <div className="w-1/3 rounded-lg bg-slate-100" />
                    <div className="flex-1 space-y-4">
                      <div className="h-6 w-2/3 rounded bg-slate-100" />
                      <div className="h-4 w-1/2 rounded bg-slate-100" />
                      <div className="h-12 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div
                role="alert"
                className="rounded-xl border border-slate-200 bg-white p-10 text-center"
              >
                <p className="text-sm font-semibold text-[#102941]">
                  Unable to load taxis
                </p>
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-3 rounded-md border border-[#dce3e9] px-4 py-2 text-sm font-semibold text-[#102941]"
                >
                  Try Again
                </button>
              </div>
            ) : !results.length ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                <CarFront size={32} className="mx-auto text-[#b88a2e]" />
                <p className="mt-3 font-semibold text-[#102941]">
                  {priceInvalid
                    ? "Check your price range"
                    : "No matching cabs found"}
                </p>
                <button
                  type="button"
                  onClick={clear}
                  className="mt-3 text-sm font-semibold text-[#956d26] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((result) => (
                  <CabListRow key={result.taxi.id} result={result} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function CabsListing() {
  const [taxis, setTaxis] = useState<Taxi[]>([]);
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
          `${API_BASE}/api/public/taxi-fleet?all=1`,
          {
            cache: "no-store",
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error("Unable to fetch taxis");
        const data = await response.json();
        if (!data.success || !Array.isArray(data.listings))
          throw new Error("Invalid taxi response");
        if (!controller.signal.aborted) setTaxis(data.listings);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [retry]);

  return (
    <AllCabsListing
      taxis={taxis}
      loading={loading}
      error={error}
      onRetry={() => setRetry((n) => n + 1)}
    />
  );
}

export default function AllCabsPage() {
  return (
    <main className="min-h-[60vh] bg-white">
      <title>Explore All Cabs | Varu Shreya Tours &amp; Travels</title>
      <meta
        name="description"
        content="Compare available taxis, vehicle categories and route-wise fares with Varu Shreya Tours & Travels."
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
            Our Taxi Fleet
          </h1>
          <p className="mt-2 text-[13px] text-white/85">
            Find the right cab and compare available routes.
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-[12px] text-white/80"
          >
            <Link href="/" className="hover:text-[#f3bf42]">
              Home
            </Link>
            <ChevronRight size={13} />
            <span aria-current="page">Cabs</span>
          </nav>
        </div>
      </section>
      <CabsListing />
    </main>
  );
}
