"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { serviceTabs, locations, type Service } from "@/lib/data";
import {
  ArrowRightLeft,
  BusFront,
  CarFront,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Hotel,
  Landmark,
  MapPin,
  Palmtree,
  Plane,
  Search,
  TrainFront,
  Users,
  X,
} from "lucide-react";

const serviceIcons = [
  CarFront,
  Hotel,
  Landmark,
  Palmtree,
  Plane,
  TrainFront,
  BusFront,
];
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const dateAfter = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

type LocationProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
};
function LocationField({
  label,
  value,
  onChange,
  placeholder = "Enter city or airport",
  required = true,
}: LocationProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const term = value.trim().toLowerCase();
  const matches = term
    ? locations
        .filter((l) =>
          `${l.city} ${l.code} ${l.subtitle}`.toLowerCase().includes(term),
        )
        .slice(0, 6)
    : locations.slice(0, 6);

  useEffect(() => {
    function closeOutside(e: MouseEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  return (
    <div ref={root} className="relative min-w-0">
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        {label}
      </label>
      <div className="relative">
        <MapPin
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          placeholder={placeholder}
          autoComplete="off"
          required={required}
          className="h-12 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-[13px] font-medium text-[#17324d] outline-none placeholder:font-normal placeholder:text-slate-400 focus:border-[#c39446] focus:ring-2 focus:ring-amber-100"
        />
      </div>
      {open && matches.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-[70] mt-1 max-h-60 overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
          {matches.map((l) => (
            <button
              key={l.code}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange(`${l.city} (${l.code})`);
                setOpen(false);
              }}
              className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-[#f6f8fa]"
            >
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#bc8b39]" />
              <span className="min-w-0">
                <span className="block text-[13px] font-semibold text-[#17324d]">
                  {l.city}{" "}
                  <span className="font-normal text-slate-400">({l.code})</span>
                </span>
                <span className="block text-[11px] text-slate-500">
                  {l.subtitle}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type InputBoxProps = { label: string; children: ReactNode; icon?: ReactNode };
function InputBox({ label, children, icon }: InputBoxProps) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        {children}
      </div>
    </div>
  );
}
const inputStyle =
  "h-12 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-[#17324d] outline-none focus:border-[#c39446] focus:ring-2 focus:ring-amber-100";
const paddedInputStyle = `${inputStyle} pl-10`;
function SelectBox({
  label,
  value,
  onChange,
  choices,
  icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  choices: string[];
  icon?: ReactNode;
}) {
  return (
    <InputBox label={label} icon={icon}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${icon ? paddedInputStyle : inputStyle} appearance-none pr-8`}
      >
        {choices.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <ChevronDown
        size={15}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </InputBox>
  );
}
function DateBox({
  label,
  value,
  onChange,
  min,
  required = true,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  min: string;
  required?: boolean;
}) {
  return (
    <InputBox label={label}>
      <input
        type="date"
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={inputStyle}
      />
    </InputBox>
  );
}
function ChoiceChips({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-[#f3f6f8] p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={value === option}
          className={`rounded-md px-3 py-1.5 text-[12px] font-medium transition ${value === option ? "bg-white text-[#133653] shadow-sm" : "text-slate-500 hover:text-[#133653]"}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

export default function SearchWidget() {
  const [service, setService] = useState<Service>("Cabs");
  const [trip, setTrip] = useState("One way");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // Keep the server render deterministic; initialize local dates in the browser.
  const [today, setToday] = useState("");
  const [departure, setDeparture] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [checkOut, setCheckOut] = useState("");

  useEffect(() => {
    const currentDay = localToday();
    const nextDay = dateAfter(currentDay, 1);
    setToday(currentDay);
    setDeparture(currentDay);
    setReturnDate(nextDay);
    setCheckOut(nextDay);
  }, []);
  const [time, setTime] = useState("09:00");
  const [passengers, setPassengers] = useState("2 Travellers");
  const [travelClass, setTravelClass] = useState("Economy");
  const [cabType, setCabType] = useState("All Cabs");
  const [rooms, setRooms] = useState("1 Room · 2 Adults");
  const [quota, setQuota] = useState("General");
  const [budget, setBudget] = useState("Any Budget");
  const [duration, setDuration] = useState("Any Duration");
  const [notice, setNotice] = useState("");
  const isTwoWay =
    (service === "Cabs" || service === "Flights") && trip === "Round trip";

  function chooseService(next: Service) {
    setService(next);
    setFrom("");
    setTo("");
    setTrip("One way");
    setNotice("");
    setCabType("All Cabs");
    setTravelClass(next === "Trains" ? "All Classes" : "Economy");
  }
  function updateDeparture(value: string) {
    setDeparture(value);
    if (!value) return;
    if (returnDate < value) setReturnDate(dateAfter(value, 1));
    if (checkOut <= value) setCheckOut(dateAfter(value, 1));
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!today || !departure) {
      setNotice("Please select a travel date.");
      return;
    }
    if (
      from &&
      to &&
      from.trim().toLowerCase() === to.trim().toLowerCase() &&
      ["Cabs", "Flights", "Trains", "Buses"].includes(service)
    ) {
      setNotice(
        "Pickup and destination must be different. Please update your selection.",
      );
      return;
    }
    if (isTwoWay && returnDate < departure) {
      setNotice("Return date cannot be earlier than departure date.");
      return;
    }
    if (service === "Hotels" && checkOut <= departure) {
      setNotice("Check-out must be after check-in.");
      return;
    }
    setNotice(
      `${service} search details captured for this UI demo. Live availability and bookings will be connected later.`,
    );
  }

  return (
    <section
      id="search"
      aria-label="Travel search"
      className="relative z-20 overflow-visible rounded-2xl border border-slate-100 bg-white shadow-[0_16px_50px_rgba(21,47,70,.13)]"
    >
      <div className="flex overflow-x-auto border-b border-slate-100 px-2 sm:px-6">
        {serviceTabs.map((item, i) => {
          const Icon = serviceIcons[i];
          const active = service === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={active}
              onClick={() => chooseService(item)}
              className={`flex min-w-[104px] flex-1 shrink-0 items-center justify-center gap-2 border-b-[3px] px-2 py-4 text-[12px] font-semibold transition-colors sm:min-w-[118px] sm:py-[19px] sm:text-[13px] ${active ? "border-[#c48c35] text-[#11334f]" : "border-transparent text-slate-500 hover:bg-slate-50 hover:text-[#11334f]"}`}
            >
              <Icon
                size={18}
                strokeWidth={active ? 2.3 : 1.8}
                className={active ? "text-[#bc8531]" : "text-slate-400"}
              />
              <span>{item}</span>
            </button>
          );
        })}
      </div>
      <form onSubmit={submit} className="px-4 pb-5 pt-5 sm:px-7 sm:pb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-[#122f49]">
              {service === "Cabs"
                ? "Book your cab"
                : service === "Hotels"
                  ? "Find your perfect stay"
                  : service === "Tirth Yatra"
                    ? "Explore Tirth Yatra"
                    : service === "Holidays"
                      ? "Find holiday packages"
                      : service === "Flights"
                        ? "Search flights"
                        : service === "Trains"
                          ? "Search trains"
                          : "Search buses"}
            </h2>
            <p className="mt-0.5 text-[12px] text-slate-500">
              Plan your journey with Varu Shreya
            </p>
          </div>
          {(service === "Cabs" || service === "Flights") && (
            <ChoiceChips
              value={trip}
              options={["One way", "Round trip"]}
              onChange={(v) => {
                setTrip(v);
                setNotice("");
              }}
            />
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {service === "Cabs" && (
            <>
              <div className="relative lg:col-span-1">
                <LocationField
                  label="From"
                  value={from}
                  onChange={setFrom}
                  placeholder="Pickup city"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFrom(to);
                    setTo(from);
                  }}
                  aria-label="Swap pickup and drop"
                  title="Swap locations"
                  className="absolute -right-[21px] top-[30px] z-20 hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-[#b58335] shadow-sm hover:bg-amber-50 lg:flex"
                >
                  <ArrowRightLeft size={15} />
                </button>
              </div>
              <LocationField
                label="To"
                value={to}
                onChange={setTo}
                placeholder="Drop city"
              />
              <DateBox
                label="Pickup date"
                value={departure}
                onChange={updateDeparture}
                min={today}
              />
              <InputBox label="Pickup time" icon={<Clock3 size={16} />}>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                  className={paddedInputStyle}
                />
              </InputBox>
              {isTwoWay && (
                <DateBox
                  label="Return date"
                  value={returnDate}
                  onChange={setReturnDate}
                  min={departure}
                />
              )}
              <SelectBox
                label="Cab type"
                value={cabType}
                onChange={setCabType}
                choices={["All Cabs", "Sedan", "SUV", "Tempo Traveller"]}
              />
              <SelectBox
                label="Passengers"
                value={passengers}
                onChange={setPassengers}
                choices={[
                  "1 Traveller",
                  "2 Travellers",
                  "3 Travellers",
                  "4 Travellers",
                  "6 Travellers",
                ]}
                icon={<Users size={16} />}
              />
            </>
          )}
          {service === "Hotels" && (
            <>
              <LocationField
                label="City / Destination"
                value={to}
                onChange={setTo}
                placeholder="Where are you going?"
              />
              <DateBox
                label="Check-in"
                value={departure}
                onChange={updateDeparture}
                min={today}
              />
              <DateBox
                label="Check-out"
                value={checkOut}
                onChange={setCheckOut}
                min={departure ? dateAfter(departure, 1) : ""}
              />
              <SelectBox
                label="Rooms & guests"
                value={rooms}
                onChange={setRooms}
                choices={[
                  "1 Room · 2 Adults",
                  "1 Room · 1 Adult",
                  "2 Rooms · 4 Adults",
                  "3 Rooms · 6 Adults",
                ]}
                icon={<Users size={16} />}
              />
            </>
          )}
          {(service === "Tirth Yatra" || service === "Holidays") && (
            <>
              <LocationField
                label="Destination"
                value={to}
                onChange={setTo}
                required={false}
                placeholder="All destinations"
              />
              <LocationField
                label="Departure city"
                value={from}
                onChange={setFrom}
                required={false}
                placeholder="Any city"
              />
              <DateBox
                label="Travel date"
                value={departure}
                onChange={updateDeparture}
                min={today}
                required={false}
              />
              <SelectBox
                label="Travellers"
                value={passengers}
                onChange={setPassengers}
                choices={[
                  "1 Traveller",
                  "2 Travellers",
                  "3 Travellers",
                  "4 Travellers",
                  "6 Travellers",
                ]}
                icon={<Users size={16} />}
              />
              <SelectBox
                label="Budget / person"
                value={budget}
                onChange={setBudget}
                choices={[
                  "Any Budget",
                  "Under ₹10,000",
                  "₹10,000 – ₹25,000",
                  "₹25,000 – ₹50,000",
                  "₹50,000+",
                ]}
              />
              <SelectBox
                label="Duration"
                value={duration}
                onChange={setDuration}
                choices={[
                  "Any Duration",
                  "1–3 Days",
                  "4–6 Days",
                  "7–10 Days",
                  "10+ Days",
                ]}
              />
            </>
          )}
          {service === "Flights" && (
            <>
              <LocationField
                label="From"
                value={from}
                onChange={setFrom}
                placeholder="Departure airport"
              />
              <LocationField
                label="To"
                value={to}
                onChange={setTo}
                placeholder="Arrival airport"
              />
              <DateBox
                label="Departure"
                value={departure}
                onChange={updateDeparture}
                min={today}
              />
              {isTwoWay ? (
                <DateBox
                  label="Return"
                  value={returnDate}
                  onChange={setReturnDate}
                  min={departure}
                />
              ) : (
                <SelectBox
                  label="Cabin class"
                  value={travelClass}
                  onChange={setTravelClass}
                  choices={[
                    "Economy",
                    "Premium Economy",
                    "Business",
                    "First Class",
                  ]}
                />
              )}
              <SelectBox
                label="Travellers"
                value={passengers}
                onChange={setPassengers}
                choices={[
                  "1 Traveller",
                  "2 Travellers",
                  "3 Travellers",
                  "4 Travellers",
                ]}
                icon={<Users size={16} />}
              />
              {isTwoWay && (
                <SelectBox
                  label="Cabin class"
                  value={travelClass}
                  onChange={setTravelClass}
                  choices={[
                    "Economy",
                    "Premium Economy",
                    "Business",
                    "First Class",
                  ]}
                />
              )}
            </>
          )}
          {service === "Trains" && (
            <>
              <LocationField
                label="From"
                value={from}
                onChange={setFrom}
                placeholder="Departure station"
              />
              <LocationField
                label="To"
                value={to}
                onChange={setTo}
                placeholder="Arrival station"
              />
              <DateBox
                label="Journey date"
                value={departure}
                onChange={updateDeparture}
                min={today}
              />
              <SelectBox
                label="Class"
                value={travelClass === "Economy" ? "All Classes" : travelClass}
                onChange={setTravelClass}
                choices={[
                  "All Classes",
                  "1A",
                  "2A",
                  "3A",
                  "Sleeper (SL)",
                  "Chair Car (CC)",
                ]}
              />
              <SelectBox
                label="Quota"
                value={quota}
                onChange={setQuota}
                choices={["General", "Tatkal", "Ladies", "Senior Citizen"]}
              />
              <SelectBox
                label="Travellers"
                value={passengers}
                onChange={setPassengers}
                choices={[
                  "1 Traveller",
                  "2 Travellers",
                  "3 Travellers",
                  "4 Travellers",
                ]}
                icon={<Users size={16} />}
              />
            </>
          )}
          {service === "Buses" && (
            <>
              <LocationField
                label="From"
                value={from}
                onChange={setFrom}
                placeholder="Departure city"
              />
              <LocationField
                label="To"
                value={to}
                onChange={setTo}
                placeholder="Arrival city"
              />
              <DateBox
                label="Journey date"
                value={departure}
                onChange={updateDeparture}
                min={today}
              />
              <SelectBox
                label="Passengers"
                value={passengers}
                onChange={setPassengers}
                choices={[
                  "1 Traveller",
                  "2 Travellers",
                  "3 Travellers",
                  "4 Travellers",
                ]}
                icon={<Users size={16} />}
              />
              <SelectBox
                label="Bus type"
                value={cabType === "All Cabs" ? "All Buses" : cabType}
                onChange={setCabType}
                choices={[
                  "All Buses",
                  "AC Sleeper",
                  "Non-AC Sleeper",
                  "AC Seater",
                  "Volvo",
                ]}
              />
            </>
          )}
        </div>
        <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 text-[11px] text-slate-500">
            <CheckCircle2 size={14} className="text-emerald-600" /> Simple
            search · Personal travel assistance
          </span>
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#dfaa43] px-7 text-[13px] font-bold text-[#112d46] transition hover:bg-[#efba53] sm:w-auto"
          >
            <Search size={17} /> Search {service}
          </button>
        </div>
        {notice && (
          <div
            role="status"
            className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2.5 text-[12px] text-[#6a4c1a]"
          >
            <span>{notice}</span>
            <button
              type="button"
              aria-label="Close message"
              onClick={() => setNotice("")}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
