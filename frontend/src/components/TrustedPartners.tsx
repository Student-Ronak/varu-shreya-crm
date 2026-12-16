"use client";

import { useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Autoplay } from "swiper/modules";
import "swiper/css";

import { ChevronLeft, ChevronRight, Handshake } from "lucide-react";

export type TravelPartner = {
  id: number;
  name: string;
  logoUrl?: string;
  websiteUrl?: string;
  isActive: boolean;
  sortOrder: number;
};

// Add actual approved partner logos here.
// Future: This data will come from the Admin API.

const demoPartners: TravelPartner[] = [
  {
    id: 1,
    name: "Airbnb",
    logoUrl: "https://cdn.simpleicons.org/airbnb/FF5A5F",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 2,
    name: "Booking.com",
    logoUrl: "https://cdn.simpleicons.org/bookingdotcom/003B95",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 3,
    name: "Uber",
    logoUrl: "https://cdn.simpleicons.org/uber/000000",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 4,
    name: "Trip.com",
    logoUrl: "https://cdn.simpleicons.org/tripdotcom/287DFA",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 5,
    name: "OYO",
    logoUrl: "https://cdn.simpleicons.org/oyo/EE2E24",
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 6,
    name: "Expedia",
    logoUrl: "https://cdn.simpleicons.org/expedia/003B61",
    isActive: true,
    sortOrder: 6,
  },
];

export default function TrustedPartners({
  partners = demoPartners,
}: {
  partners?: TravelPartner[];
}) {
  const swiperRef = useRef<SwiperInstance | null>(null);

  const items = partners
    .filter((p) => p.isActive && p.logoUrl?.trim())
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (items.length === 0) return null;

  return (
    <section
      id="trusted-partners"
      aria-labelledby="trusted-partners-heading"
      className="bg-white py-12 md:py-16"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* HEADING */}
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#ead9b9] bg-[#fffaf0] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#ae7a26]">
            <Handshake size={14} />
            OUR TRAVEL NETWORK
          </span>

          <h2
            id="trusted-partners-heading"
            className="mt-3 text-[25px] font-bold tracking-tight text-[#102941] md:text-[30px]"
          >
            Trusted Travel Partners
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-[13px] text-[#66768b]">
            Our travel network, bringing trusted services together.
          </p>
        </div>

        {/* LOGO SLIDER */}
        <div className="relative">
          <Swiper
            modules={[Autoplay]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            slidesPerView={1}
            spaceBetween={16}
            speed={650}
            loop={items.length > 5}
            autoplay={
              items.length > 1
                ? {
                    delay: 2500,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            breakpoints={{
              480: {
                slidesPerView: 2,
                spaceBetween: 12,
              },
              768: {
                slidesPerView: 3,
                spaceBetween: 15,
              },
              1024: {
                slidesPerView: 4,
                spaceBetween: 16,
              },
              1280: {
                slidesPerView: 5,
                spaceBetween: 18,
              },
            }}
            grabCursor
            className="!overflow-hidden"
          >
            {items.map((partner) => {
              const logo = (
                <div className="group flex h-[125px] items-center justify-center rounded-[14px] border border-[#e3e9ef] bg-white px-6 transition-colors duration-300 hover:border-[#d2a456]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={partner.logoUrl!}
                    alt={`${partner.name} logo`}
                    loading="lazy"
                    className="max-h-[76px] w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              );

              return (
                <SwiperSlide key={partner.id} className="!h-auto">
                  {partner.websiteUrl ? (
                    <a
                      href={partner.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Visit ${partner.name}`}
                      className="block"
                    >
                      {logo}
                    </a>
                  ) : (
                    logo
                  )}
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>
      </div>
    </section>
  );
}
