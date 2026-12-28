"use client";

import Link from "next/link";
import { useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Autoplay, EffectFade, A11y } from "swiper/modules";

import {
  ArrowUpRight,
  MapPinned,
  Wallet,
  Headphones,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import "swiper/css";
import "swiper/css/effect-fade";

const benefits = [
  {
    icon: MapPinned,
    title: "Complete Travel Solutions",
    description: "Cabs, hotels, holidays and pilgrimage tours.",
  },
  {
    icon: Wallet,
    title: "Transparent Pricing",
    description: "Affordable travel plans with clear quotations.",
  },
  {
    icon: Headphones,
    title: "Personal Assistance",
    description: "Dedicated support throughout your journey.",
  },
  {
    icon: CalendarCheck2,
    title: "Customized Journeys",
    description: "Flexible itineraries designed around your plans.",
  },
];

const destinations = [
  {
    title: "Amer Fort, Jaipur",
    description: "Royal heritage of Rajasthan",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Taj Mahal, Agra",
    description: "Experience the timeless beauty of India",
    image:
      "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Kerala Backwaters",
    description: "Discover nature and peaceful journeys",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=85",
  },
  {
    title: "Goa",
    description: "Beautiful beaches and memorable holidays",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=85",
  },
];

export default function WhyChooseVaruShreya() {
  const swiperRef = useRef<SwiperInstance | null>(null);

  return (
    <section
      id="why-varu-shreya"
      aria-labelledby="why-varu-heading"
      className="bg-[#f7f9fb] py-8 md:py-12"
    >
      <div className="container-xl">
        <div className="grid items-center gap-7 lg:grid-cols-2 lg:gap-10">
          {/* LEFT CONTENT */}
          <div>
            <h2
              id="why-varu-heading"
              className="text-[27px] font-bold leading-[1.25] tracking-tight text-[#102941] sm:text-[34px]"
            >
              Your Trusted{" "}
              <span className="text-[#c99826]">Travel Partner</span>
              <br className="hidden sm:block" /> Across India
            </h2>

            <div className="mt-4 space-y-3 text-[13px] leading-[1.85] text-slate-600 sm:text-[14px]">
              <p>
                Varu Shreya Tours & Travels brings together comfortable
                transportation, memorable holidays and thoughtfully planned
                spiritual journeys across India.
              </p>

              <p>
                Whether you are planning a family vacation, a weekend getaway or
                a pilgrimage, our team helps you choose the right travel
                arrangements according to your budget and preferences.
              </p>
            </div>

            {/* BENEFITS */}
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {benefits.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="group flex items-start gap-3 rounded-lg border border-[#e8edf1] bg-white p-3.5 transition-colors hover:border-[#d5af62]"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff5df] text-[#bc8d27]">
                      <Icon size={19} strokeWidth={1.8} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-[13px] font-bold leading-5 text-[#102941]">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[11px] leading-[17px] text-slate-500 sm:text-[12px]">
                        {item.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>

            <Link
              href="/contact"
              className="mt-5 inline-flex h-10 items-center justify-center gap-2.5 rounded-lg bg-[#102c47] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#214967]"
            >
              Plan Your Journey
              <ArrowUpRight size={15} className="text-[#f3c45f]" />
            </Link>
          </div>

          {/* RIGHT IMAGE CAROUSEL */}
          <div className="relative isolate h-[290px] min-w-0 overflow-hidden rounded-[14px] bg-[#102941] sm:h-[380px] lg:h-[420px]">
            <Swiper
              modules={[Autoplay, EffectFade, A11y]}
              onSwiper={(swiper) => {
                swiperRef.current = swiper;
              }}
              slidesPerView={1}
              effect="fade"
              fadeEffect={{
                crossFade: true,
              }}
              loop={destinations.length > 1}
              speed={850}
              autoplay={{
                delay: 4000,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              className="h-full w-full"
            >
              {destinations.map((item) => (
                <SwiperSlide key={item.title}>
                  <div className="relative h-full w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />

                    {/* Gradient */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#051727]/90 via-transparent to-transparent" />

                    {/* Destination Caption */}
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <h3 className="text-[20px] font-bold text-white sm:text-[24px]">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[12px] leading-5 text-white/90">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            {/* PREVIOUS BUTTON */}
            <button
              type="button"
              aria-label="Previous destination"
              onClick={() => swiperRef.current?.slidePrev()}
              className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-[#102c47]"
            >
              <ChevronLeft size={19} />
            </button>

            {/* NEXT BUTTON */}
            <button
              type="button"
              aria-label="Next destination"
              onClick={() => swiperRef.current?.slideNext()}
              className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-[#102c47]"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
