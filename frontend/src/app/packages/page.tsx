"use client";

import { useEffect, useMemo, useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
import { Phone } from "lucide-react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Compass,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
  Clock3,
  ImageIcon,
  MessageCircle,
  Check,
  PackageSearch,
} from "lucide-react";

import { imagery } from "@/lib/data";
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
type Category = {
  id: number;
  category_name: string;
};
type SortOrder = "featured" | "price-low" | "price-high" | "duration";
type TourPackage = {
  id: number;
  category_id: number | null;
  title: string;
  slug: string;
  short_description: string | null;
  duration_days: number;
  duration_nights: number;
  regular_price: string | number;
  offer_price: string | number | null;
  effective_price: string | number;
  cover_image: string | null;
  inclusions: string | null;
  is_featured: number;
  category_name: string | null;
  state_name: string | null;
  city_name: string | null;
};
function getImageUrl(image: string | null) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  const clean = image.replace(/\\/g, "/").replace(/^\/+/, "");

  if (clean.startsWith("uploads/")) {
    return `${API_BASE}/${clean}`;
  }

  if (clean.includes("/")) {
    return `${API_BASE}/uploads/${clean}`;
  }

  return `${API_BASE}/uploads/tour-packages/${encodeURIComponent(clean)}`;
}

function formatPrice(price: string | number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

function getPrice(pkg: TourPackage) {
  return Number(pkg.effective_price ?? pkg.offer_price ?? pkg.regular_price);
}

function getInclusions(value: string | null) {
  if (!value) return [];

  return value
    .split(/,|\n|;/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

// ==========================================
// PACKAGE IMAGE
// ==========================================

function PackagePhoto({
  image,
  title,
}: {
  image: string | null;
  title: string;
}) {
  const [broken, setBroken] = useState(false);

  const src = getImageUrl(image);

  if (!src || broken) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400">
        <ImageIcon size={40} strokeWidth={1.2} />

        <span className="text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

// ==========================================
// PACKAGE CARD
// ==========================================

function PackageCard({
  pkg,
  onEnquire,
}: {
  pkg: TourPackage;
  onEnquire: (pkg: TourPackage) => void;
}) {
  const price = getPrice(pkg);
  const regularPrice = Number(pkg.regular_price);

  const hasDiscount = regularPrice > 0 && price >= 0 && price < regularPrice;

  const discount = hasDiscount
    ? Math.round(((regularPrice - price) / regularPrice) * 100)
    : 0;

  const location = [pkg.city_name, pkg.state_name].filter(Boolean).join(", ");

  const inclusions = getInclusions(pkg.inclusions);

  const detailHref = `/packages/${pkg.slug}`;

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#dde5ec] bg-white transition-colors hover:border-[#c49a51]">
      {/* PACKAGE IMAGE */}

      <Link
        href={detailHref}
        className="relative block h-[220px] overflow-hidden bg-slate-100 sm:h-[235px]"
      >
        <PackagePhoto
          key={pkg.cover_image || "no-image"}
          image={pkg.cover_image}
          title={pkg.title}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071b31]/75 via-transparent to-transparent" />

        {/* CATEGORY */}

        <span className="absolute left-3 top-3 rounded-md bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#102941]">
          {pkg.category_name || "Tour Package"}
        </span>

        {/* DISCOUNT */}

        {discount > 0 && (
          <span className="absolute right-3 top-3 rounded-md bg-[#f1c66c] px-2.5 py-1.5 text-[11px] font-bold text-[#102941]">
            {discount}% OFF
          </span>
        )}

        {/* DURATION */}

        <span className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
          <Clock3 size={15} />
          {pkg.duration_days} Days · {pkg.duration_nights} Nights
        </span>
      </Link>

      {/* PACKAGE CONTENT */}

      <div className="flex flex-1 flex-col p-5">
        {location && (
          <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500">
            <MapPin size={14} className="shrink-0 text-[#b98534]" />

            {location}
          </div>
        )}

        <h3 className="text-[18px] font-bold leading-snug text-[#102941]">
          <Link
            href={detailHref}
            className="transition-colors hover:text-[#b98534]"
          >
            {pkg.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[20px] text-[13px] leading-[21px] text-slate-500">
          {pkg.short_description ||
            "Discover memorable travel experiences with Varu Shreya."}
        </p>

        {/* INCLUSIONS */}

        {inclusions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 border-t border-slate-100 pt-2">
            {inclusions.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="inline-flex items-start gap-1.5 text-[11px] leading-4 text-slate-600"
              >
                <Check size={13} className="mt-0.5 shrink-0 text-emerald-600" />

                {item}
              </span>
            ))}
          </div>
        )}

        {/* PRICING */}

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-2">
            <div>
              <p className="text-[11px] text-slate-500">Starting from</p>

              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="text-[25px] font-bold leading-none tracking-tight text-[#102941]">
                  {formatPrice(price)}
                </span>

                {hasDiscount && (
                  <span className="text-xs text-slate-400 line-through">
                    {formatPrice(regularPrice)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS */}

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href={detailHref}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#d5dfe7] px-2 text-xs font-semibold text-[#102941] transition-colors hover:border-[#b98534] hover:bg-[#faf8f3]"
            >
              View Details
              <ArrowUpRight size={14} />
            </Link>

            <button
              type="button"
              onClick={() => onEnquire(pkg)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#102941] px-2 text-xs font-semibold text-white transition-colors hover:bg-[#1d435f]"
            >
              <MessageCircle size={15} />
              Enquire Now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

function PackageSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="h-[235px] bg-slate-200" />

      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 rounded bg-slate-200" />

        <div className="h-3 w-full rounded bg-slate-100" />

        <div className="h-3 w-2/3 rounded bg-slate-100" />

        <div className="h-10 rounded-lg bg-slate-100" />

        <div className="h-7 w-1/3 rounded bg-slate-200" />

        <div className="grid grid-cols-2 gap-3">
          <div className="h-11 rounded-lg bg-slate-200" />
          <div className="h-11 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

function PackageEnquiryModal({
  pkg,
  onClose,
}: {
  pkg: TourPackage;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const { details } = useWebsiteDetails();

  function normalizeNumber(value: string) {
    const digits = value.replace(/\D/g, "");
    const number = digits.length === 10 ? `91${digits}` : digits;
    return /^[1-9]\d{7,14}$/.test(number) ? number : "";
  }

  const whatsappNumber = normalizeNumber(details?.phone1 || "");
  const callNumber = normalizeNumber(details?.phone2 || "") || whatsappNumber;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = previous;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    if (!name.trim() || !/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter your name and a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE}/api/public/tour-packages/enquiry`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            package_id: pkg.id,
            package_name: pkg.title,
            name: name.trim(),
            phone,
            message: message.trim(),
          }),
        },
      );
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success)
        throw new Error(
          data?.message || "Unable to submit enquiry. Please try again.",
        );
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit enquiry.",
      );
    } finally {
      setLoading(false);
    }
  }

  const field =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b98534] focus:ring-2 focus:ring-[#b98534]/10";
  return (
    <dialog
      ref={dialog}
      aria-labelledby="enquiry-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!loading) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-[440px] overflow-y-auto rounded-2xl border-0 bg-white p-0 text-[#102941] backdrop:bg-black/55 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#faf4e6] text-[#b98534]">
          <MessageCircle size={21} />
        </div>
        <div className="flex-1">
          <h2 id="enquiry-title" className="text-xl font-bold">
            Enquire Now
          </h2>
          <p className="text-xs text-slate-500">Plan your journey with us.</p>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="Close enquiry"
          className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>
      <div className="p-5">
        <div className="mb-5 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg">
            <PackagePhoto image={pkg.cover_image} title={pkg.title} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#b98534]">
              Selected package
            </p>
            <p className="text-sm font-bold">{pkg.title}</p>
            <p className="mt-1 text-xs text-slate-500">
              {pkg.duration_days} Days · {pkg.duration_nights} Nights
            </p>
            <p className="mt-1 font-bold">{formatPrice(getPrice(pkg))}</p>
          </div>
        </div>
        {success ? (
          <div role="status" className="space-y-4 text-center">
            <Check className="mx-auto text-emerald-600" size={32} />

            <div>
              <p className="font-semibold">Enquiry submitted successfully!</p>

              <p className="mt-1 text-[12px] text-slate-500">
                Our travel team will contact you shortly.
              </p>
            </div>

            <div className="flex gap-3">
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                    `Hello Varu Shreya, I have submitted an enquiry for ${pkg.title}. Please share more details.`,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#16844c] text-sm font-semibold text-white hover:bg-[#116b3c]"
                >
                  <MessageCircle size={17} />
                  WhatsApp
                </a>
              )}

              {callNumber && (
                <a
                  href={`tel:+${callNumber}`}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#d9c394] bg-[#fffaf0] text-sm font-semibold text-[#102941]"
                >
                  <Phone size={17} />
                  Call Now
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-[#102941] py-3 text-sm font-semibold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block space-y-1.5 text-sm font-medium">
              Full Name *
              <input
                autoComplete="name"
                required
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className={field}
              />
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Mobile Number *
              <div className="flex items-center rounded-lg border border-slate-200 focus-within:border-[#b98534]">
                <span className="border-r border-slate-200 px-3 text-sm">
                  +91
                </span>
                <input
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="numeric"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter mobile number"
                  className="min-w-0 flex-1 rounded-lg px-3 py-2.5 text-sm outline-none"
                />
              </div>
            </label>
            <label className="block space-y-1.5 text-sm font-medium">
              Message{" "}
              <span className="text-xs font-normal text-slate-400">
                (Optional)
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Travel dates, number of travellers, etc."
                className={field + " resize-none"}
              />
            </label>
            {error && (
              <p role="alert" className="text-xs text-red-600">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#102941] py-3 text-sm font-semibold text-white hover:bg-[#1d435f] disabled:opacity-60"
            >
              {loading ? "Submitting..." : "Submit Enquiry"}
              <ChevronRight size={16} />
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}

export default function PackagesPage() {
  const [selectedPackage, setSelectedPackage] = useState<TourPackage | null>(
    null,
  );
  const [packages, setPackages] = useState<TourPackage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOrder>("featured");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  // ========================================
  // FETCH PACKAGES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function fetchPackages() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE}/api/public/tour-packages`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Unable to fetch packages (${response.status})`);
        }

        const data = await response.json();

        if (
          !data.success ||
          !Array.isArray(data.packages) ||
          !Array.isArray(data.categories)
        ) {
          throw new Error("Invalid package response");
        }

        if (!controller.signal.aborted) {
          setPackages(data.packages);
          setCategories(data.categories);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error ? err.message : "Unable to load packages",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPackages();

    return () => controller.abort();
  }, [retry]);

  const categoryOptions = useMemo(() => {
    return [
      {
        value: "all",
        label: "All Packages",
        count: packages.length,
      },

      ...categories
        .filter((item) =>
          packages.some((pkg) => String(pkg.category_id) === String(item.id)),
        )
        .map((item) => ({
          value: String(item.id),
          label: item.category_name,
          count: packages.filter(
            (pkg) => String(pkg.category_id) === String(item.id),
          ).length,
        })),
    ];
  }, [categories, packages]);

  // ========================================
  // FILTER AND SORT
  // ========================================

  const visiblePackages = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    const result = packages.filter((pkg) => {
      const matchesCategory =
        category === "all" || String(pkg.category_id) === category;

      const searchText = [
        pkg.title,
        pkg.short_description,
        pkg.category_name,
        pkg.city_name,
        pkg.state_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !searchTerm || searchText.includes(searchTerm);

      return matchesCategory && matchesSearch;
    });

    switch (sort) {
      case "price-low":
        return result.sort((a, b) => getPrice(a) - getPrice(b));

      case "price-high":
        return result.sort((a, b) => getPrice(b) - getPrice(a));

      case "duration":
        return result.sort((a, b) => a.duration_days - b.duration_days);

      default:
        return result.sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) || b.id - a.id,
        );
    }
  }, [packages, category, query, sort]);

  function clearFilters() {
    setCategory("all");
    setQuery("");
    setSort("featured");
  }

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#102941]">
      {/* =================================
          BREADCRUMB BANNER
      ================================= */}

      <section className="relative flex min-h-[240px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[260px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imagery.kedarnath}
          alt="Explore beautiful destinations across India"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-[#071b31]/65" />

        <div className="relative z-10 mx-auto max-w-[850px] px-5 py-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#eec66d]/60 bg-[#d7a133]/15 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#ffd077]">
            <Compass size={13} />
            EXPLORE INCREDIBLE INDIA
          </span>

          <h1 className="font-display mt-3 text-[30px] font-bold leading-tight text-white sm:text-[38px]">
            Explore Our Travel Packages
          </h1>

          <p className="mx-auto mt-2 max-w-[600px] text-[13px] leading-6 text-white/85">
            Discover spiritual journeys, memorable holidays and thoughtfully
            planned travel experiences.
          </p>

          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-xs text-white/80"
          >
            <Link href="/" className="hover:text-[#f4c778]">
              Home
            </Link>

            <ChevronRight size={13} />

            <span aria-current="page" className="font-semibold text-white">
              All Packages
            </span>
          </nav>
        </div>
      </section>

      {/* =================================
          PACKAGES SECTION
      ================================= */}

      <section className="container-xl py-6 md:py-8">
        {/* HEADING AND SEARCH */}

        <div className="flex flex-col gap-4 rounded-t-xl border border-slate-200 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b17c2a]">
              Our Collection
            </p>

            <h2 className="mt-1 text-xl font-bold tracking-tight md:text-2xl">
              Explore Travel Packages
            </h2>

            <p className="mt-1.5 text-[13px] text-slate-500">
              Find the journey that suits your travel plans.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
            {/* SEARCH */}

            <label className="relative block sm:w-[300px]">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <span className="sr-only">Search packages</span>

              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search destination or package"
                className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-[13px] outline-none focus:border-[#c49a51]"
              />

              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#102941]"
                >
                  <X size={16} />
                </button>
              )}
            </label>

            {/* SORTING */}

            <label className="relative block sm:min-w-[210px]">
              <SlidersHorizontal
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <span className="sr-only">Sort packages</span>

              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOrder)}
                className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-[13px] outline-none focus:border-[#c49a51]"
              >
                <option value="featured">Featured first</option>

                <option value="price-low">Price: Low to High</option>

                <option value="price-high">Price: High to Low</option>

                <option value="duration">Shortest duration</option>
              </select>

              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </label>
          </div>
        </div>

        {/* =================================
            DYNAMIC CATEGORY FILTERS
        ================================= */}

        {!loading && !error && (
          <div className="flex flex-col gap-3 rounded-b-xl border-x border-b border-slate-200 bg-white px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Package categories"
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {categoryOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={category === option.value}
                  onClick={() => setCategory(option.value)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg border px-3 py-2 text-[13px] font-semibold transition-colors ${
                    category === option.value
                      ? "border-[#102941] bg-[#102941] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-[#c49a51] hover:text-[#102941]"
                  }`}
                >
                  {option.label}

                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      category === option.value
                        ? "bg-white/15 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {option.count}
                  </span>
                </button>
              ))}
            </div>

            <p aria-live="polite" className="shrink-0 text-xs text-slate-500">
              Showing{" "}
              <strong className="text-[#102941]">
                {visiblePackages.length}
              </strong>{" "}
              packages
            </p>
          </div>
        )}

        {/* =================================
            LOADING STATE
        ================================= */}

        {loading && (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <PackageSkeleton key={index} />
            ))}
          </div>
        )}

        {/* =================================
            ERROR STATE
        ================================= */}

        {!loading && error && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
            <Compass size={36} className="mx-auto text-[#b98534]" />

            <h3 className="mt-4 text-lg font-bold">Unable to load packages</h3>

            <p className="mt-2 text-sm text-slate-500">Please try again.</p>

            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-5 rounded-lg bg-[#102941] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        )}

        {/* =================================
            PACKAGE GRID
        ================================= */}

        {!loading && !error && visiblePackages.length > 0 && (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePackages.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                onEnquire={setSelectedPackage}
              />
            ))}
          </div>
        )}

        {/* =================================
            EMPTY STATE
        ================================= */}

        {!loading && !error && visiblePackages.length === 0 && (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-16 text-center">
            <PackageSearch
              size={40}
              strokeWidth={1.3}
              className="mx-auto text-[#b98534]"
            />

            <h3 className="mt-4 text-lg font-bold">No packages found</h3>

            <p className="mt-2 text-sm text-slate-500">
              Try a different destination or category.
            </p>

            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold transition-colors hover:border-[#b98534]"
            >
              Clear Filters
            </button>
          </div>
        )}

        <p className="mt-8 text-center text-[11px] leading-5 text-slate-400">
          Final prices, travel dates and availability are confirmed by our
          travel team.
        </p>
      </section>
      {selectedPackage && (
        <PackageEnquiryModal
          key={selectedPackage.id}
          pkg={selectedPackage}
          onClose={() => setSelectedPackage(null)}
        />
      )}
    </main>
  );
}
