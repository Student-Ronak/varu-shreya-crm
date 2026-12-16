"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Home,
  MapPin,
  MessageCircle,
  Phone,
  Users,
  X,
  Info,
  Headphones,
  ShieldCheck,
  Star,
  BedDouble,
  Utensils,
  CarFront,
  Mountain,
  Route,
  Mail,
  Send,
  Images,
  BadgeCheck,
  ClipboardList,
  HelpCircle,
} from "lucide-react";

type Day = { title: string; description: string };
type Package = {
  slug: string;
  title: string;
  category: string;
  days: number;
  nights: number;
  price: number;
  boarding: string;
  route: string;
  overview: string;
  images: string[];
  highlights: string[];
  itinerary: Day[];
  includes: string[];
  excludes: string[];
  notes: string[];
};

// Static demo content. Replace with data fetched from your Express API later.
// Descriptions / itineraries are illustrative, not confirmed operator schedules.
const packages: Package[] = [
  {
    slug: "char-dham-yatra-10-nights",
    title: "Char Dham Yatra",
    category: "Tirth Yatra",
    days: 11,
    nights: 10,
    price: 40300,
    boarding: "Haridwar / Delhi",
    route: "Yamunotri · Gangotri · Kedarnath · Badrinath",
    overview:
      "Discover Uttarakhand's sacred Char Dham circuit with a carefully planned route, comfortable stays and travel assistance. The itinerary shown is a sample; final arrangements are confirmed with your quotation.",
    images: [
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=85",
      "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=85",
      "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1200&q=85",
    ],
    highlights: [
      "Four sacred destinations",
      "Mountain journeys",
      "Planned overnight stays",
      "Travel assistance",
    ],
    itinerary: [
      {
        title: "Arrival and journey briefing",
        description:
          "Meet at the confirmed boarding location. Receive route, hotel and travel instructions.",
      },
      {
        title: "Journey into the mountains",
        description:
          "Travel towards the Uttarakhand pilgrimage circuit, with breaks and overnight accommodation as confirmed.",
      },
      {
        title: "Yamunotri region",
        description:
          "Continue towards Yamunotri and complete the planned visit subject to local conditions.",
      },
      {
        title: "Gangotri region",
        description:
          "Travel towards Gangotri with scheduled stops and a planned darshan window.",
      },
      {
        title: "Kedarnath region",
        description:
          "Proceed towards the Kedarnath sector. Trek and local transport arrangements depend on package inclusions.",
      },
      {
        title: "Badrinath region",
        description:
          "Continue towards Badrinath for the scheduled temple visit.",
      },
      {
        title: "Return journey",
        description:
          "Return through the designated route and finish at the confirmed drop location.",
      },
    ],
    includes: [
      "Accommodation as specified in final quotation",
      "Meals as stated in the selected plan",
      "Transfers and sightseeing as per confirmed itinerary",
      "Tour coordination",
    ],
    excludes: [
      "Personal expenses and shopping",
      "Extra meals or services not listed",
      "Helicopter / pony / palki services unless stated",
      "Medical costs and travel insurance",
    ],
    notes: [
      "Departure dates and seat availability require confirmation.",
      "Mountain travel depends on weather and local regulations.",
      "Medical fitness and ID documents may be required.",
    ],
  },
  {
    slug: "mathura-vrindavan-darshan",
    title: "Mathura–Vrindavan Darshan",
    category: "Tirth Yatra",
    days: 3,
    nights: 2,
    price: 8990,
    boarding: "Agra / Delhi",
    route: "Mathura · Vrindavan · Govardhan",
    overview:
      "Explore the spiritual destinations of Braj with a flexible, family-friendly travel plan. Visits and timings shown below are illustrative.",
    images: [
      "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=1400&q=85",
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=85",
    ],
    highlights: [
      "Temple visits",
      "Braj sightseeing",
      "Family-friendly plan",
      "Flexible dates",
    ],
    itinerary: [
      {
        title: "Arrive in Mathura",
        description:
          "Check in and explore select Mathura temples subject to opening hours.",
      },
      {
        title: "Vrindavan Darshan",
        description:
          "Planned temple visits and local sightseeing around Vrindavan.",
      },
      {
        title: "Braj excursion and departure",
        description: "Optional nearby visits followed by return travel.",
      },
    ],
    includes: [
      "Accommodation as quoted",
      "Planned local transfers",
      "Trip assistance",
    ],
    excludes: ["Personal purchases", "Extra meals", "Optional activities"],
    notes: [
      "Temple entry and darshan timings can change.",
      "Actual pickup points are confirmed before travel.",
    ],
  },
  {
    slug: "kashi-prayag-gaya-yatra",
    title: "Kashi–Prayag–Gaya Yatra",
    category: "Tirth Yatra",
    days: 6,
    nights: 5,
    price: 21500,
    boarding: "Varanasi / Agra",
    route: "Varanasi · Prayagraj · Gaya",
    overview:
      "A spiritual circuit featuring sacred destinations and riverfront experiences. Final hotel, route and visit details are shared in the approved itinerary.",
    images: [
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1400&q=85",
      "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1200&q=85",
    ],
    highlights: [
      "Sacred city circuit",
      "Ganga riverfront",
      "Temple visits",
      "Coordinated transfers",
    ],
    itinerary: [
      {
        title: "Varanasi arrival",
        description:
          "Arrival and hotel check-in, followed by planned local sightseeing.",
      },
      {
        title: "Varanasi visits",
        description:
          "Temple visits and riverfront activities, subject to local timings.",
      },
      {
        title: "Prayagraj visit",
        description: "Transfer to Prayagraj and visit selected sacred sites.",
      },
      {
        title: "Gaya journey",
        description: "Proceed towards Gaya for planned visits.",
      },
      {
        title: "Further sightseeing",
        description: "Additional visits based on the approved itinerary.",
      },
      {
        title: "Return",
        description: "Checkout and drop at the agreed destination.",
      },
    ],
    includes: [
      "Accommodation as quoted",
      "Transfers on specified routes",
      "Tour coordination",
    ],
    excludes: [
      "Personal expenses",
      "Optional rituals and donations",
      "Any service not quoted",
    ],
    notes: [
      "Temple visits depend on local opening hours.",
      "Final departure and return times are confirmed after enquiry.",
    ],
  },
];

const rupees = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-[#d9e2ec] bg-white px-3 text-[12px] text-[#102941] outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/10";

export default function PackageDetailsPage() {
  const params = useParams<{ slug: string }>();
  const trip = packages.find((p) => p.slug === params.slug);
  const [photo, setPhoto] = useState(0);
  const [openDay, setOpenDay] = useState(0);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [travellers, setTravellers] = useState("2");
  const [departure, setDeparture] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  if (!trip)
    return (
      <main className="mx-auto max-w-5xl px-5 py-24 text-center">
        <h1 className="text-2xl font-bold">Package not found</h1>
        <Link
          className="mt-5 inline-block text-amber-700 underline"
          href="/packages"
        >
          Back to all packages
        </Link>
      </main>
    );

  const waNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
    /\D/g,
    "",
  );
  const waReady = /^\d{10,15}$/.test(waNumber);
  const whatsappText = [
    "Hello Varu Shreya, I want details of this package.",
    `Package: ${trip.title}`,
    `Starting price: ${rupees(trip.price)} per person`,
    `Duration: ${trip.days} Days / ${trip.nights} Nights`,
    fullName && `Name: ${fullName}`,
    mobile && `Phone: ${mobile}`,
    email && `Email: ${email}`,
    date && `Travel date: ${date}`,
    `Travellers: ${travellers}`,
    departure && `Departure city: ${departure}`,
    message && `Notes: ${message}`,
  ]
    .filter(Boolean)
    .join("\n");
  const waUrl = waReady
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(whatsappText)}`
    : undefined;

  function sendEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!waUrl) {
      setError(
        "Please configure NEXT_PUBLIC_WHATSAPP_NUMBER in frontend/.env.local.",
      );
      return;
    }
    setError("");
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  const galleryPhotos =
    trip.images.length >= 4
      ? trip.images
      : [...trip.images, ...trip.images].slice(0, 4);

  const nav = [
    { label: "Overview", href: "#overview", icon: ClipboardList },
    { label: "Itinerary", href: "#itinerary", icon: CalendarDays },
    { label: "Inclusions", href: "#inclusions", icon: Check },
    { label: "Exclusions", href: "#exclusions", icon: X },
    { label: "Travel Info", href: "#travel-info", icon: Info },
    { label: "FAQ", href: "#faq", icon: HelpCircle },
  ];

  return (
    <main className="bg-[#f7f9fc] text-[#102941]">
      {/* Premium hero: does not replace the site's shared Header/Footer */}
      <section className="relative min-h-[255px] overflow-hidden bg-[#0a2844] text-white md:min-h-[290px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={trip.images[0]}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061c32]/95 via-[#082944]/85 to-[#09233c]/35" />
        <div className="relative mx-auto flex min-h-[255px] max-w-[1440px] flex-col justify-center px-5 py-7 sm:px-8 md:min-h-[290px] lg:px-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-2 text-[11px] text-white/80"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-[#f8c96b]"
            >
              <Home size={12} /> Home
            </Link>
            <ChevronRight size={12} />
            <Link href="/packages" className="hover:text-[#f8c96b]">
              Packages
            </Link>
            <ChevronRight size={12} />
            <span aria-current="page" className="font-semibold text-white">
              {trip.title}
            </span>
          </nav>
          <div className="w-fit rounded-full border border-[#eabd62]/70 bg-[#081f36]/30 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.11em] text-[#ffd27f]">
            {trip.category}
          </div>
          <h1 className="mt-3 font-serif text-[30px] font-bold leading-tight tracking-[-.02em] sm:text-[38px]">
            {trip.title} Package
          </h1>
          <p className="mt-2 max-w-[660px] text-[12px] leading-6 text-white/85 sm:text-[13px]">
            A thoughtfully planned journey to {trip.route}.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-white/95 sm:text-[12px]">
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} className="text-[#e9b950]" />
              {trip.days} Days / {trip.nights} Nights
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin size={15} className="text-[#e9b950]" />
              {trip.boarding}
            </span>
            <span className="inline-flex items-center gap-2">
              <Users size={15} className="text-[#e9b950]" />
              Family & Group Travel
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid items-start gap-5 lg:grid-cols-12">
          <div className="min-w-0 space-y-4 lg:col-span-8">
            {/* Wide photo gallery with right-side vertical thumbnails */}
            <section
              aria-label="Package photo gallery"
              className="grid gap-2 rounded-2xl border border-[#e1e7ee] bg-white p-3 sm:grid-cols-[minmax(0,1fr)_136px] sm:p-4"
            >
              <div className="relative h-[240px] overflow-hidden rounded-xl bg-slate-100 sm:h-[335px] lg:h-[350px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={trip.images[photo]}
                  alt={`${trip.title} travel destination photo ${photo + 1}`}
                  className="h-full w-full object-cover"
                />
                {trip.images.length > 1 && (
                  <>
                    <button
                      aria-label="Previous photo"
                      type="button"
                      onClick={() =>
                        setPhoto(
                          (photo + trip.images.length - 1) % trip.images.length,
                        )
                      }
                      className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#12314c]"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      aria-label="Next photo"
                      type="button"
                      onClick={() => setPhoto((photo + 1) % trip.images.length)}
                      className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-[#12314c]"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </>
                )}
                <span className="absolute bottom-3 left-3 rounded-md bg-[#071f35]/80 px-2.5 py-1 text-[11px] text-white">
                  {photo + 1} / {trip.images.length} photos
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-1 sm:grid-rows-3">
                {galleryPhotos.slice(0, 3).map((img, i) => (
                  <button
                    type="button"
                    onClick={() => setPhoto(i % trip.images.length)}
                    aria-label={`View photo ${i + 1}`}
                    key={`${img}-${i}`}
                    className={`relative min-h-[72px] overflow-hidden rounded-lg border-2 ${photo === i % trip.images.length ? "border-[#c39643]" : "border-transparent"}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    {i === 2 && (
                      <span className="absolute inset-0 flex items-center justify-center gap-1 bg-[#061e35]/35 text-[11px] font-bold text-white">
                        <Images size={15} /> More Photos
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </section>

            {/* Section navigation */}
            <nav
              aria-label="Package sections"
              className="sticky top-0 z-20 flex gap-1 overflow-x-auto rounded-xl border border-[#e0e7ee] bg-white p-2 lg:top-[76px]"
            >
              {nav.map((item, i) => {
                const Icon = item.icon;
                return (
                  <a
                    href={item.href}
                    key={item.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2.5 text-[11px] font-semibold transition hover:bg-[#f9f2e5] ${i === 0 ? "bg-[#102941] text-white hover:bg-[#173957]" : "text-[#203b55]"}`}
                  >
                    <Icon size={14} />
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <section
              id="overview"
              className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
            >
              <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[23px] font-bold">
                Package Overview
              </h2>
              <p className="mt-4 text-[13px] leading-7 text-[#53677d]">
                {trip.overview}
              </p>
              <div className="mt-5 rounded-xl border border-[#f2dfbb] bg-[#fff9eb] p-4">
                <h3 className="flex items-center gap-2 text-[14px] font-bold">
                  <Star size={17} className="fill-[#d9a43e] text-[#d9a43e]" />{" "}
                  Package Highlights
                </h3>
                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {trip.highlights.map((h, i) => {
                    const Icon = [Mountain, CarFront, BedDouble, Utensils][
                      i % 4
                    ];
                    return (
                      <div
                        key={h}
                        className="flex flex-col items-center gap-2 border-r border-[#ecd8b3] px-1 text-center last:border-r-0"
                      >
                        <Icon size={22} className="text-[#b5832d]" />
                        <span className="text-[11px] font-medium leading-4">
                          {h}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section
              id="itinerary"
              className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[22px] font-bold">
                  Day-wise Itinerary
                </h2>
                <span className="text-[11px] text-[#8290a2]">
                  Sample itinerary
                </span>
              </div>
              <div className="divide-y divide-[#e7edf3]">
                {trip.itinerary.map((day, i) => (
                  <div key={i}>
                    <button
                      type="button"
                      onClick={() => setOpenDay(openDay === i ? -1 : i)}
                      aria-expanded={openDay === i}
                      className="flex w-full items-center gap-3 py-3.5 text-left"
                    >
                      <span className="grid h-9 w-[54px] shrink-0 place-items-center rounded-lg bg-[#fff3d9] text-[11px] font-bold text-[#9f6d22]">
                        Day {i + 1}
                      </span>
                      <span className="flex-1 text-[13px] font-semibold">
                        {day.title}
                      </span>
                      <ChevronDown
                        size={16}
                        className={`text-[#8395a8] transition-transform ${openDay === i ? "rotate-180" : ""}`}
                      />
                    </button>
                    {openDay === i && (
                      <p className="pb-4 pl-[66px] text-[12px] leading-6 text-[#607286]">
                        {day.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-4 flex gap-2 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-5 text-[#718298]">
                <Info size={15} className="mt-0.5 shrink-0" />
                Schedule is illustrative; actual route and services are
                confirmed in the final quotation.
              </p>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section
                id="inclusions"
                className="scroll-mt-32 rounded-2xl border border-[#dfe9e1] bg-white p-5"
              >
                <h2 className="text-[17px] font-bold">What’s Included</h2>
                <div className="mt-4 space-y-3">
                  {trip.includes.map((x) => (
                    <p
                      key={x}
                      className="flex gap-2 text-[12px] leading-5 text-[#5c6e80]"
                    >
                      <Check
                        size={15}
                        className="mt-0.5 shrink-0 text-emerald-600"
                      />
                      {x}
                    </p>
                  ))}
                </div>
              </section>
              <section
                id="exclusions"
                className="scroll-mt-32 rounded-2xl border border-[#eae4e4] bg-white p-5"
              >
                <h2 className="text-[17px] font-bold">What’s Not Included</h2>
                <div className="mt-4 space-y-3">
                  {trip.excludes.map((x) => (
                    <p
                      key={x}
                      className="flex gap-2 text-[12px] leading-5 text-[#5c6e80]"
                    >
                      <X size={15} className="mt-0.5 shrink-0 text-rose-500" />
                      {x}
                    </p>
                  ))}
                </div>
              </section>
            </div>

            <section
              id="travel-info"
              className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
            >
              <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[21px] font-bold">
                Important Travel Information
              </h2>
              <div className="mt-4 space-y-3">
                {trip.notes.map((note) => (
                  <p
                    key={note}
                    className="flex gap-2.5 text-[12px] leading-6 text-[#607286]"
                  >
                    <Info size={16} className="mt-1 shrink-0 text-[#b98534]" />
                    {note}
                  </p>
                ))}
              </div>
            </section>
            <section
              id="faq"
              className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
            >
              <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[21px] font-bold">
                Frequently Asked Questions
              </h2>
              <div className="mt-4 space-y-3 text-[12px] leading-6 text-[#607286]">
                <p>
                  <strong className="text-[#102941]">
                    Is the price final?
                  </strong>
                  <br />
                  No. It is a starting price. The team confirms the current
                  quotation and availability before booking.
                </p>
                <p>
                  <strong className="text-[#102941]">
                    Are travel dates flexible?
                  </strong>
                  <br />
                  Share your preferred date in the enquiry form to check
                  departure options.
                </p>
              </div>
            </section>
          </div>

          {/* Sidebar: sticky quote and form */}
          <aside
            id="enquire"
            className="scroll-mt-24 lg:sticky lg:top-24 lg:col-span-4"
          >
            <div className="overflow-hidden rounded-2xl border border-[#dfe6ee] bg-white shadow-[0_4px_18px_rgba(15,41,67,0.06)]">
              <div className="relative overflow-hidden bg-gradient-to-r from-[#073455] to-[#102941] px-5 py-5 text-white">
                <div className="pointer-events-none absolute -bottom-6 -right-5 opacity-10">
                  <Mountain size={115} />
                </div>
                <div className="relative flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-white/80">
                      Starting From / Person
                    </p>
                    <strong className="mt-1 block text-[28px] font-extrabold leading-none text-[#f4c462]">
                      {rupees(trip.price)}
                    </strong>
                  </div>
                  <span className="rounded-full bg-[#f6d68d] px-3 py-1.5 text-[11px] font-bold text-[#102941]">
                    {trip.days}D / {trip.nights}N
                  </span>
                </div>
                <p className="relative mt-2 text-[10px] text-white/75">
                  Indicative price · final quotation on enquiry
                </p>
              </div>
              <form
                onSubmit={sendEnquiry}
                className="space-y-3 px-5 py-5 sm:px-6"
              >
                <h2 className="text-[17px] font-bold">Get Package Details</h2>
                <p className="text-[11px] text-[#718298]">
                  Share your travel plans for a tailored quotation.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-2">
                  <label className="text-[11px] font-semibold">
                    Full Name <span className="text-red-500">*</span>
                    <input
                      required
                      minLength={2}
                      maxLength={80}
                      className={inputClass}
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </label>
                  <label className="text-[11px] font-semibold">
                    Mobile Number <span className="text-red-500">*</span>
                    <input
                      required
                      inputMode="numeric"
                      type="tel"
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      className={inputClass}
                      placeholder="10-digit mobile"
                      value={mobile}
                      onChange={(e) =>
                        setMobile(
                          e.target.value.replace(/\D/g, "").slice(0, 10),
                        )
                      }
                    />
                  </label>
                  <label className="text-[11px] font-semibold">
                    Email Address
                    <input
                      type="email"
                      className={inputClass}
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </label>
                  <label className="text-[11px] font-semibold">
                    Departure City
                    <input
                      className={inputClass}
                      maxLength={70}
                      placeholder="e.g. Delhi, Haridwar"
                      value={departure}
                      onChange={(e) => setDeparture(e.target.value)}
                    />
                  </label>
                  <label className="text-[11px] font-semibold">
                    Travel Date
                    <input
                      type="date"
                      min={today}
                      className={inputClass}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </label>
                  <label className="text-[11px] font-semibold">
                    Travellers
                    <select
                      className={inputClass}
                      value={travellers}
                      onChange={(e) => setTravellers(e.target.value)}
                    >
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Traveller" : "Travellers"}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="block text-[11px] font-semibold">
                  Additional Requirements (Optional)
                  <textarea
                    rows={2}
                    maxLength={500}
                    className="mt-1.5 w-full resize-y rounded-lg border border-[#d9e2ec] px-3 py-2 text-[12px] outline-none focus:border-[#c69b42]"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Any special requests?"
                  />
                </label>
                {error && (
                  <p
                    role="alert"
                    className="rounded-md bg-red-50 p-2 text-[11px] text-red-700"
                  >
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#102941] text-[12px] font-semibold text-white transition hover:bg-[#1a4668]"
                >
                  <Send size={15} /> Send Enquiry <ArrowRight size={14} />
                </button>
                {waUrl ? (
                  <a
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#d5aa58] text-[12px] font-semibold text-[#102941] transition hover:bg-[#fff9ec]"
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={16} className="text-[#139957]" />{" "}
                    Enquire on WhatsApp
                  </a>
                ) : (
                  <p className="text-center text-[10px] text-[#8490a1]">
                    Configure WhatsApp number to enable direct chat
                  </p>
                )}
                <div className="grid grid-cols-3 gap-2 border-t border-[#e9eef3] pt-4 text-center text-[10px] leading-4 text-[#53677d]">
                  <span className="flex flex-col items-center gap-1.5">
                    <ShieldCheck size={19} className="text-[#ba8b36]" /> Clear
                    Quotes
                  </span>
                  <span className="flex flex-col items-center gap-1.5">
                    <Headphones size={19} className="text-[#ba8b36]" /> Travel
                    Support
                  </span>
                  <span className="flex flex-col items-center gap-1.5">
                    <CalendarDays size={19} className="text-[#ba8b36]" />{" "}
                    Flexible Plans
                  </span>
                </div>
                <p className="text-center text-[10px] leading-4 text-[#8794a3]">
                  No payment is collected on this demo page.
                </p>
              </form>
            </div>
          </aside>
        </div>
      </div>
      <div className="sticky bottom-0 z-30 flex items-center justify-between border-t border-[#e0e7ee] bg-white px-4 py-2.5 lg:hidden">
        <div>
          <span className="text-[10px] text-[#718298]">From / person</span>
          <p className="font-bold">{rupees(trip.price)}</p>
        </div>
        <a
          href="#enquire"
          className="rounded-lg bg-[#102941] px-5 py-3 text-[12px] font-semibold text-white"
        >
          Get Details
        </a>
      </div>
    </main>
  );
}
