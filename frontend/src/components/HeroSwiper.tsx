"use client";

import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { Autoplay, Navigation, Pagination, A11y } from "swiper/modules";

import { Swiper, SwiperSlide } from "swiper/react";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const slides = [
  {
    title: "Explore more. Travel better.",
    subtitle:
      "Cabs, hotels, spiritual journeys and holidays — planned around you.",
    label: "VARU SHREYA TOURS & TRAVELS",
    image:
      "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=2200&q=85",
    alt: "Taj Mahal at sunrise in Agra",
    href: "/packages",
    cta: "Explore packages",
  },
  {
    title: "Travel made simple.",
    subtitle:
      "Thoughtfully selected destinations and personalised trip planning.",
    label: "YOUR NEXT JOURNEY STARTS HERE",
    image:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=2200&q=85",
    alt: "Rajasthan heritage architecture",
    href: "/packages",
    cta: "Browse journeys",
  },
  {
    title: "Find your perfect escape.",
    subtitle:
      "From scenic holidays to peaceful pilgrimages, discover more with us.",
    label: "DISCOVER BEAUTIFUL INDIA",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=2200&q=85",
    alt: "Kerala backwaters and palm trees",
    href: "/#holidays",
    cta: "Explore holidays",
  },
];

type SlideType = (typeof slides)[number];

function HeroSlide({ slide, index }: { slide: SlideType; index: number }) {
  return (
    <div className="relative h-full w-full">
      {/* Background image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={slide.image}
        alt={slide.alt}
        fetchPriority={index === 0 ? "high" : "auto"}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#071b2c]/85 via-[#071b2c]/50 to-[#071b2c]/10" />

      {/* Content */}
      <div className="container-xl relative flex h-full items-center pb-[110px] pt-7 sm:pb-[100px]">
        <div className="max-w-[540px]">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f1ce8c] sm:text-xs">
            {slide.label}
          </p>

          {index === 0 ? (
            <h1 className="max-w-[530px] text-[32px] font-semibold leading-[1.18] tracking-[-0.025em] sm:text-[40px] lg:text-[46px]">
              {slide.title}
            </h1>
          ) : (
            <h2 className="max-w-[530px] text-[32px] font-semibold leading-[1.18] tracking-[-0.025em] sm:text-[40px] lg:text-[46px]">
              {slide.title}
            </h2>
          )}

          <p className="mt-3 max-w-[460px] text-[13px] leading-6 text-white/85 sm:text-[15px] sm:leading-7">
            {slide.subtitle}
          </p>

          <a
            href={slide.href}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#f3bf42] px-5 py-2.5 text-[13px] font-semibold text-[#152b3e] transition hover:bg-[#ffd16a]"
          >
            {slide.cta}
            <ArrowRight size={15} />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function HeroSwiper() {
  const [mounted, setMounted] = useState(false);

  // Swiper must initialize after browser hydration.
  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section
      aria-label="Featured travel destinations"
      className="hero-swiper relative isolate h-[420px] overflow-hidden bg-[#17334a] text-white sm:h-[460px] lg:h-[485px]"
    >
      {!mounted ? (
        // Stable initial banner for server rendering.
        <div className="h-full w-full">
          <HeroSlide slide={slides[0]} index={0} />
        </div>
      ) : (
        <>
          <Swiper
            modules={[Autoplay, Navigation, Pagination, A11y]}
            slidesPerView={1}
            loop={slides.length > 1}
            speed={650}
            autoplay={{
              delay: 4800,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            navigation={{
              prevEl: ".hero-prev",
              nextEl: ".hero-next",
            }}
            pagination={{
              el: ".hero-pagination",
              clickable: true,
            }}
            observer
            observeParents
            className="h-full w-full"
            aria-label="Travel banners"
          >
            {slides.map((slide, index) => (
              <SwiperSlide key={slide.title}>
                <HeroSlide slide={slide} index={index} />
              </SwiperSlide>
            ))}
          </Swiper>

          {/* Previous / Next Controls */}
          <div className="container-xl pointer-events-none absolute inset-x-0 bottom-[125px] z-10 hidden justify-end sm:flex">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous banner"
                className="hero-prev flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-black/20 text-white transition hover:bg-white/20"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                aria-label="Next banner"
                className="hero-next flex h-9 w-9 items-center justify-center rounded-full border border-white/60 bg-black/20 text-white transition hover:bg-white/20"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {/* Pagination */}
          {/* <div className="hero-pagination absolute bottom-[126px] left-1/2 z-10 flex w-auto -translate-x-1/2 items-center justify-center gap-1 sm:bottom-[124px]" /> */}
        </>
      )}

      <style jsx global>{`
        .hero-swiper .hero-pagination .swiper-pagination-bullet {
          width: 7px;
          height: 7px;
          margin: 0 4px;
          background: white;
          opacity: 0.55;
        }

        .hero-swiper .hero-pagination .swiper-pagination-bullet-active {
          width: 23px;
          border-radius: 999px;
          background: #f3bf42;
          opacity: 1;
        }
      `}</style>
    </section>
  );
}
