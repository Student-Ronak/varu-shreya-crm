"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ChevronDown,
  Filter,
  Luggage,
  Phone,
  Plane,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  X,
} from "lucide-react";
import TravelSearchBreadcrumb from "@/components/TravelSearchBreadcrumb";
import TravelSearchEnquiry from "@/components/TravelSearchEnquiry";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

const API =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "") + "/api/public/flights";
type Airport = { code: string; name: string; city: string };
type Point = { id: string; name: string; time: string };
type Segment = {
  airline: string | null;
  airline_logo: string | null;
  flight_number: string | null;
  departure_airport: Point;
  arrival_airport: Point;
  duration: number | null;
  aircraft: string | null;
  cabin_class: string | null;
  legroom: string | null;
  extensions: string[];
};
type Layover = {
  duration?: number;
  name?: string;
  id?: string;
  overnight?: boolean;
};
type Flight = {
  group: string;
  airline: string | null;
  airline_logo: string | null;
  departure_airport: Point;
  arrival_airport: Point;
  duration: number | null;
  stops: number;
  price: number | null;
  currency: string;
  trip_type: string | null;
  segments: Segment[];
  layovers: Layover[];
  extensions: string[];
  departure_token: string | null;
  booking_token: string | null;
};
type Query = {
  origin: string;
  destination: string;
  trip_type: "one_way" | "round_trip";
  departure_date: string;
  return_date?: string;
  adults: number;
  children: number;
  infants: number;
  cabin_class: number;
  departure_token?: string;
};
type Results = {
  success: boolean;
  stage: "one_way" | "outbound" | "return";
  total: number;
  flights: Flight[];
};
const classes = ["Economy", "Premium Economy", "Business", "First Class"];
const airportCache = new Map<string, { until: number; data: Airport[] }>();
const money = (n: number | null) =>
  n == null
    ? "On request"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(n);
const duration = (n: number | null | undefined) =>
  n == null ? "—" : `${Math.floor(n / 60)}h ${n % 60}m`;
const clock = (p: Point) => p?.time?.split(" ")[1]?.slice(0, 5) || "—";
const shortDate = (s: string) => {
  const d = new Date(s?.slice(0, 10) + "T00:00:00");
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
const stopText = (n: number) =>
  n === 0 ? "Non-stop" : n === 1 ? "1 stop" : `${n} stops`;
const inputClass =
  "mt-1.5 h-12 w-full rounded-lg border border-[#dce4ea] bg-white px-3 text-[14px] text-[#102941] outline-none transition focus:border-[#bd9349] focus:ring-2 focus:ring-[#bd9349]/15";
const airportLabel = (a: Airport) => `${a.city} (${a.code})`;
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
function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  const n = digits.length === 10 ? "91" + digits : digits;
  return /^[1-9]\d{7,14}$/.test(n) ? n : "";
}
function AirportField({
  title,
  selected,
  onSelect,
  kind,
}: {
  title: string;
  selected: Airport | null;
  onSelect: (a: Airport | null) => void;
  kind: "from" | "to";
}) {
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Airport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const fieldRef = useRef<HTMLDivElement>(null);
  const value = selected ? airportLabel(selected) : typed;
  useEffect(() => {
    if (selected || !open || typed.trim().length < 3) return;
    const q = typed.trim().toLowerCase();
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      const cached = airportCache.get(q);
      if (cached && cached.until > Date.now()) {
        setOptions(cached.data);
        setLoading(false);
        setFinished(true);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const r = await fetch(API + "/airports?q=" + encodeURIComponent(q), {
          signal: ctrl.signal,
        });
        const d = await r.json();
        if (!r.ok || !d.success)
          throw Error(d.message || "Unable to load airports.");
        const score = (a: Airport) =>
          a.code.toLowerCase() === q
            ? 0
            : a.city.toLowerCase() === q
              ? 1
              : a.city.toLowerCase().includes(q)
                ? 2
                : a.name.toLowerCase().includes(q)
                  ? 3
                  : 4;
        const airports = (
          Array.isArray(d.airports) ? d.airports : ([] as Airport[])
        )
          .slice()
          .sort((a: Airport, b: Airport) => score(a) - score(b));
        if (airportCache.size >= 60)
          airportCache.delete(airportCache.keys().next().value!);
        airportCache.set(q, {
          until: Date.now() + 15 * 60 * 1000,
          data: airports,
        });
        if (!ctrl.signal.aborted) {
          setOptions(airports);
          setFinished(true);
        }
      } catch (e) {
        if (!ctrl.signal.aborted)
          setError(e instanceof Error ? e.message : "Unable to load airports.");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 750);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [typed, selected, open]);
  useEffect(() => {
    function outside(e: MouseEvent) {
      if (!fieldRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);
  function choose(a: Airport) {
    onSelect(a);
    setTyped("");
    setOpen(false);
    setHighlight(-1);
    setError("");
    setLoading(false);
  }
  return (
    <div className="relative min-w-0" ref={fieldRef}>
      <label
        htmlFor={kind + "-airport"}
        className="text-xs font-semibold text-[#536577]"
      >
        {title}
      </label>
      <div className="relative">
        {kind === "from" ? (
          <PlaneTakeoff
            size={17}
            className="pointer-events-none absolute left-3 top-[22px] text-[#b38a41]"
          />
        ) : (
          <PlaneLanding
            size={17}
            className="pointer-events-none absolute left-3 top-[22px] text-[#b38a41]"
          />
        )}
        <input
          id={kind + "-airport"}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && !selected}
          aria-controls={kind + "-options"}
          aria-activedescendant={
            open && highlight >= 0 ? kind + "-option-" + highlight : undefined
          }
          autoComplete="off"
          className={inputClass + " pl-10 pr-8"}
          placeholder={
            kind === "from"
              ? "Departure city or airport"
              : "Arrival city or airport"
          }
          value={value}
          onFocus={() => {
            setOpen(true);
            if (!selected && typed.length >= 3) setLoading(false);
          }}
          onChange={(e) => {
            onSelect(null);
            setTyped(e.target.value);
            setFinished(false);
            setOptions([]);
            setError("");
            setLoading(false);
            setHighlight(-1);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              return;
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setHighlight((i) => Math.min(i + 1, options.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((i) => Math.max(i - 1, 0));
            }
            if (e.key === "Enter" && open && !selected) {
              e.preventDefault();
              if (options[highlight]) choose(options[highlight]);
            }
          }}
        />
        {value && (
          <button
            type="button"
            aria-label={"Clear " + title}
            onClick={() => {
              onSelect(null);
              setTyped("");
              setFinished(false);
              setOptions([]);
              setHighlight(-1);
              setOpen(true);
              setError("");
              setLoading(false);
              document.getElementById(kind + "-airport")?.focus();
            }}
            className="absolute right-2 top-[19px] rounded p-1 text-slate-500 hover:bg-slate-100"
          >
            <X size={15} />
          </button>
        )}
      </div>
      {open && !selected && (
        <div
          id={kind + "-options"}
          role="listbox"
          className="absolute left-0 right-0 top-full z-40 mt-2 max-h-72 overflow-y-auto rounded-xl border border-[#e1e7ed] bg-white p-1.5 shadow-xl"
        >
          {typed.trim().length < 3 ? (
            <p className="px-3 py-3 text-xs text-slate-500">
              Type at least 3 characters.
            </p>
          ) : loading ? (
            <p className="px-3 py-3 text-xs text-slate-500">
              Searching airports…
            </p>
          ) : error ? (
            <p className="px-3 py-3 text-xs text-red-700">{error}</p>
          ) : options.length ? (
            options.map((a, i) => (
              <button
                id={kind + "-option-" + i}
                role="option"
                aria-selected={highlight === i}
                type="button"
                key={a.code}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(a)}
                className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[#fff8e9] ${highlight === i ? "bg-[#fff8e9]" : ""}`}
              >
                <Plane size={16} className="mt-1 shrink-0 text-[#b58a40]" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{a.city}</span>
                  <span className="block text-xs leading-5 text-slate-500">
                    {a.name}
                  </span>
                </span>
                <span className="text-xs font-semibold text-[#102941]">
                  {a.code}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-3 text-xs text-slate-500">
              {finished
                ? "No matching airports. Try another city or airport code."
                : "Waiting for matching airports…"}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
function AirlineLogo({
  src,
  airline,
}: {
  src: string | null;
  airline: string | null;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-[#e5e9ed] bg-white">
      {src && !failed ? (
        /* eslint-disable-next-line @next/next/no-img-element */ <img
          src={src}
          alt={airline || "Airline"}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-8 w-8 object-contain"
        />
      ) : (
        <Plane size={19} className="text-[#b58a40]" />
      )}
    </div>
  );
}
function FlightCard({
  flight,
  stage,
  adults,
  children,
  infants,
  onDetails,
  onSelect,
}: {
  flight: Flight;
  stage: Results["stage"];
  adults: number;
  children: number;
  infants: number;
  onDetails: () => void;
  onSelect: () => void;
}) {
  const dep = flight.departure_airport,
    arr = flight.arrival_airport;
  return (
    <article className="overflow-hidden rounded-xl border border-[#dfe6ec] bg-white shadow-[0_3px_12px_rgba(16,41,65,0.035)] transition hover:border-[#c6ad79]">
      <div className="grid gap-5 p-4 sm:p-5 xl:grid-cols-[145px_minmax(0,1fr)_170px] xl:items-center">
        <div className="flex items-center gap-3 xl:items-start">
          <AirlineLogo
            key={flight.airline_logo}
            src={flight.airline_logo}
            airline={flight.airline}
          />
          <div className="min-w-0">
            <p className="text-[15px] font-bold leading-5">
              {flight.airline || "Airline"}
            </p>
            <p className="mt-1 text-xs leading-5 text-[#69798a]">
              {flight.segments
                .map((s) => s.flight_number)
                .filter(Boolean)
                .join(" / ")}
            </p>
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-[1fr_1.15fr_1fr] items-center gap-2 sm:gap-5">
          <div className="min-w-0">
            <p className="text-[24px] font-bold tracking-tight sm:text-[27px]">
              {clock(dep)}
            </p>
            <p className="text-sm font-semibold">{dep.id}</p>
            <p className="mt-1 text-xs text-slate-500">{shortDate(dep.time)}</p>
          </div>
          <div className="flex min-w-0 flex-col items-center gap-1.5 text-center">
            <p className="text-xs font-medium text-[#536577]">
              {duration(flight.duration)}
            </p>
            <div className="flex w-full items-center gap-1">
              <span className="h-px flex-1 bg-[#d7dee5]" />
              <Plane size={15} className="shrink-0 text-[#b78d41]" />
              <span className="h-px flex-1 bg-[#d7dee5]" />
            </div>
            <p className="text-xs font-medium text-[#436052]">
              {stopText(flight.stops)}
            </p>
          </div>
          <div className="min-w-0 text-right">
            <p className="text-[24px] font-bold tracking-tight sm:text-[27px]">
              {clock(arr)}
            </p>
            <p className="text-sm font-semibold">{arr.id}</p>
            <p className="mt-1 text-xs text-slate-500">{shortDate(arr.time)}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[#edf0f3] pt-4 xl:block xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0 xl:text-right">
          <div>
            <p className="text-[24px] font-bold tracking-tight">
              {money(flight.price)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              For {adults + children + infants} traveller
              {adults + children + infants === 1 ? "" : "s"} · Indicative
            </p>
          </div>
          <button
            type="button"
            disabled={stage === "outbound" && !flight.departure_token}
            onClick={onSelect}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#102941] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#21465e] disabled:cursor-not-allowed disabled:opacity-40 xl:mt-3 xl:w-full"
            style={{ fontSize: 13, fontWeight: 700 }}
          >
            {stage === "outbound" ? "Select outbound" : "Enquire Now"}
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#edf0f3] bg-[#fafbfc] px-4 py-3 sm:px-5">
        <span className="inline-flex items-center gap-2 text-xs text-[#667789]">
          <Luggage size={15} className="text-[#b38a41]" />{" "}
          {flight.segments[0]?.cabin_class || "Cabin"} · Baggage subject to fare
          rules
        </span>
        <button
          type="button"
          onClick={onDetails}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#816024] hover:underline"
        >
          Flight details <ChevronDown size={14} />
        </button>
      </div>
    </article>
  );
}
function FlightDetails({
  flight,
  outbound,
  query,
  showContact,
  onClose,
  phone,
  call,
}: {
  flight: Flight;
  outbound: Flight | null;
  query: Query;
  showContact: boolean;
  onClose: () => void;
  phone: string;
  call: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      if (el.open) el.close();
      document.body.style.overflow = old;
    };
  }, []);
  const list = outbound ? [outbound, flight] : [flight];
  const msg = [
    "Hello Varu Shreya, I would like to enquire about this flight.",
    ...list.map(
      (f, i) =>
        `${list.length === 2 ? (i === 0 ? "Outbound" : "Return") : "Flight"}: ${f.departure_airport.id} → ${f.arrival_airport.id} | ${f.departure_airport.time} | ${f.segments
          .map((s) => s.flight_number)
          .filter(Boolean)
          .join(", ")}`,
    ),
    `Travellers: ${query.adults} adults, ${query.children} children, ${query.infants} infants`,
    `Class: ${classes[query.cabin_class - 1]}`,
    `Indicative fare: ${money(flight.price)}`,
  ].join("\n");
  return (
    <dialog
      ref={dialog}
      aria-label="Flight details"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 m-auto max-h-[90dvh] w-[94%] ${showContact ? "max-w-[1040px]" : "max-w-[680px]"} overflow-y-auto rounded-2xl border-0 bg-white p-0 text-[#102941] shadow-2xl backdrop:bg-[#06192b]/65`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#e5eaf0] bg-white px-5 py-4">
        <div>
          <h2 className="text-lg font-semibold">Flight details</h2>
          <p className="mt-1 text-xs text-slate-500">
            {query.adults + query.children + query.infants} traveller(s) ·{" "}
            {classes[query.cabin_class - 1]}
          </p>
        </div>
        <button
          autoFocus
          type="button"
          aria-label="Close details"
          onClick={onClose}
          className="rounded-full p-2 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>
      <div
        className={`grid items-start gap-6 p-4 sm:p-6 ${showContact ? "lg:grid-cols-[minmax(0,1fr)_330px]" : ""}`}
      >
        <div className="min-w-0 space-y-5">
          {list.map((f, i) => (
            <section key={i}>
              <h3 className="mb-3 text-sm font-semibold">
                {list.length === 2
                  ? i === 0
                    ? "Outbound flight"
                    : "Return flight"
                  : "Flight itinerary"}
              </h3>
              <div className="space-y-3">
                {f.segments.map((s, j) => (
                  <div key={j}>
                    <div className="rounded-xl border border-[#dde5eb] p-4">
                      <div className="flex items-center gap-3">
                        <AirlineLogo src={s.airline_logo} airline={s.airline} />
                        <div>
                          <p className="text-sm font-semibold">
                            {s.airline} · {s.flight_number}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {[s.aircraft, s.cabin_class, s.legroom]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 space-y-3 border-l-2 border-[#d0b16f] pl-4">
                        <div>
                          <p className="text-sm font-semibold">
                            {clock(s.departure_airport)} ·{" "}
                            {s.departure_airport.id}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {s.departure_airport.name} ·{" "}
                            {shortDate(s.departure_airport.time)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">
                            {duration(s.duration)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold">
                            {clock(s.arrival_airport)} · {s.arrival_airport.id}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {s.arrival_airport.name} ·{" "}
                            {shortDate(s.arrival_airport.time)}
                          </p>
                        </div>
                      </div>
                      {s.extensions.length > 0 && (
                        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
                          {s.extensions.map((e, k) => (
                            <li key={k}>{e}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                    {j < f.segments.length - 1 && (
                      <p className="mt-2 rounded-lg bg-[#fff8e9] p-2.5 text-center text-xs text-[#806028]">
                        Layover: {duration(f.layovers[j]?.duration)}{" "}
                        {f.layovers[j]?.name || f.layovers[j]?.id || ""}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {f.extensions.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600">
                  {f.extensions.map((e, k) => (
                    <li key={k}>{e}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <div className="rounded-lg bg-[#f5f7fa] p-3 text-xs leading-5 text-[#596b7b]">
            Baggage allowance and fare conditions must be confirmed with the
            airline. Prices are indicative and can change before booking.
          </div>
        </div>
        {showContact && (
          <aside className="overflow-hidden rounded-xl border border-[#dce4eb] shadow-sm">
            <div className="bg-[#102941] p-5 text-white">
              <p className="text-xs font-medium text-[#ecd5a4]">
                Indicative{" "}
                {query.trip_type === "round_trip" ? "round-trip" : "flight"}{" "}
                fare
              </p>
              <p className="mt-1 text-3xl font-bold">{money(flight.price)}</p>
              <p className="mt-2 text-xs text-white/85">
                For {query.adults + query.children + query.infants} traveller(s)
                · {classes[query.cabin_class - 1]}
              </p>
            </div>
            <div className="space-y-3 p-4">
              <TravelSearchEnquiry
                kind="flight"
                summary={msg}
                travelDate={query.departure_date}
                travellers={query.adults + query.children + query.infants}
                whatsapp={phone}
              />
              {call && (
                <a
                  href={"tel:+" + call}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[#c8a363] px-4 py-2.5 text-xs font-semibold"
                >
                  <Phone size={16} /> Call Now
                </a>
              )}
            </div>
          </aside>
        )}
      </div>
    </dialog>
  );
}
export default function FlightsPage() {
  const { details } = useWebsiteDetails();
  const phone = normalizePhone(details?.phone1 || ""),
    call = normalizePhone(details?.phone2 || "") || phone;
  const [origin, setOrigin] = useState<Airport | null>(null),
    [destination, setDestination] = useState<Airport | null>(null);
  const [trip, setTrip] = useState<Query["trip_type"]>("one_way"),
    [date, setDate] = useState(""),
    [returnDate, setReturnDate] = useState("");
  const [minDate, setMinDate] = useState("");
  const [adults, setAdults] = useState(1),
    [children, setChildren] = useState(0),
    [infants, setInfants] = useState(0),
    [cabin, setCabin] = useState(1);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [result, setResult] = useState<Results | null>(null),
    [query, setQuery] = useState<Query | null>(null),
    [outbound, setOutbound] = useState<Flight | null>(null),
    [outboundResults, setOutboundResults] = useState<Results | null>(null);
  const [airlines, setAirlines] = useState<string[]>([]),
    [stops, setStops] = useState("all"),
    [maxPrice, setMaxPrice] = useState(""),
    [sort, setSort] = useState("recommended");
  const [modal, setModal] = useState<{
    flight: Flight;
    contact: boolean;
  } | null>(null);
  const [showFilters, setShowFilters] = useState(false),
    [limit, setLimit] = useState(15);
  const requestRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    setMinDate(todayIndia());
    return () => requestRef.current?.abort();
  }, []);
  function clearFilters() {
    setAirlines([]);
    setStops("all");
    setMaxPrice("");
    setSort("recommended");
    setLimit(15);
  }
  async function doSearch(input: Query, selected: Flight | null) {
    requestRef.current?.abort();
    const ctrl = new AbortController();
    requestRef.current = ctrl;
    setBusy(true);
    setError("");
    setModal(null);
    try {
      const response = await fetch(API + "/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: ctrl.signal,
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw Error(data.message || "Unable to search flights.");
      if (ctrl.signal.aborted) return;
      setResult(data);
      setQuery(input);
      setOutbound(selected);
      clearFilters();
      if (data.stage === "outbound") setOutboundResults(data);
      if (data.stage === "one_way") setOutboundResults(null);
      requestAnimationFrame(() =>
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      );
    } catch (e) {
      if (!ctrl.signal.aborted)
        setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      if (!ctrl.signal.aborted) setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!origin || !destination) {
      setError("Please select both airports from the suggestions.");
      return;
    }
    if (origin.code === destination.code) {
      setError("Origin and destination must be different.");
      return;
    }
    if (!date || date < todayIndia()) {
      setError("Please choose a valid departure date.");
      return;
    }
    if (trip === "round_trip" && (!returnDate || returnDate < date)) {
      setError("Please choose a valid return date.");
      return;
    }
    if (infants > adults || adults + children + infants > 9) {
      setError("Maximum 9 travellers and one lap infant per adult.");
      return;
    }
    void doSearch(
      {
        origin: origin.code,
        destination: destination.code,
        trip_type: trip,
        departure_date: date,
        return_date: trip === "round_trip" ? returnDate : undefined,
        adults,
        children,
        infants,
        cabin_class: cabin,
      },
      null,
    );
  }
  function selectFlight(f: Flight) {
    if (!query || !result || busy) return;
    if (result.stage === "outbound") {
      if (!f.departure_token) return;
      void doSearch({ ...query, departure_token: f.departure_token }, f);
    } else setModal({ flight: f, contact: true });
  }
  const availableAirlines = useMemo(
    () =>
      Array.from(
        new Set(
          (result?.flights || [])
            .map((f) => f.airline)
            .filter((a): a is string => !!a),
        ),
      ).sort(),
    [result],
  );
  const filtered = useMemo(() => {
    let f = (result?.flights || []).filter(
      (x) =>
        (!airlines.length || airlines.includes(x.airline || "")) &&
        (stops === "all" ||
          (stops === "2" ? x.stops >= 2 : x.stops === Number(stops))) &&
        (!maxPrice || (x.price !== null && x.price <= Number(maxPrice))),
    );
    if (sort === "price")
      f = f
        .slice()
        .sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === "duration")
      f = f
        .slice()
        .sort((a, b) => (a.duration ?? Infinity) - (b.duration ?? Infinity));
    if (sort === "departure")
      f = f
        .slice()
        .sort((a, b) =>
          a.departure_airport.time.localeCompare(b.departure_airport.time),
        );
    return f;
  }, [result, airlines, stops, maxPrice, sort]);
  const passengerSelect = (
    label: string,
    value: number,
    set: (n: number) => void,
    min: number,
    max: number,
  ) => (
    <label className="min-w-0 text-xs font-semibold text-[#536577]">
      {label}
      <select
        className={inputClass}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      >
        {Array.from({ length: max - min + 1 }, (_, i) => (
          <option key={i} value={i + min}>
            {i + min}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <main className="min-h-screen bg-[#f5f7f9] pb-14 font-sans text-[#102941]">
      <TravelSearchBreadcrumb kind="flight" />
      <div className="container-xl relative mt-4 sm:-mt-14">
        <form
          onSubmit={submit}
          className="relative z-20 rounded-2xl border border-[#e0e6ec] bg-white p-4 shadow-[0_12px_35px_rgba(16,41,65,0.09)] sm:p-6"
        >
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {(
              [
                ["one_way", "One Way"],
                ["round_trip", "Round Trip"],
              ] as const
            ).map(([v, title]) => (
              <button
                key={v}
                type="button"
                onClick={() => setTrip(v)}
                aria-pressed={trip === v}
                className={`rounded-full border px-4 py-2 text-sm font-medium transition ${trip === v ? "border-[#b99552] bg-[#fff7e7] text-[#8a6529]" : "border-[#e0e6ed] text-[#536577] hover:bg-slate-50"}`}
              >
                {title}
              </button>
            ))}
          </div>
          <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_40px_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.5fr)_40px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <AirportField
              title="From"
              selected={origin}
              onSelect={setOrigin}
              kind="from"
            />
            <button
              type="button"
              aria-label="Swap airports"
              onClick={() => {
                setOrigin(destination);
                setDestination(origin);
              }}
              className="mx-auto grid h-10 w-10 place-items-center rounded-full border border-[#ded5be] text-[#a67d34] transition hover:bg-[#fff5df]"
            >
              <ArrowLeftRight size={18} />
            </button>
            <AirportField
              title="To"
              selected={destination}
              onSelect={setDestination}
              kind="to"
            />
            <label className="text-xs font-semibold text-[#536577]">
              Departure
              <input
                className={inputClass}
                type="date"
                required
                min={minDate || undefined}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (returnDate < e.target.value) setReturnDate("");
                }}
              />
            </label>
            <label
              className={`text-xs font-semibold ${trip === "round_trip" ? "text-[#536577]" : "text-slate-400"}`}
            >
              Return
              <input
                className={
                  inputClass + " disabled:bg-[#f4f6f8] disabled:text-slate-400"
                }
                type="date"
                disabled={trip !== "round_trip"}
                required={trip === "round_trip"}
                min={date || minDate || undefined}
                value={trip === "round_trip" ? returnDate : ""}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-4 grid grid-cols-3 items-end gap-3 sm:grid-cols-6 xl:grid-cols-[1fr_1fr_1fr_1.6fr_1.4fr]">
            {passengerSelect(
              "Adults",
              adults,
              (n) => {
                setAdults(n);
                if (infants > n) setInfants(n);
              },
              1,
              9,
            )}
            {passengerSelect("Children", children, setChildren, 0, 8)}
            {passengerSelect("Infants (lap)", infants, setInfants, 0, adults)}
            <label className="col-span-3 min-w-0 text-xs font-semibold text-[#536577] xl:col-span-1">
              Travel class
              <select
                className={inputClass}
                value={cabin}
                onChange={(e) => setCabin(Number(e.target.value))}
              >
                {classes.map((c, i) => (
                  <option key={c} value={i + 1}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <button
              disabled={busy}
              type="submit"
              className="col-span-3 flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#c59a48] px-3 text-sm font-semibold text-[#102941] transition hover:bg-[#e2bd70] disabled:opacity-60 sm:col-span-6 xl:col-span-1"
              style={{ fontSize: 14, fontWeight: 700 }}
            >
              <Search size={18} className="shrink-0" />{" "}
              {busy ? "Searching…" : "Search Flights"}
            </button>
          </div>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </form>

        <section ref={resultRef} className="mt-9 scroll-mt-24">
          {!result && !busy ? (
            <div className="rounded-xl border border-[#e0e7ed] bg-white px-6 py-14 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#faf0da] text-[#a57c32]">
                <Plane size={26} />
              </div>
              <h2 className="mt-4 text-lg font-semibold">Search for flights</h2>
              <p className="mt-2 text-sm text-slate-500">
                Choose your airports and travel dates to see available fares.
              </p>
            </div>
          ) : null}
          {busy && (
            <div role="status" className="space-y-3">
              <div className="mb-5 text-sm font-semibold text-[#52657a]">
                Searching flight options…
              </div>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl bg-slate-200"
                />
              ))}
            </div>
          )}
          {!busy && result && query && (
            <>
              {result.stage === "return" && outbound && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#dac28d] bg-[#fff9ed] p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8a6529]">
                      Selected outbound
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {outbound.departure_airport.id}{" "}
                      {clock(outbound.departure_airport)} →{" "}
                      {outbound.arrival_airport.id}{" "}
                      {clock(outbound.arrival_airport)} · {outbound.airline}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery({ ...query, departure_token: undefined });
                      setResult(outboundResults);
                      setOutbound(null);
                      clearFilters();
                    }}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#8a6529]"
                  >
                    <ArrowLeft size={15} /> Change outbound
                  </button>
                </div>
              )}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-[24px] font-bold tracking-tight">
                    {result.stage === "return"
                      ? query.destination
                      : query.origin}{" "}
                    <span className="text-[#b58a41]">→</span>{" "}
                    {result.stage === "return"
                      ? query.origin
                      : query.destination}
                  </h2>
                  <p className="mt-1 text-sm text-[#667789]">
                    {filtered.length} flight options ·{" "}
                    {shortDate(
                      result.stage === "return"
                        ? query.return_date || ""
                        : query.departure_date,
                    )}{" "}
                    · {classes[query.cabin_class - 1]}
                  </p>
                  {result.stage === "outbound" && (
                    <p className="mt-2 text-xs text-[#8a6529]">
                      Choose an outbound flight to view return options.
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFilters((v) => !v)}
                    className="flex items-center gap-2 rounded-lg border border-[#dce4ea] bg-white px-3 py-2.5 text-xs font-semibold lg:hidden"
                  >
                    <Filter size={15} /> Filters
                  </button>
                  <select
                    aria-label="Sort flights"
                    className="rounded-lg border border-[#dce4ea] bg-white px-3 py-2.5 text-xs font-medium"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      setLimit(15);
                    }}
                  >
                    <option value="recommended">Recommended</option>
                    <option value="price">Lowest price</option>
                    <option value="duration">Shortest duration</option>
                    <option value="departure">Departure time</option>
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
                      onClick={clearFilters}
                      type="button"
                      className="text-xs font-semibold text-[#9a722e]"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="mt-5 border-t border-[#e9edf1] pt-5">
                    <p className="mb-3 text-sm font-semibold">Stops</p>
                    <div className="space-y-3">
                      {[
                        ["all", "All flights"],
                        ["0", "Non-stop"],
                        ["1", "1 stop"],
                        ["2", "2+ stops"],
                      ].map(([v, l]) => (
                        <label
                          key={v}
                          className="flex items-center gap-2 text-sm text-[#52657a]"
                        >
                          <input
                            type="radio"
                            name="stops"
                            checked={stops === v}
                            onChange={() => {
                              setStops(v);
                              setLimit(15);
                            }}
                            className="accent-[#b58a40]"
                          />
                          {l}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 border-t border-[#e9edf1] pt-5">
                    <p className="mb-3 text-sm font-semibold">Airlines</p>
                    <div className="space-y-3">
                      {availableAirlines.map((a) => (
                        <label
                          key={a}
                          className="flex items-center gap-2 text-sm text-[#52657a]"
                        >
                          <input
                            type="checkbox"
                            checked={airlines.includes(a)}
                            onChange={() => {
                              setAirlines((v) =>
                                v.includes(a)
                                  ? v.filter((x) => x !== a)
                                  : [...v, a],
                              );
                              setLimit(15);
                            }}
                            className="accent-[#b58a40]"
                          />
                          {a}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 border-t border-[#e9edf1] pt-5">
                    <label className="text-sm font-semibold">
                      Maximum fare (₹)
                      <input
                        value={maxPrice}
                        type="number"
                        min={0}
                        onChange={(e) => {
                          setMaxPrice(e.target.value);
                          setLimit(15);
                        }}
                        placeholder="Any price"
                        className={inputClass}
                      />
                    </label>
                  </div>
                </aside>
                <div className="min-w-0 space-y-3">
                  {filtered.length ? (
                    filtered
                      .slice(0, limit)
                      .map((flight, i) => (
                        <FlightCard
                          key={
                            (flight.booking_token ||
                              flight.departure_token ||
                              "flight") +
                            "-" +
                            i
                          }
                          flight={flight}
                          stage={result.stage}
                          adults={query.adults}
                          children={query.children}
                          infants={query.infants}
                          onDetails={() =>
                            setModal({
                              flight,
                              contact: result.stage !== "outbound",
                            })
                          }
                          onSelect={() => selectFlight(flight)}
                        />
                      ))
                  ) : (
                    <div className="rounded-xl border border-[#e0e7ed] bg-white p-10 text-center">
                      <h3 className="text-lg font-semibold">
                        No matching flights
                      </h3>
                      <p className="mt-2 text-sm text-slate-500">
                        Try changing your dates or filters.
                      </p>
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-4 rounded-lg border px-4 py-2 text-sm font-semibold"
                      >
                        Reset filters
                      </button>
                    </div>
                  )}
                  {filtered.length > limit && (
                    <button
                      type="button"
                      onClick={() => setLimit((v) => v + 15)}
                      className="mx-auto block rounded-lg border border-[#d8c38f] bg-white px-6 py-3 text-sm font-semibold hover:bg-[#fff9ed]"
                    >
                      Load more flights
                    </button>
                  )}
                  <p className="pt-1 text-xs leading-5 text-slate-500">
                    Fares from search results are indicative and subject to
                    availability. Confirm final price before booking.
                  </p>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
      {modal && query && (
        <FlightDetails
          key={
            modal.flight.booking_token ||
            modal.flight.departure_token ||
            "details"
          }
          flight={modal.flight}
          outbound={result?.stage === "return" ? outbound : null}
          query={query}
          showContact={modal.contact}
          onClose={() => setModal(null)}
          phone={phone}
          call={call}
        />
      )}
    </main>
  );
}
