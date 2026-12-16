"use client";

import { useEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Autoplay, A11y } from "swiper/modules";
import { ChevronLeft, ChevronRight, Quote, Star, MapPin } from "lucide-react";
import "swiper/css";

type Testimonial = {
  id: number;
  name: string;
  initials: string;
  trip: string;
  rating: number;
  review: string;
};

// DEMO content only. Replace with real, consented customer reviews before production.
const demoReviews: Testimonial[] = [
  {
    id: 1,
    name: "Sample Traveller 01",
    initials: "T1",
    trip: "Char Dham Yatra · Demo",
    rating: 5,
    review:
      "This is placeholder review text to preview how a traveller's experience will appear once genuine feedback is added.",
  },
  {
    id: 2,
    name: "Sample Traveller 02",
    initials: "T2",
    trip: "Mathura–Vrindavan · Demo",
    rating: 5,
    review:
      "Demo testimonial for layout testing. Use a verified customer's own words here after receiving permission.",
  },
  {
    id: 3,
    name: "Sample Traveller 03",
    initials: "T3",
    trip: "Rajasthan Holiday · Demo",
    rating: 4,
    review:
      "This example shows the preferred review length, line spacing and card proportions for the final website.",
  },
  {
    id: 4,
    name: "Sample Traveller 04",
    initials: "T4",
    trip: "Kerala Holiday · Demo",
    rating: 5,
    review:
      "Sample feedback only. Actual booking stories, ratings and traveller names should come from approved customer submissions.",
  },
  {
    id: 5,
    name: "Sample Traveller 05",
    initials: "T5",
    trip: "Airport Cab · Demo",
    rating: 4,
    review:
      "Preview the customer review style here. Replace this placeholder with authentic travel feedback when available.",
  },
];

function ReviewCard({ item }: { item: Testimonial }) {
  return (
    <article className="flex h-full min-h-[246px] flex-col rounded-[16px] border border-[#e1e7ec] bg-white px-5 py-5 transition-colors duration-200 hover:border-[#c9ad77] sm:px-6">
      <div className="flex items-center justify-between">
        <div
          className="flex items-center gap-1"
          aria-label={`${item.rating} out of 5 stars`}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <Star
              key={i}
              size={14}
              className={
                i < item.rating
                  ? "fill-[#e7ae25] text-[#e7ae25]"
                  : "fill-[#e6ebef] text-[#e6ebef]"
              }
              aria-hidden="true"
            />
          ))}
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#fff6df] text-[#be8b2e]">
          <Quote size={17} strokeWidth={1.8} aria-hidden="true" />
        </div>
      </div>

      <p className="mt-4 line-clamp-4 flex-1 text-[13px] leading-[1.85] text-[#475569]">
        “{item.review}”
      </p>

      <div className="mt-5 flex items-center gap-3 border-t border-[#eef1f4] pt-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#102c47] text-[11px] font-bold text-white">
          {item.initials}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[#102c47]">
            {item.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[#718096]">
            <MapPin size={11} className="shrink-0" aria-hidden="true" />{" "}
            {item.trip}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function TestimonialsSection() {
  const swiperRef = useRef<SwiperInstance | null>(null);

  const [mounted, setMounted] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section
      id="testimonials"
      className="overflow-hidden bg-[#f7f9fb] py-6 md:py-6"
      aria-labelledby="testimonials-title"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-10">
        <div className="relative mb-7 text-center md:mb-9">
          <h2
            id="testimonials-title"
            className="mt-3 text-[25px] font-bold leading-tight tracking-[-.025em] text-[#102c47] sm:text-[29px]"
          >
            What Our <span className="text-[#d49d16]">Travellers Say</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-6 text-[#64748b]">
            Real journeys deserve real stories. See how traveller feedback will
            appear here.
          </p>
          <p className="mt-1 text-[11px] text-[#a97724]">
            Preview only — sample reviews, not customer endorsements
          </p>
        </div>

        {!mounted ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {demoReviews.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="hidden sm:block first:block lg:block"
              >
                <ReviewCard item={item} />
              </div>
            ))}
          </div>
        ) : (
          <Swiper
            modules={[Autoplay, A11y]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
              setAtStart(swiper.isBeginning);
              setAtEnd(swiper.isEnd);
            }}
            onSlideChange={(swiper) => {
              setAtStart(swiper.isBeginning);
              setAtEnd(swiper.isEnd);
            }}
            slidesPerView={1}
            spaceBetween={16}
            speed={550}
            grabCursor
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            breakpoints={{
              640: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 18 },
            }}
            className="!overflow-hidden"
            aria-label="Traveller testimonials carousel"
          >
            {demoReviews.map((item) => (
              <SwiperSlide key={item.id} className="!h-auto">
                <ReviewCard item={item} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
