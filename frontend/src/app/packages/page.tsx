"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Compass,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
  Home,
  ChevronRight,
} from "lucide-react";
import { packages, holidayPackages, imagery } from "@/lib/data";

type Category = "all" | "yatra" | "holiday";
type SortOrder = "featured" | "price-low" | "price-high" | "duration";
type PackageCard = {
  id: string;
  name: string;
  category: Exclude<Category, "all">;
  image: string;
  description: string;
  durationLabel: string;
  days: number;
  priceLabel: string;
  price: number;
  location: string;
  detailHref?: string;
  featured: boolean;
};

const yatraImages = [imagery.kedarnath, imagery.vrindavan, imagery.varanasi];
const holidayImages = [imagery.kerala, imagery.rajasthan, imagery.mountain];
const fallbackImage =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1100&q=85";

function rupeesToNumber(value: string) {
  return Number(value.replace(/[^\d.]/g, "")) || 0;
}

function durationToDays(value: string) {
  return Number(value.match(/\d+/)?.[0] || 0);
}

const allPackages: PackageCard[] = [
  ...packages.map((item, index) => ({
    id: `yatra-${item.slug}`,
    name: item.name,
    category: "yatra" as const,
    image: yatraImages[index % yatraImages.length] || fallbackImage,
    description: item.description,
    durationLabel: `${item.days} Days · ${item.nights} Nights`,
    days: Number(item.days),
    priceLabel: item.price,
    price: rupeesToNumber(item.price),
    location: item.boarding ? `Boards from ${item.boarding}` : "India",
    detailHref: `packages/char-dham-yatra-10-nights`,
    featured: index === 0,
  })),
  ...holidayPackages.map((item, index) => ({
    id: `holiday-${index}`,
    name: item.name,
    category: "holiday" as const,
    image: holidayImages[index % holidayImages.length] || fallbackImage,
    description:
      "Explore a memorable holiday with flexible travel planning and personal assistance.",
    durationLabel: item.days,
    days: durationToDays(item.days),
    priceLabel: item.price,
    price: rupeesToNumber(item.price),
    location: "Holiday experience",
    featured: false,
  })),
];

const categoryOptions: { value: Category; label: string }[] = [
  { value: "all", label: "All Packages" },
  { value: "yatra", label: "Tirth Yatra" },
  { value: "holiday", label: "Holidays" },
];

function whatsappHref(name: string) {
  const phone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
    /\D/g,
    "",
  );
  const message = encodeURIComponent(
    `Hello Varu Shreya, I would like to enquire about the ${name} package. Please share the itinerary, upcoming dates and final price.`,
  );
  return phone
    ? `https://wa.me/${phone}?text=${message}`
    : `https://wa.me/?text=${message}`;
}

export default function PackagesPage() {
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOrder>("featured");

  const visiblePackages = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    const result = allPackages.filter((item) => {
      const matchesCategory = category === "all" || item.category === category;
      const matchesSearch =
        !searchTerm ||
        `${item.name} ${item.description} ${item.location}`
          .toLowerCase()
          .includes(searchTerm);
      return matchesCategory && matchesSearch;
    });
    if (sort === "price-low") return result.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return result.sort((a, b) => b.price - a.price);
    if (sort === "duration") return result.sort((a, b) => a.days - b.days);
    return result.sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [category, query, sort]);

  return (
    <main className="min-h-screen bg-[#f8fafb] text-[#102c47]">
      {/* Slim editorial banner — the existing site header remains unchanged */}

      <section
        className="relative flex min-h-[250px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[285px]"
        aria-labelledby="packages-page-heading"
      >
        {/* Full-width background image */}
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagery.kedarnath || fallbackImage}
            alt="Beautiful travel destination in India"
            className="h-full w-full object-cover object-center"
          />

          {/* Navy overlay for text readability */}
          <div className="absolute inset-0 bg-[#071b31]/65" />
        </div>

        {/* Centered content */}
        <div className="relative z-10 mx-auto w-full max-w-[1100px] px-5 py-9 text-center sm:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#efbd59]/70 bg-[#d7a133]/15 px-4 py-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#ffd072]">
            <Compass size={13} />
            EXPLORE INDIA
          </span>

          <h1
            id="packages-page-heading"
            className="mt-4 text-[27px] font-bold leading-tight tracking-[-0.025em] text-white sm:text-[34px] md:text-[38px]"
          >
            Explore Our Travel Packages
          </h1>

          <p className="mx-auto mt-3 max-w-[650px] text-[12px] leading-6 text-white/85 sm:text-[14px]">
            Discover spiritual journeys, memorable holidays and thoughtfully
            planned travel experiences across India.
          </p>

          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="mt-5 flex items-center justify-center gap-2 text-[12px] text-white/80"
          >
            <Link href="/" className="transition-colors hover:text-[#f5c76a]">
              Home
            </Link>

            <ChevronRight size={13} className="text-white/60" />

            <span aria-current="page" className="font-semibold text-white">
              All Packages
            </span>
          </nav>
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 md:py-12 lg:px-10">
        {/* Category and search tools */}
        <div className="flex flex-col gap-5 border-b border-[#e3e9ee] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b17c2a]">
              Our collection
            </p>
            <h2 className="mt-1.5 text-[23px] font-bold tracking-[-.025em] md:text-[27px]">
              Explore Travel Packages
            </h2>
            <p className="mt-1 text-[12px] text-[#718095]">
              Find the journey that suits your travel plans.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
            <label className="relative block sm:w-[280px]">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9aa8b7]"
              />
              <span className="sr-only">Search packages</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search destination or package"
                className="h-11 w-full rounded-xl border border-[#dfe6ed] bg-white pl-10 pr-9 text-[13px] outline-none transition focus:border-[#c49a51] focus:ring-2 focus:ring-[#c49a51]/15"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a98a6]"
                >
                  <X size={16} />
                </button>
              )}
            </label>
            <label className="relative block sm:min-w-[190px]">
              <SlidersHorizontal
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a98a6]"
              />
              <span className="sr-only">Sort packages</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as SortOrder)}
                className="h-11 w-full appearance-none rounded-xl border border-[#dfe6ed] bg-white pl-10 pr-9 text-[13px] outline-none focus:border-[#c49a51]"
              >
                <option value="featured">Featured first</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="duration">Shortest duration</option>
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#8a98a6]"
              />
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Package categories"
          >
            {categoryOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={category === option.value}
                onClick={() => setCategory(option.value)}
                className={`rounded-lg border px-4 py-2.5 text-[12px] font-semibold transition-colors ${
                  category === option.value
                    ? "border-[#102c47] bg-[#102c47] text-white"
                    : "border-[#dfe6ed] bg-white text-[#52677d] hover:border-[#c49a51]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-[12px] text-[#8492a1]">
            Showing{" "}
            <span className="font-semibold text-[#102c47]">
              {visiblePackages.length}
            </span>{" "}
            packages
          </p>
        </div>

        {visiblePackages.length ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visiblePackages.map((item) => (
              <article
                key={item.id}
                className="group flex h-full flex-col overflow-hidden rounded-[16px] border border-[#dde5ec] bg-white transition-colors hover:border-[#cdb07d]"
              >
                <div className="relative h-[205px] overflow-hidden bg-[#e9eff1] sm:h-[220px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image}
                    alt={`${item.name} travel destination`}
                    loading="lazy"
                    onError={(event) => {
                      if (event.currentTarget.src !== fallbackImage)
                        event.currentTarget.src = fallbackImage;
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
                  />
                  <span className="absolute left-3 top-3 rounded-md bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#17364f]">
                    {item.category === "yatra" ? "Tirth Yatra" : "Holiday"}
                  </span>
                  <span className="absolute bottom-3 right-3 rounded-md bg-[#102c47]/90 px-2.5 py-1.5 text-[11px] font-semibold text-white">
                    {item.durationLabel}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex items-center gap-1.5 text-[11px] text-[#8290a0]">
                    <MapPin size={13} className="text-[#b98534]" />{" "}
                    {item.location}
                  </p>
                  <h3 className="mt-2 text-[17px] font-bold leading-snug text-[#102c47]">
                    {item.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 min-h-[42px] text-[12px] leading-[21px] text-[#637589]">
                    {item.description}
                  </p>
                  <div className="mt-auto pt-4">
                    <div className="flex items-end justify-between border-t border-[#edf0f2] pt-4">
                      <div>
                        <p className="text-[11px] text-[#8996a5]">
                          Starting from / person
                        </p>
                        <p className="mt-1 text-[20px] font-bold tracking-tight text-[#102c47]">
                          {item.priceLabel}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#8d99a7]">
                        Price subject to confirmation
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {item.detailHref ? (
                        <Link
                          href={item.detailHref}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d8e1e9] text-[12px] font-semibold text-[#102c47] transition hover:border-[#b98534]"
                        >
                          View Details <ArrowUpRight size={14} />
                        </Link>
                      ) : (
                        <Link
                          href="/#search"
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#d8e1e9] text-[12px] font-semibold text-[#102c47] transition hover:border-[#b98534]"
                        >
                          Plan Trip <ArrowRight size={14} />
                        </Link>
                      )}
                      <a
                        href={whatsappHref(item.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#102c47] text-[12px] font-semibold text-white transition hover:bg-[#1e4664]"
                      >
                        Enquire Now <ArrowUpRight size={14} />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-[#d8e1e8] bg-white px-5 py-16 text-center">
            <Search size={26} className="mx-auto text-[#b5c0ca]" />
            <h3 className="mt-3 text-[17px] font-semibold">
              No packages found
            </h3>
            <p className="mt-1 text-[13px] text-[#718095]">
              Try a different destination or category.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQuery("");
                setSort("featured");
              }}
              className="mt-5 rounded-lg border border-[#d8e1e9] px-4 py-2 text-[12px] font-semibold"
            >
              Clear filters
            </button>
          </div>
        )}
        <p className="mt-6 text-center text-[11px] leading-5 text-[#8391a0]">
          Package details and prices are static previews. Final dates,
          availability and quotations are confirmed by our team.
        </p>
      </section>
    </main>
  );
}
