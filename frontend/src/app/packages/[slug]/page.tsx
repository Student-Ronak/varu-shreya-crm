"use client";

import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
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
  Share2,
} from "lucide-react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

type Day = {
  id: number;
  day_number: number;
  title: string;
  description: string | null;
};
type FAQ = { id: number; question: string; answer: string };
type Package = {
  id: number;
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
  itineraryPdf: string | null;
  includes: string[];
  excludes: string[];
  notes: string[];
};
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
function imageUrl(file: string) {
  if (/^https?:\/\//i.test(file)) return file;
  const clean = file.replace(/\\/g, "/").replace(/^\/+/, "");
  return `${API_BASE}/${clean.startsWith("uploads/") ? clean : clean.includes("/") ? `uploads/${clean}` : `uploads/tour-packages/${encodeURIComponent(clean)}`}`;
}
const split = (value: string | null | undefined) =>
  (value || "")
    .split(/[,\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);

const rupees = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
const inputClass =
  "mt-1.5 h-10 w-full rounded-lg border border-[#d9e2ec] bg-white px-3 text-[12px] text-[#102941] outline-none transition focus:border-[#c69b42] focus:ring-2 focus:ring-[#c69b42]/10";

export default function PackageDetailsPage() {
  return (
    <Suspense
      fallback={<main className="py-24 text-center">Loading package...</main>}
    >
      <PackageDetailsContent />
    </Suspense>
  );
}

function PackageDetailsContent() {
  const params = useParams<{ slug: string }>();
  const [trip, setTrip] = useState<Package | null>(null);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState("");
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfName, setPdfName] = useState("");
  const [pdfPhone, setPdfPhone] = useState("");
  const [pdfSending, setPdfSending] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfSaved, setPdfSaved] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const { details } = useWebsiteDetails();

  const phone = (details?.phone1 || "").replace(/\D/g, "");

  const waNumber = phone.length === 10 ? `91${phone}` : phone;

  const waReady = /^\d{10,15}$/.test(waNumber);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("success") === "true") {
      setSuccess(
        "Enquiry submitted successfully. Our team will contact you shortly.",
      );
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setTrip(null);
    setLoadError("");
    setFaqs([]);
    setPhoto(0);
    setOpenDay(0);
    setPdfOpen(false);
    setPdfSaved(false);
    setPdfError("");
    setBookingOpen(false);
    async function load() {
      try {
        const response = await fetch(
          `${API_BASE}/api/public/tour-packages/${encodeURIComponent(params.slug)}`,
          { signal: controller.signal, cache: "no-store" },
        );
        const data = await response.json();
        if (!response.ok || !data.success || !data.package)
          throw new Error(data.message || "Unable to load package");
        const p = data.package;
        const files: string[] = Array.isArray(p.images)
          ? p.images.filter(
              (x: unknown): x is string => typeof x === "string" && !!x,
            )
          : [];
        const images = [
          ...new Set(
            [p.cover_image, ...files].filter(
              (x): x is string => typeof x === "string" && !!x,
            ),
          ),
        ].map(imageUrl);
        if (!controller.signal.aborted) {
          setTrip({
            id: p.id,
            slug: p.slug,
            title: p.title,
            category: p.category_name || "Tour Package",
            days: p.duration_days,
            nights: p.duration_nights,
            price: Number(
              p.effective_price ?? p.offer_price ?? p.regular_price,
            ),
            boarding: "On request",
            route: p.short_description || "",
            overview:
              p.description || p.short_description || "Details on request.",
            images: images.length ? images : ["/package-placeholder.svg"],
            highlights: split(p.inclusions),
            itinerary: Array.isArray(p.itinerary)
              ? [...p.itinerary].sort((a, b) => a.day_number - b.day_number)
              : [],
            itineraryPdf:
              typeof p.itinerary_pdf === "string" && p.itinerary_pdf.trim()
                ? imageUrl(p.itinerary_pdf.trim())
                : null,
            includes: split(p.inclusions),
            excludes: split(p.exclusions),
            notes: [],
          });
          setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
        }
      } catch (err) {
        if (!controller.signal.aborted)
          setLoadError(
            err instanceof Error ? err.message : "Unable to load package",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    if (params.slug) void load();
    return () => controller.abort();
  }, [params.slug]);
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

  if (loading)
    return <main className="py-24 text-center">Loading package...</main>;
  if (!trip)
    return (
      <main className="mx-auto max-w-5xl px-5 py-24 text-center">
        <h1 className="text-2xl font-bold">
          {loadError || "Package not found"}
        </h1>
        <Link
          className="mt-5 inline-block text-amber-700 underline"
          href="/packages"
        >
          Back to all packages
        </Link>
      </main>
    );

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

  async function sharePackage() {
    if (!trip) return;
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: trip.title,
          text: `${trip.title} - ${trip.days} Days / ${trip.nights} Nights`,
          url: url.toString(),
        });
      } else {
        await navigator.clipboard.writeText(url.toString());
        alert("Package link copied successfully!");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      window.prompt("Copy package link:", url.toString());
    }
  }

  async function sendEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (!trip || sending) return;
    setError("");
    setSuccess("");
    setSending(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/public/tour-packages/enquiry`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: trip.id,
            name: fullName.trim(),
            phone: mobile,
            email: email.trim() || null,
            departure_city: departure.trim() || null,
            travel_date: date || null,
            travellers: Number(travellers),
            enquiry_type: "package_enquiry",
            message: message.trim() || null,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to submit enquiry");
      const url = new URL(window.location.href);

      url.searchParams.set("success", "true");

      window.location.replace(url.toString());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit enquiry");
    } finally {
      setSending(false);
    }
  }

  async function submitPdfEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!trip?.itineraryPdf || pdfSending || pdfSaved) return;
    if (pdfName.trim().length < 2 || !/^[6-9]\d{9}$/.test(pdfPhone)) {
      setPdfError("Please enter your name and a valid Indian mobile number.");
      return;
    }
    setPdfSending(true);
    setPdfError("");
    try {
      const response = await fetch(
        `${API_BASE}/api/public/tour-packages/enquiry`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: trip.id,
            name: pdfName.trim(),
            phone: pdfPhone,
            enquiry_type: "itinerary_download",
          }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to submit enquiry");
      setPdfSaved(true);
      // A direct link is also shown after success if the browser blocks automatic download.
      try {
        const fileResponse = await fetch(trip.itineraryPdf);
        if (!fileResponse.ok) throw new Error("PDF unavailable");
        const blob = await fileResponse.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${trip.slug}-itinerary.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      } catch {
        // Enquiry remains saved; the user can open the PDF via the success link.
      }
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : "Unable to submit enquiry",
      );
    } finally {
      setPdfSending(false);
    }
  }

  const galleryPhotos = trip.images.slice(0, 4);

  const hasItinerary = trip.itinerary.length > 0 || !!trip.itineraryPdf;
  const nav = [
    { label: "Overview", href: "#overview", icon: ClipboardList },
    ...(hasItinerary
      ? [{ label: "Itinerary", href: "#itinerary", icon: CalendarDays }]
      : []),
    { label: "Inclusions", href: "#inclusions", icon: Check },
    { label: "Exclusions", href: "#exclusions", icon: X },
    ...(trip.notes.length
      ? [{ label: "Travel Info", href: "#travel-info", icon: Info }]
      : []),
    { label: "FAQ", href: "#faq", icon: HelpCircle },
  ];

  return (
    <main className="bg-[#f7f9fc] pb-[calc(90px+env(safe-area-inset-bottom))] text-[#102941] lg:pb-0">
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
            {trip.title}
          </h1>
          <p className="mt-2 max-w-[660px] text-[12px] leading-6 text-white/85 sm:text-[13px]">
            {trip.route}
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

            {hasItinerary && (
              <section
                id="itinerary"
                className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[22px] font-bold">
                    {trip.itinerary.length
                      ? "Day-wise Itinerary"
                      : "Tour Itinerary"}
                  </h2>
                  <span className="text-[11px] text-[#8290a2]">
                    Tour schedule
                  </span>
                </div>
                <div className="divide-y divide-[#e7edf3]">
                  {trip.itinerary.map((day, i) => (
                    <div key={day.id}>
                      <button
                        type="button"
                        onClick={() => setOpenDay(openDay === i ? -1 : i)}
                        aria-expanded={openDay === i}
                        className="flex w-full items-center gap-3 py-3.5 text-left"
                      >
                        <span className="grid h-9 w-[54px] shrink-0 place-items-center rounded-lg bg-[#fff3d9] text-[11px] font-bold text-[#9f6d22]">
                          Day {day.day_number}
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
                        <p className="pb-4 pl-[66px] whitespace-pre-line text-[12px] leading-6 text-[#607286]">
                          {day.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                {trip.itineraryPdf && (
                  <button
                    type="button"
                    onClick={() => {
                      setPdfName(fullName);
                      setPdfPhone(mobile);
                      setPdfError("");
                      setPdfSaved(false);
                      setPdfOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#d5aa58] px-4 py-2.5 font-semibold text-[#102941] hover:bg-[#fff9ec] font-serif text-[22px]"
                  >
                    <ClipboardList size={16} /> Download Itinerary PDF{" "}
                    <ArrowUpRight size={14} />
                  </button>
                )}
                <p className="mt-2 flex gap-2 rounded-lg bg-[#f7f9fc] p-3 text-[11px] leading-5 text-[#718298]">
                  <Info size={15} className="mt-0.5 shrink-0" />
                  Actual route and services are confirmed in the final
                  quotation.
                </p>
              </section>
            )}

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

            {trip.notes.length > 0 && (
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
                      <Info
                        size={16}
                        className="mt-1 shrink-0 text-[#b98534]"
                      />
                      {note}
                    </p>
                  ))}
                </div>
              </section>
            )}
            <section
              id="faq"
              className="scroll-mt-32 rounded-2xl border border-[#e0e7ee] bg-white p-5 sm:p-6"
            >
              <h2 className="border-l-[3px] border-[#d3a03c] pl-3 font-serif text-[21px] font-bold">
                Frequently Asked Questions
              </h2>
              <div className="mt-4 space-y-3 text-[12px] leading-6 text-[#607286]">
                {faqs.length ? (
                  faqs.map((faq) => (
                    <details
                      key={faq.id}
                      className="rounded-lg border border-slate-200 p-3"
                    >
                      <summary className="cursor-pointer font-semibold text-[#102941]">
                        {faq.question}
                      </summary>
                      <p className="mt-2 whitespace-pre-line">{faq.answer}</p>
                    </details>
                  ))
                ) : (
                  <p>No FAQs available.</p>
                )}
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
                {success && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-[12px] text-green-700"
                  >
                    <Check size={18} className="shrink-0" />

                    <div>
                      <p className="font-semibold">
                        Enquiry Submitted Successfully!
                      </p>

                      <p className="mt-1">Our team will contact you shortly.</p>
                    </div>
                  </div>
                )}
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
                  disabled={sending}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#102941] text-[12px] font-semibold text-white transition hover:bg-[#1a4668]"
                >
                  <Send size={15} /> {sending ? "Sending..." : "Send Enquiry"}{" "}
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setBookingOpen(true)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#e6b74e] text-[12px] font-bold text-[#102941] hover:bg-[#f4c462]"
                >
                  <CalendarDays size={16} /> Book Now <ArrowRight size={14} />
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
      {/* <div className="sticky bottom-0 z-30 flex items-center justify-between border-t border-[#e0e7ee] bg-white px-4 py-2.5 lg:hidden">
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
      </div> */}
      {/* Mobile Sticky Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-3 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(16,41,65,0.06)] lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2 min-[380px]:gap-3">
          {/* Price */}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-slate-500">Per person</p>

            <p className="whitespace-nowrap text-[19px] font-extrabold leading-tight text-[#102941]">
              {rupees(trip.price)}
            </p>
          </div>

          {/* WhatsApp */}
          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Enquire on WhatsApp"
              className="flex min-h-11 shrink-0 flex-col items-center justify-center gap-1 text-[#169b55]"
            >
              <MessageCircle size={23} strokeWidth={1.8} />

              <span className="text-[9px] font-medium">WhatsApp</span>
            </a>
          )}

          {/* Quick Share */}
          <button
            type="button"
            onClick={sharePackage}
            aria-label="Share package"
            className="flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center gap-1 text-[#102941]"
          >
            <Share2 size={21} strokeWidth={1.8} />

            <span className="text-[9px] font-medium">Share</span>
          </button>

          {/* Enquire Now */}
          <a
            href="#enquire"
            className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#102941] px-3 text-[11px] font-semibold text-white transition active:scale-95 min-[380px]:px-4"
          >
            Enquire Now
            <ArrowRight size={14} />
          </a>
        </div>
      </div>
      {pdfOpen && trip.itineraryPdf && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#061c32]/65 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id="pdf-title" className="font-serif text-xl font-bold">
                Download Tour Itinerary
              </h2>
              <button
                type="button"
                aria-label="Close"
                disabled={pdfSending}
                onClick={() => setPdfOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500">{trip.title}</p>
            {pdfSaved ? (
              <div className="mt-5 space-y-3">
                <p role="status" className="text-sm text-green-700">
                  Your enquiry has been saved. Your itinerary is ready.
                </p>
                <a
                  href={trip.itineraryPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#102941] px-4 py-3 text-sm font-semibold text-white"
                >
                  Open PDF <ArrowUpRight size={16} />
                </a>
              </div>
            ) : (
              <form onSubmit={submitPdfEnquiry} className="mt-5 space-y-4">
                <label className="block text-xs font-semibold">
                  Full Name *
                  <input
                    autoFocus
                    required
                    minLength={2}
                    maxLength={80}
                    className={inputClass}
                    value={pdfName}
                    onChange={(e) => setPdfName(e.target.value)}
                    placeholder="Your full name"
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Mobile Number *
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    className={inputClass}
                    value={pdfPhone}
                    onChange={(e) =>
                      setPdfPhone(
                        e.target.value.replace(/\D/g, "").slice(0, 10),
                      )
                    }
                    placeholder="10-digit mobile"
                  />
                </label>
                {pdfError && (
                  <p role="alert" className="text-xs text-red-600">
                    {pdfError}
                  </p>
                )}
                <button
                  disabled={pdfSending}
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#102941] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  <ClipboardList size={16} />{" "}
                  {pdfSending ? "Please wait..." : "Submit & Download PDF"}
                </button>
                <p className="text-xs text-slate-500">
                  Our travel team may contact you about this package.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
      {bookingOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#061c32]/65 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 id="booking-title" className="text-lg font-bold">
                Online booking coming soon
              </h2>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setBookingOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              For now, please send an enquiry to our travel team for booking
              assistance.
            </p>
            <a
              href="#enquire"
              onClick={() => setBookingOpen(false)}
              className="mt-5 block rounded-full bg-[#102941] px-4 py-3 text-center text-sm font-semibold text-white"
            >
              Enquire Now
            </a>
          </div>
        </div>
      )}
    </main>
  );
}
