"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Compass,
  Headphones,
  Home,
  Luggage,
  MapPin,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  XCircle,
} from "lucide-react";

type TripStatus = "Upcoming" | "Completed" | "Cancelled";
type Tab = "All Trips" | TripStatus;
type Trip = {
  id: string;
  title: string;
  category: string;
  image: string;
  date: string;
  duration: string;
  location: string;
  travellers: number;
  amount: number;
  status: TripStatus;
  slug: string;
};

// Static demo bookings only. Never display these as real customer records.
const sampleTrips: Trip[] = [
  {
    id: "VS-2027-001",
    title: "Char Dham Yatra",
    category: "Tirth Yatra",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=900&q=85",
    date: "11 May 2027",
    duration: "11 Days / 10 Nights",
    location: "Haridwar / Delhi",
    travellers: 2,
    amount: 80600,
    status: "Upcoming",
    slug: "char-dham-yatra-10-nights",
  },
  {
    id: "VS-2026-002",
    title: "Rajasthan Holiday",
    category: "Holiday Package",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=900&q=85",
    date: "12 October 2026",
    duration: "5 Days / 4 Nights",
    location: "Jaipur",
    travellers: 2,
    amount: 29998,
    status: "Completed",
    slug: "",
  },
  {
    id: "VS-2026-003",
    title: "Kerala Backwaters",
    category: "Holiday Package",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=900&q=85",
    date: "18 September 2026",
    duration: "5 Days / 4 Nights",
    location: "Kerala",
    travellers: 2,
    amount: 33998,
    status: "Cancelled",
    slug: "",
  },
];
const tabs: Tab[] = ["All Trips", "Upcoming", "Completed", "Cancelled"];
const badgeStyles: Record<TripStatus, string> = {
  Upcoming: "bg-[#edf8f1] text-[#287b50] border-[#d6eadf]",
  Completed: "bg-[#eef5fc] text-[#32658a] border-[#d7e4f0]",
  Cancelled: "bg-[#fff2f1] text-[#b54b44] border-[#f3dbd7]",
};

export default function MyTrips() {
  const [demoMode, setDemoMode] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("All Trips");
  const [search, setSearch] = useState("");
  const trips = demoMode ? sampleTrips : [];
  const visible = useMemo(
    () =>
      trips.filter(
        (trip) =>
          (activeTab === "All Trips" || trip.status === activeTab) &&
          `${trip.title} ${trip.id} ${trip.location} ${trip.category}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
      ),
    [trips, activeTab, search],
  );
  const count = (tab: Tab) =>
    tab === "All Trips"
      ? trips.length
      : trips.filter((t) => t.status === tab).length;

  return (
    <main className="min-h-[70vh] bg-[#f8fafc] pb-14 text-[#102941]">
      {/* MY TRIPS IMAGE BREADCRUMB */}
      <section
        className="relative flex min-h-[210px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[245px]"
        aria-labelledby="my-trips-breadcrumb-heading"
      >
        {/* Background Image */}
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1800&q=85"
            alt="Rajasthan travel destination"
            className="h-full w-full object-cover object-center"
          />

          {/* Navy overlay */}
          <div className="absolute inset-0 bg-[#071b31]/65" />
        </div>

        {/* Centered Content */}
        <div className="relative z-10 mx-auto w-full max-w-[1100px] px-5 py-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#efbd59]/65 bg-[#d7a133]/15 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#ffd072]">
            <Luggage size={13} />
            YOUR TRAVEL SPACE
          </span>

          <h1
            id="my-trips-breadcrumb-heading"
            className="mt-4 text-[27px] font-bold leading-tight tracking-tight text-white sm:text-[34px] md:text-[38px]"
          >
            My Trips & Bookings
          </h1>

          <p className="mx-auto mt-3 max-w-[590px] text-[12px] leading-6 text-white/85 sm:text-[13px]">
            View your travel plans, manage bookings and explore upcoming
            journeys.
          </p>

          <nav
            aria-label="Breadcrumb"
            className="mt-5 flex items-center justify-center gap-2 text-[12px] text-white/80"
          >
            <Link href="/" className="transition hover:text-[#f5c76a]">
              Home
            </Link>

            <ChevronRight size={13} className="text-white/60" />

            <span aria-current="page" className="font-semibold text-white">
              My Trips
            </span>
          </nav>
        </div>
      </section>

      <div className="mx-auto max-w-[1320px] px-4 pt-7 sm:px-6 lg:px-8">
        {/* Editorial title rather than a heavy dashboard banner */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.17em] text-[#b4822e]">
              <span className="h-[2px] w-6 bg-[#d6a343]" /> YOUR TRAVEL SPACE
            </div>
            <h1 className="text-[26px] font-bold tracking-[-.035em] sm:text-[31px]">
              My Trips <span className="text-[#c18e35]">& Bookings</span>
            </h1>
            <p className="mt-1.5 text-[12px] leading-5 text-[#66798d] sm:text-[13px]">
              Your journeys, booking details and travel plans — all in one
              place.
            </p>
          </div>
          <Link
            href="/packages"
            className="inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-[#102941] px-4 text-[12px] font-semibold text-white hover:bg-[#1b4462]"
          >
            Explore Packages <ArrowRight size={15} />
          </Link>
        </div>

        {/* Compact demo indicator. Backend authentication is not simulated. */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#f0dfbe] bg-[#fffaf0] px-4 py-2.5">
          <p className="text-[11px] leading-5 text-[#84632c]">
            <strong>Design preview:</strong> Sample trips only — no real account
            or booking data is loaded.
          </p>
          <button
            type="button"
            onClick={() => {
              setDemoMode((v) => !v);
              setActiveTab("All Trips");
              setSearch("");
            }}
            className="rounded-md border border-[#e9d4a8] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#926824] hover:bg-[#fff4de]"
          >
            {demoMode ? "Preview Empty State" : "Preview Sample Trips"}
          </button>
        </div>

        {/* Filter toolbar */}
        <div className="rounded-[14px] border border-[#e2e9ef] bg-white">
          <div className="flex flex-col justify-between gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-[#fff5e4] text-[#b78530]">
                <Luggage size={18} />
              </span>
              <div>
                <h2 className="text-[15px] font-bold">Your Bookings</h2>
                <p className="text-[11px] text-[#8996a5]">
                  Browse and filter your journeys
                </p>
              </div>
            </div>
            <label className="relative block w-full sm:w-[300px]">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#8798a9]"
              />
              <span className="sr-only">Search trips</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search package, city or booking ID"
                className="h-10 w-full rounded-[8px] border border-[#dfe7ee] bg-[#fbfcfd] pl-9 pr-3 text-[12px] outline-none placeholder:text-[#9baabc] focus:border-[#c49a4a]"
              />
            </label>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto border-t border-[#eff2f5] px-3 sm:px-5">
            <SlidersHorizontal
              size={15}
              className="mr-2 shrink-0 text-[#bd8d3a]"
            />
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                aria-pressed={activeTab === tab}
                className={`relative flex shrink-0 items-center gap-2 px-3 py-3.5 text-[12px] font-semibold transition-colors ${activeTab === tab ? "text-[#102941] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:bg-[#d5a33f]" : "text-[#7a8a9d] hover:text-[#102941]"}`}
              >
                {tab}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === tab ? "bg-[#fff3de] text-[#a7792b]" : "bg-[#f1f4f7] text-[#8b9aab]"}`}
                >
                  {count(tab)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {visible.map((trip) => (
            <article
              key={trip.id}
              className="group overflow-hidden rounded-[14px] border border-[#e1e8ef] bg-white transition-colors hover:border-[#d6b579]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eef1f4] bg-[#fcfdfe] px-4 py-2.5 sm:px-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-semibold tracking-wide text-[#6b7e90]">
                    {trip.category}
                  </span>
                  <span className="text-[#d1d9e0]">|</span>
                  <span className="text-[#7a8b9d]">
                    Booking ID{" "}
                    <b className="font-semibold text-[#203a51]">{trip.id}</b>
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${badgeStyles[trip.status]}`}
                >
                  {trip.status === "Upcoming" ? (
                    <Clock3 size={12} />
                  ) : trip.status === "Completed" ? (
                    <CheckCircle2 size={12} />
                  ) : (
                    <XCircle size={12} />
                  )}{" "}
                  {trip.status}
                </span>
              </div>
              <div className="grid gap-4 p-4 sm:grid-cols-[185px_minmax(0,1fr)] sm:gap-5 sm:p-5">
                <div className="h-[180px] overflow-hidden rounded-[10px] bg-[#e9eef2] sm:h-[142px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={trip.image}
                    alt={`${trip.title} destination`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
                  />
                </div>
                <div className="flex min-w-0 flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-[17px] font-bold tracking-[-.02em] sm:text-[18px]">
                      {trip.title}
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-[#65788d] sm:text-[12px]">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} className="text-[#be8d35]" />
                        {trip.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={14} className="text-[#be8d35]" />
                        {trip.duration}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} className="text-[#be8d35]" />
                        {trip.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} className="text-[#be8d35]" />
                        {trip.travellers} Travellers
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#eef1f4] pt-3">
                    <div>
                      <p className="text-[10px] text-[#8794a4]">
                        Booking amount (demo)
                      </p>
                      <p className="mt-0.5 text-[18px] font-bold tracking-tight">
                        ₹{trip.amount.toLocaleString("en-IN")}
                      </p>
                    </div>
                    {trip.slug ? (
                      <Link
                        href={`/packages/${trip.slug}`}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#d6b16d] px-4 text-[11px] font-bold text-[#956a27] hover:bg-[#fffaf1]"
                      >
                        View Package <ArrowRight size={13} />
                      </Link>
                    ) : (
                      <span className="text-[11px] text-[#8b99a9]">
                        Booking details available after API integration
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
          {visible.length === 0 && (
            <div className="rounded-[15px] border border-[#e2e9f0] bg-white px-5 py-12 text-center sm:py-14">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#fff4e0] text-[#b6842c]">
                <Luggage size={25} />
              </span>
              <h3 className="mt-4 text-[18px] font-bold">
                {search || activeTab !== "All Trips"
                  ? "No trips match your filters"
                  : "Your journeys will appear here"}
              </h3>
              <p className="mx-auto mt-2 max-w-[430px] text-[12px] leading-6 text-[#768699]">
                {search || activeTab !== "All Trips"
                  ? "Try another search or choose All Trips."
                  : "Once customer login and booking APIs are connected, your confirmed journeys will be listed here."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {(search || activeTab !== "All Trips") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setActiveTab("All Trips");
                    }}
                    className="rounded-lg border border-[#dce4eb] px-4 py-2.5 text-[11px] font-semibold"
                  >
                    Clear Filters
                  </button>
                )}
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#102941] px-4 py-2.5 text-[11px] font-semibold text-white"
                >
                  Explore Packages <ArrowRight size={13} />
                </Link>
                {!demoMode && (
                  <Link
                    href="/login"
                    className="rounded-lg border border-[#dce4eb] px-4 py-2.5 text-[11px] font-semibold"
                  >
                    Customer Login
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-3 rounded-[14px] border border-[#e5ebf0] bg-white px-5 py-5 sm:grid-cols-3 sm:gap-6">
          {[
            {
              icon: ShieldCheck,
              title: "Booking Assistance",
              desc: "Help with your travel plans",
            },
            {
              icon: Headphones,
              title: "Travel Support",
              desc: "Assistance whenever needed",
            },
            {
              icon: Compass,
              title: "Explore More",
              desc: "Discover new destinations",
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff6e8] text-[#b6842d]">
                <Icon size={18} />
              </span>
              <div>
                <p className="text-[12px] font-bold">{title}</p>
                <p className="text-[11px] text-[#8190a1]">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
