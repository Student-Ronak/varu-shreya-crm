"use client";

import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, A11y } from "swiper/modules";
import "swiper/css";
import { useEffect, useState } from "react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

import {
  ArrowUpRight,
  Clock3,
  MapPin,
  MessageCircle,
  Check,
  ImageIcon,
  Compass,
} from "lucide-react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

type Package = {
  id: number;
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
  discount_percentage?: number;
};

// ========================================
// IMAGE URL
// ========================================

function getImageUrl(image: string | null) {
  if (!image) return "";

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  const cleanImage = image.replace(/\\/g, "/").replace(/^\/+/, "");

  if (cleanImage.startsWith("uploads/")) {
    return `${API_BASE}/${cleanImage}`;
  }

  if (cleanImage.includes("/")) {
    return `${API_BASE}/uploads/${cleanImage}`;
  }

  return `${API_BASE}/uploads/tour-packages/${encodeURIComponent(cleanImage)}`;
}

// ========================================
// PRICE FORMAT
// ========================================

function formatPrice(price: string | number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

// ========================================
// PACKAGE INCLUSIONS
// ========================================

function getInclusions(value: string | null) {
  if (!value) return [];

  return value
    .split(/,|\n|;/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

// ========================================
// WHATSAPP URL
// ========================================

function whatsappUrl(name: string, phone: string) {
  const message = encodeURIComponent(
    `Hello Varu Shreya, I am interested in ${name}. Please share the itinerary, availability and final price.`,
  );

  return phone ? `https://wa.me/${phone}?text=${message}` : "/contact";
}

// ========================================
// PACKAGE IMAGE
// ========================================

function PackagePhoto({ image, name }: { image: string | null; name: string }) {
  const [broken, setBroken] = useState(false);

  const src = getImageUrl(image);

  if (!src || broken) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#edf2f6] text-[#91a2b1]">
        <ImageIcon size={38} strokeWidth={1.2} />

        <span className="text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
  );
}

// ========================================
// LOADING SKELETON
// ========================================

function PackageSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="h-[220px] bg-slate-200" />

      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 rounded bg-slate-200" />

        <div className="h-3 w-full rounded bg-slate-100" />

        <div className="h-3 w-2/3 rounded bg-slate-100" />

        <div className="h-12 rounded-lg bg-slate-100" />

        <div className="h-6 w-1/3 rounded bg-slate-200" />

        <div className="grid grid-cols-2 gap-3">
          <div className="h-10 rounded-lg bg-slate-200" />

          <div className="h-10 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

// ========================================
// MAIN COMPONENT
// ========================================

export default function PopularPackages() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { details } = useWebsiteDetails();

  const phone = (details?.phone1 || "").replace(/\D/g, "");

  const normalizedPhone = phone.length === 10 ? `91${phone}` : phone;

  const WHATSAPP_NUMBER = /^[1-9]\d{7,14}$/.test(normalizedPhone)
    ? normalizedPhone
    : "";
  useEffect(() => {
    const controller = new AbortController();

    async function fetchPackages() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_BASE}/api/public/tour-packages`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Unable to fetch packages (${response.status})`);
        }

        const data = await response.json();

        if (!data.success || !Array.isArray(data.packages)) {
          throw new Error("Invalid package response");
        }

        if (!controller.signal.aborted) {
          setPackages(data.packages);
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
  }, []);

  const categories = Array.from(
    new Set(
      packages
        .map((pkg) => pkg.category_name)
        .filter((name): name is string => Boolean(name)),
    ),
  );
  const filteredPackages = packages
    .filter((pkg) => category === "all" || pkg.category_name === category)
    .slice(0, 6);

  return (
    <section
      id="packages"
      aria-labelledby="popular-packages-heading"
      className="bg-white py-4 md:py-4"
    >
      <div className="container-xl">
        <div className="relative mb-6 flex flex-col items-center text-center">
          <h2
            id="popular-packages-heading"
            className="mt-2 text-[23px] font-bold leading-tight tracking-tight text-[#103c32] sm:text-[28px] lg:text-[30px]"
          >
            Popular Tour Packages
          </h2>

          <p className="mt-1 text-[13px] leading-5 text-slate-500 sm:text-[14px]">
            Discover beautiful destinations and thoughtfully planned journeys
            with Varu Shreya.
          </p>
        </div>

        {!loading && !error && categories.length > 0 && (
          <div
            className="mb-6 flex gap-2 overflow-x-auto pb-2 sm:justify-center"
            role="group"
            aria-label="Filter tour packages"
          >
            {[
              { value: "all", label: "All Packages" },
              ...categories.map((name) => ({ value: name, label: name })),
            ].map((tab) => (
              <button
                key={tab.value}
                type="button"
                aria-pressed={category === tab.value}
                onClick={() => setCategory(tab.value)}
                className={`shrink-0 whitespace-nowrap rounded-md border px-4 py-2.5 text-xs font-semibold transition-colors ${category === tab.value ? "border-[#102941] bg-[#102941] text-white" : "border-[#dce4eb] bg-white text-[#102941] hover:border-[#c59a4b]"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* LOADING STATE */}

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <PackageSkeleton key={index} />
            ))}
          </div>
        )}

        {/* ERROR STATE */}

        {!loading && error && (
          <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center">
            <Compass size={35} className="mx-auto mb-3 text-[#b98534]" />

            <p className="font-semibold text-[#102941]">
              Unable to load packages
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Please try again later.
            </p>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading && !error && filteredPackages.length === 0 && (
          <div className="rounded-xl border border-slate-200 bg-white py-12 text-center">
            <Compass size={36} className="mx-auto mb-3 text-[#b98534]" />

            <h3 className="font-semibold text-[#102941]">
              New journeys coming soon
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Explore our other travel services.
            </p>
          </div>
        )}

        {/* PACKAGE LIST */}

        {!loading && !error && filteredPackages.length > 0 && (
          <Swiper
            key={category}
            modules={[Autoplay, A11y]}
            slidesPerView={1.12}
            spaceBetween={14}
            speed={650}
            watchOverflow
            rewind
            autoplay={
              filteredPackages.length > 1
                ? {
                    delay: 3500,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            breakpoints={{
              480: { slidesPerView: 1.5, spaceBetween: 16 },
              640: { slidesPerView: 2, spaceBetween: 18 },
              1024: { slidesPerView: 3, spaceBetween: 20 },
            }}
            className="!pb-2 [&_.swiper-slide]:!h-auto"
          >
            {filteredPackages.map((pkg) => {
              const regularPrice = Number(pkg.regular_price);

              const effectivePrice = Number(pkg.effective_price);

              const hasDiscount =
                regularPrice > 0 &&
                effectivePrice >= 0 &&
                effectivePrice < regularPrice;

              const discount = hasDiscount
                ? Math.round(
                    ((regularPrice - effectivePrice) / regularPrice) * 100,
                  )
                : 0;

              const inclusions = getInclusions(pkg.inclusions);

              const location = [pkg.city_name, pkg.state_name]
                .filter(Boolean)
                .join(", ");

              const detailsUrl = `/packages/${pkg.slug}`;

              return (
                <SwiperSlide key={pkg.id}>
                  <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-[#dce4eb] bg-white transition-colors duration-300 hover:border-[#c5a573]">
                    {/* PACKAGE IMAGE */}

                    <Link
                      href={detailsUrl}
                      className="relative block h-[215px] overflow-hidden bg-[#edf2f6] sm:h-[230px]"
                    >
                      <PackagePhoto
                        key={pkg.cover_image || "no-image"}
                        image={pkg.cover_image}
                        name={pkg.title}
                      />

                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071b2c]/80 via-transparent to-transparent" />

                      {/* CATEGORY */}

                      <span className="absolute left-3 top-3 rounded-md bg-white/95 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#102941]">
                        {pkg.category_name || "Tour Package"}
                      </span>

                      {/* DISCOUNT */}

                      {discount > 0 && (
                        <span className="absolute right-3 top-3 rounded-md bg-[#eec46c] px-2.5 py-1.5 text-[11px] font-bold text-[#102941]">
                          {discount}% OFF
                        </span>
                      )}

                      {/* DURATION */}

                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 pb-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                          <Clock3 size={15} />
                          {pkg.duration_days} Days · {pkg.duration_nights}{" "}
                          Nights
                        </span>
                      </div>
                    </Link>

                    {/* PACKAGE CONTENT */}

                    <div className="flex flex-1 flex-col p-4">
                      <Link
                        href={detailsUrl}
                        className="line-clamp-2 text-[17px] font-bold leading-6 text-[#102941] transition-colors hover:text-[#ad7b31]"
                      >
                        {pkg.title}
                      </Link>

                      <p className="mt-2 line-clamp-2 min-h-10 text-[13px] leading-5 text-slate-500">
                        {pkg.short_description ||
                          "Discover a memorable journey with Varu Shreya."}
                      </p>

                      {/* LOCATION */}

                      {location && (
                        <div className="mt-4 flex items-center gap-2 rounded-lg border border-[#eee9df] bg-[#faf8f3] px-3 py-2.5">
                          <MapPin
                            size={15}
                            className="shrink-0 text-[#b3813e]"
                          />

                          <span className="truncate text-[12px] font-medium text-[#19344e]">
                            {location}
                          </span>
                        </div>
                      )}

                      {/* INCLUSIONS */}

                      {inclusions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-2 border-t border-slate-100 pt-3">
                          {inclusions.map((item, index) => (
                            <span
                              key={`${item}-${index}`}
                              className="inline-flex items-start gap-1 text-[11px] leading-4 text-slate-600"
                            >
                              <Check
                                size={13}
                                className="mt-0.5 shrink-0 text-[#2b8a67]"
                              />

                              {item}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* PRICE AND ACTIONS */}

                      <div className="mt-2 pt-1">
                        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                          <div>
                            <span className="block text-[11px] text-slate-500">
                              Starting from
                            </span>

                            <div className="mt-1 flex flex-wrap items-baseline gap-2">
                              <span className="text-[25px] font-bold leading-none tracking-tight text-[#102941]">
                                {formatPrice(effectivePrice)}
                              </span>

                              {hasDiscount && (
                                <span className="text-[12px] text-slate-400 line-through">
                                  {formatPrice(regularPrice)}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-right text-[10px] leading-4 text-slate-400">
                            Final fare
                            <br />
                            on enquiry
                          </span>
                        </div>

                        {/* BUTTONS */}

                        <div className="mt-4 grid grid-cols-2 gap-2.5">
                          <Link
                            href={detailsUrl}
                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-[#ccd7e1] bg-white px-2 text-[12px] font-semibold text-[#102941] transition-colors hover:border-[#b98534] hover:bg-[#faf8f3]"
                          >
                            View Details
                            <ArrowUpRight size={14} />
                          </Link>

                          <a
                            href={whatsappUrl(pkg.title, WHATSAPP_NUMBER)}
                            target={WHATSAPP_NUMBER ? "_blank" : undefined}
                            rel="noopener noreferrer"
                            aria-label={`Enquire about ${pkg.title}`}
                            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[#102941] px-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#b98534]"
                          >
                            <MessageCircle size={15} />
                            Enquire Now
                          </a>
                        </div>
                      </div>
                    </div>
                  </article>
                </SwiperSlide>
              );
            })}
          </Swiper>
        )}
      </div>
    </section>
  );
}
