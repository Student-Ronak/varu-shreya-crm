"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  MessageCircle,
  Sparkles,
} from "lucide-react";
import { holidayPackages, imagery } from "@/lib/data";

// Static demo content only. Pricing and durations come from your existing data.ts.
// Replace only the supporting descriptions when final package information is available.
const presentation = [
  {
    image: imagery.kerala,
    alt: "Kerala backwaters and tropical greenery",
    region: "Kerala, India",
    tag: "Nature & relaxation",
    detail: "Unwind among serene waterways and lush landscapes.",
    color: "#287568",
  },
  {
    image: imagery.rajasthan,
    alt: "Rajasthan royal heritage architecture",
    region: "Rajasthan, India",
    tag: "Heritage escapes",
    detail: "Explore royal architecture, vibrant cities and culture.",
    color: "#ad7137",
  },
  {
    image: imagery.mountain,
    alt: "Scenic mountain valley",
    region: "Himalayan getaways",
    tag: "Mountain retreats",
    detail: "Trade busy days for cool air and mountain views.",
    color: "#406f89",
  },
];

const businessNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "").replace(
  /\D/g,
  "",
);

function whatsappUrl(name: string, days: string, price: string) {
  const text = encodeURIComponent(
    `Hello Varu Shreya, I'm interested in the ${name} holiday package (${days}, starting ${price} per person). Please share itinerary, available dates, inclusions and final quotation.`,
  );
  return businessNumber
    ? `https://wa.me/${businessNumber}?text=${text}`
    : `https://api.whatsapp.com/send?text=${text}`;
}

export default function HolidayCollection() {
  return (
    <section
      id="holidays"
      className="bg-[#fafbfc] py-6 md:py-6"
      aria-labelledby="holiday-title"
    >
      <div className="container-xl">
        <div className="relative mb-7 text-center md:mb-9">
          <div className="mb-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-[#b17d37]">
            <span className="h-px w-5 bg-[#d5af78]" /> The holiday edit{" "}
            <span className="h-px w-5 bg-[#d5af78]" />
          </div>
          <h2
            id="holiday-title"
            className="text-[24px] font-bold leading-tight tracking-[-.025em] text-[#102941] sm:text-[28px]"
          >
            Discover Your Next Escape
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-6 text-slate-500">
            Handpicked getaways for beautiful memories, easy planning and a
            change of scenery.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {holidayPackages.map((trip, index) => {
            const view = presentation[index % presentation.length];
            return (
              <article
                key={trip.name}
                className="group flex h-full flex-col overflow-hidden rounded-[15px] border border-[#dce5eb] bg-white transition-colors duration-200 hover:border-[#b9cbd5]"
              >
                <div className="relative h-[215px] overflow-hidden sm:h-[230px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={view.image}
                    alt={view.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#081b2d]/75 via-[#081b2d]/10 to-transparent" />
                  <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#183650]">
                    <Sparkles size={13} className="text-[#ba883c]" /> {view.tag}
                  </span>
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="mb-1 flex items-center gap-1 text-[11px] text-white/85">
                      <MapPin size={12} /> {view.region}
                    </span>
                    <h3 className="text-[20px] font-semibold leading-snug tracking-tight sm:text-[21px]">
                      {trip.name}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-1 flex-col px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-600">
                      <CalendarDays size={14} className="text-[#a8793b]" />{" "}
                      {trip.days
                        .replace("D / ", " Days · ")
                        .replace("N", " Nights")}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Curated getaway
                    </span>
                  </div>
                  <p className="mt-3 min-h-[40px] text-[12px] leading-5 text-slate-500">
                    {view.detail}
                  </p>
                  <div className="mt-4 flex items-end justify-between border-t border-[#ecf0f2] pt-3">
                    <div>
                      <p className="text-[11px] text-slate-500">
                        Starting from / person
                      </p>
                      <p className="mt-0.5 text-[21px] font-bold leading-tight tracking-tight text-[#102941]">
                        {trip.price}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Enquire for dates
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <Link
                      href="#search"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#cbd9e3] bg-white px-2 text-[12px] font-semibold text-[#12314b] transition-colors hover:bg-[#f4f8fa]"
                    >
                      Explore Trip <ArrowRight size={14} />
                    </Link>
                    <a
                      href={whatsappUrl(trip.name, trip.days, trip.price)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#12314b] px-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#214f6d]"
                    >
                      <MessageCircle size={14} /> Enquire Now
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
