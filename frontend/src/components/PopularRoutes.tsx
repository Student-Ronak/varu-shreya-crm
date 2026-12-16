"use client";

import { useRef } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import "swiper/css";
import {
  ArrowRight,
  BusFront,
  CarFront,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Plane,
  TrainFront,
} from "lucide-react";
import { routes } from "@/lib/data";

type RouteType = "Cabs" | "Trains" | "Flights" | "Buses";
type Route = { from: string; to: string; type: RouteType; price: string };

const routePhotos: Record<string, string> = {
  "Delhi-Agra-Trains":
    "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=85",
  "Agra-Jaipur-Cabs":
    "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1000&q=85",
  "Delhi-Mumbai-Flights":
    "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1000&q=85",
  "Mumbai-Pune-Buses":
    "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1000&q=85",
  "Delhi-Haridwar-Trains":
    "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=1000&q=85",
  "Delhi-Goa-Flights":
    "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=85",
  "Bengaluru-Chennai-Flights":
    "https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=1000&q=85",
  "Delhi-Dehradun-Flights":
    "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1000&q=85",
};
const fallbackPhoto =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=85";
const extraRoutes: Route[] = [
  { from: "Delhi", to: "Haridwar", type: "Trains", price: "Ask for fares" },
  { from: "Delhi", to: "Goa", type: "Flights", price: "Ask for fares" },
  { from: "Bengaluru", to: "Chennai", type: "Flights", price: "Ask for fares" },
  { from: "Delhi", to: "Dehradun", type: "Flights", price: "Ask for fares" },
];
const popularRoutes = [...(routes as Route[]), ...extraRoutes];
const iconMap = {
  Cabs: CarFront,
  Trains: TrainFront,
  Flights: Plane,
  Buses: BusFront,
};
const whatsappNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /\D/g,
  "",
);

function whatsappHref(route: Route) {
  const msg = `Hello Varu Shreya, I would like to enquire about ${route.from} to ${route.to} by ${route.type}. Please share available options, fares and details.`;
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
}

export default function PopularRoutes() {
  const swiperRef = useRef<SwiperInstance | null>(null);
  return (
    <section
      id="popular-routes"
      aria-labelledby="popular-routes-title"
      className="w-full bg-white py-10 md:py-14"
    >
      <div className="w-full px-4 sm:px-6 lg:px-8">
        {/* Heading is centered against the full section, independently of arrows. */}
        <div className="relative mb-6 text-center md:mb-7">
          <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#b98534]">
            TRAVEL DESTINATIONS
          </p>
          <h2
            id="popular-routes-title"
            className="mt-1.5 text-[23px] font-bold leading-tight tracking-tight text-[#102941] md:text-[28px]"
          >
            Popular Routes
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-5 text-slate-500">
            Discover popular routes and enquire for your next trip.
          </p>
        </div>
        <Swiper
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          slidesPerView={1}
          spaceBetween={14}
          loop={popularRoutes.length > 4}
          speed={450}
          grabCursor
          breakpoints={{
            640: { slidesPerView: 2, spaceBetween: 14 },
            1024: { slidesPerView: 3, spaceBetween: 16 },
            1280: { slidesPerView: 4, spaceBetween: 18 },
          }}
          className="!overflow-hidden"
        >
          {popularRoutes.map((route, index) => {
            const Icon = iconMap[route.type];
            const photo =
              routePhotos[`${route.from}-${route.to}-${route.type}`] ??
              fallbackPhoto;
            return (
              <SwiperSlide
                key={`${route.from}-${route.to}-${route.type}-${index}`}
                className="!h-auto"
              >
                <article className="flex h-full flex-col overflow-hidden rounded-xl border border-[#dbe3eb] bg-white transition-colors hover:border-[#cba366]">
                  <div className="relative h-[175px] overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt={`${route.to} travel destination`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                      onError={(event) => {
                        if (
                          !event.currentTarget.src.includes(
                            "photo-1488646953014",
                          )
                        )
                          event.currentTarget.src = fallbackPhoto;
                      }}
                    />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#102941]">
                      <Icon size={14} className="text-[#b98534]" />
                      {route.type}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="flex items-center gap-2 text-[15px] font-bold text-[#102941]">
                      <span className="truncate">{route.from}</span>
                      <ArrowRight
                        size={15}
                        className="shrink-0 text-[#b98534]"
                      />
                      <span className="truncate">{route.to}</span>
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-500">
                      {route.price}
                    </p>
                    <div className="mt-4 border-t border-[#e7edf2] pt-3">
                      <a
                        href={whatsappHref(route)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[#cad8e5] bg-[#f8fafc] text-xs font-semibold text-[#102941] transition hover:border-[#bd8e41] hover:bg-[#fff9ed]"
                      >
                        <MessageCircle size={15} /> Enquire Now{" "}
                        <ArrowRight size={14} />
                      </a>
                    </div>
                  </div>
                </article>
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    </section>
  );
}
