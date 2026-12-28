"use client";

import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, A11y } from "swiper/modules";
import { Quote, Star, MapPin } from "lucide-react";

import "swiper/css";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

type Testimonial = {
  id: number;
  name: string;
  description: string | null;
  rating: number | string;
  testimonial_type: number | string;
  location: string | null;
};

type TestimonialsResponse = {
  success: boolean;
  testimonials: Testimonial[];
  message?: string;
};

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] || "")
    .join("")
    .toUpperCase();
}

function getRating(value: number | string) {
  const rating = Number(value);
  return Number.isFinite(rating)
    ? Math.max(0, Math.min(5, Math.round(rating)))
    : 0;
}

function ReviewCard({ item }: { item: Testimonial }) {
  const rating = getRating(item.rating);

  return (
    <article className="flex h-full min-h-[230px] w-full min-w-0 flex-col rounded-xl border border-[#e1e7ec] bg-white p-3 transition-colors hover:border-[#c9ad77] sm:p-4">
      <div className="flex items-center justify-between gap-3">
        <div
          className="flex items-center gap-1"
          role="img"
          aria-label={`${rating} out of 5 stars`}
        >
          {Array.from({ length: 5 }, (_, index) => (
            <Star
              key={index}
              size={15}
              aria-hidden="true"
              className={
                index < rating
                  ? "fill-[#e7ae25] text-[#e7ae25]"
                  : "fill-[#e6ebef] text-[#e6ebef]"
              }
            />
          ))}
        </div>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff6df] text-[#be8b2e]">
          <Quote size={18} strokeWidth={1.8} aria-hidden="true" />
        </div>
      </div>

      {item.description?.trim() && (
        <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-[1.85] text-[#475569]">
          “{item.description.trim()}”
        </p>
      )}

      <div className="mt-auto pt-2">
        <div className="flex items-center gap-3 border-t border-[#eef1f4] pt-2">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#102c47] text-[13px] font-bold text-white"
          >
            {getInitials(item.name)}
          </div>

          <div className="min-w-0 flex-1">
            <p className="break-words text-[14px] font-semibold text-[#102c47]">
              {item.name}
            </p>

            {item.location?.trim() && (
              <p className="mt-1 flex items-start gap-1.5 break-words text-[12px] text-[#718096]">
                <MapPin
                  size={13}
                  className="mt-0.5 shrink-0 text-[#b98534]"
                  aria-hidden="true"
                />
                <span className="min-w-0">{item.location}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function ReviewSkeleton() {
  return (
    <div className="min-h-[230px] animate-pulse rounded-xl border border-[#e1e7ec] bg-white p-5">
      <div className="mb-5 h-4 w-24 rounded bg-slate-200" />
      <div className="space-y-3">
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-3/4 rounded bg-slate-100" />
      </div>
      <div className="mt-9 flex items-center gap-3 border-t border-slate-100 pt-4">
        <div className="h-11 w-11 rounded-full bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 rounded bg-slate-200" />
          <div className="h-3 w-16 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export default function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTestimonials() {
      setLoading(true);
      setError(false);

      try {
        const response = await fetch(`${API_URL}/api/public/testimonials`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data: TestimonialsResponse = await response.json();

        if (
          !response.ok ||
          !data.success ||
          !Array.isArray(data.testimonials)
        ) {
          throw new Error("Unable to load testimonials");
        }

        if (!controller.signal.aborted) {
          setTestimonials(
            data.testimonials.filter(
              (item) => Number(item.testimonial_type) === 1,
            ),
          );
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchTestimonials();
    return () => controller.abort();
  }, [retry]);

  // No dummy reviews or empty testimonial section on the public homepage.
  if (!loading && !error && testimonials.length === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="overflow-hidden bg-[#f7f9fb] py-6 md:py-8"
    >
      <div className="container-xl">
        <div className="mb-6 text-center">
          <h2
            id="testimonials-title"
            className="text-[24px] font-bold leading-tight tracking-[-.025em] text-[#102c47] sm:text-[29px]"
          >
            What Our <span className="text-[#d49d16]">Travellers Say</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-6 text-slate-500">
            Experiences shared by travellers who have journeyed with us.
          </p>
        </div>

        {loading ? (
          <div
            aria-busy="true"
            aria-label="Loading testimonials"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <ReviewSkeleton />
            <div className="hidden sm:block">
              <ReviewSkeleton />
            </div>
            <div className="hidden lg:block">
              <ReviewSkeleton />
            </div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-slate-200 bg-white py-8 text-center">
            <p role="status" className="text-[13px] text-slate-500">
              Traveller reviews are temporarily unavailable.
            </p>
            <button
              type="button"
              onClick={() => setRetry((value) => value + 1)}
              className="mt-3 rounded-md border border-[#d8e1e9] px-4 py-2 text-[12px] font-semibold text-[#102941] hover:border-[#b98534]"
            >
              Try Again
            </button>
          </div>
        ) : (
          <Swiper
            modules={[Autoplay, A11y]}
            slidesPerView={1}
            spaceBetween={16}
            speed={550}
            watchOverflow
            rewind
            grabCursor={testimonials.length > 1}
            autoplay={
              testimonials.length > 1
                ? {
                    delay: 3500,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            breakpoints={{
              640: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 18 },
            }}
            className="!overflow-hidden [&_.swiper-wrapper]:items-stretch"
            aria-label="Traveller testimonials carousel"
          >
            {testimonials.map((item) => (
              <SwiperSlide key={item.id} className="!flex !h-auto">
                <ReviewCard item={item} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
