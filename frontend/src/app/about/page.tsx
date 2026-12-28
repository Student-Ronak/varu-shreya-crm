"use client";

import { useEffect, useState } from "react";
import DOMPurify from "dompurify";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  CarFront,
  ChevronRight,
  Compass,
  Headphones,
  HeartHandshake,
  Hotel,
  Landmark,
  MapPin,
  Plane,
  Route,
  TrainFront,
  Users,
  WalletCards,
  Target,
  Eye,
  Sparkles,
  BusFront,
} from "lucide-react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
import TestimonialsSection from "@/components/TestimonialsSection";
import WhyChooseVaruShreya from "@/components/WhyChooseVaruShreya";
// Replace these illustrative destination images with brand-approved photography.
const photos = {
  hero: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=2000&q=85",
  introduction:
    "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1200&q=85",
  story:
    "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1100&q=85",
  experience:
    "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1100&q=85",
};

const services = [
  {
    title: "Cabs & Transfers",
    desc: "City rides, airport transfers and outstation journeys",
    icon: CarFront,
    href: "/cabs",
  },
  {
    title: "Tour Packages",
    desc: "Holiday packages, pilgrimage tours and customised trips",
    icon: Compass,
    href: "/packages",
  },
  {
    title: "Hotels & Stays",
    desc: "Comfortable accommodation at your favourite destinations",
    icon: Hotel,
    href: "/hotels",
  },
  {
    title: "Flights",
    desc: "Domestic and international flight bookings",
    icon: Plane,
    href: null,
  },
  {
    title: "Trains",
    desc: "Convenient railway ticket booking",
    icon: TrainFront,
    href: null,
  },
  {
    title: "Buses",
    desc: "Intercity bus travel and ticket bookings",
    icon: BusFront,
    href: null,
  },
];

const advantages = [
  {
    title: "One place for every journey",
    desc: "Transport, stays, pilgrimages and holidays together.",
    icon: Route,
  },
  {
    title: "Clear travel quotations",
    desc: "Understand estimated costs and inclusions first.",
    icon: WalletCards,
  },
  {
    title: "Personal assistance",
    desc: "Guidance with dates, routes and arrangements.",
    icon: Headphones,
  },
  {
    title: "Plans around you",
    desc: "Journeys suited to your preferences and schedule.",
    icon: CalendarDays,
  },
];

// Same heading typography as home: 'font-display' for editorial headings,
// compact sans-serif for labels, details and interface text.
function Heading({
  eyebrow,
  title,
  description,
  centered = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  centered?: boolean;
}) {
  return (
    <div
      className={
        centered ? "mx-auto max-w-[650px] text-center" : "max-w-[610px]"
      }
    >
      <p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#b98534]">
        {eyebrow}
      </p>
      <h2 className="font-display mt-2 text-[27px] font-bold leading-[1.2] tracking-[-.025em] text-[#102941] sm:text-[32px] lg:text-[35px]">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-[13px] leading-[1.8] text-[#64758a]">
          {description}
        </p>
      )}
    </div>
  );
}

const container = "mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-8";

function MissionVisionDescription({
  value,
  loading,
}: {
  value?: string | null;
  loading: boolean;
}) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    setHtml(
      DOMPurify.sanitize(value || "", {
        ALLOWED_TAGS: [
          "p",
          "br",
          "strong",
          "b",
          "em",
          "i",
          "u",
          "s",
          "ul",
          "ol",
          "li",
          "blockquote",
          "h2",
          "h3",
          "h4",
        ],
        ALLOWED_ATTR: [],
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
      }),
    );
  }, [value]);

  const className =
    "mt-5 max-w-[490px] whitespace-pre-line text-[13px] leading-[1.9] text-[#65768a] [&_p+p]:mt-2 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5";

  if (loading) {
    return <p className={className}>Loading...</p>;
  }

  if (!value) {
    return <p className={className}>Details will be updated.</p>;
  }

  return (
    <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  );
}

export default function AboutPage() {
  const { details, loading } = useWebsiteDetails();

  return (
    <main className="overflow-hidden bg-white">
      <section className="relative flex min-h-[225px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[250px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photos.hero}
          alt="Travel scenery in Rajasthan"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#071b31]/65" />
        <div className="relative z-10 mx-auto max-w-[850px] px-5 py-8 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#eec66d]/60 bg-[#d7a133]/15 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[.15em] text-[#ffd077]">
            <Sparkles size={13} /> GET TO KNOW US
          </span>
          <h1 className="font-display mt-3 text-[30px] font-bold leading-tight text-white sm:text-[38px]">
            About Varu Shreya
          </h1>
          <p className="mx-auto mt-2 max-w-[600px] text-[13px] leading-6 text-white/85">
            Thoughtful travel planning, meaningful experiences and personal
            guidance.
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-[12px] text-white/80"
          >
            <Link href="/" className="hover:text-[#f4c778]">
              Home
            </Link>
            <ChevronRight size={13} />
            <span aria-current="page" className="font-semibold text-white">
              About Us
            </span>
          </nav>
        </div>
      </section>

      {/* 1: EDITORIAL PHOTO / COPY */}

      <section
        id="who-we-are"
        className="overflow-hidden bg-white py-12 md:py-16"
      >
        <div
          className={`${container} grid items-center gap-9 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12`}
        >
          {/* LEFT IMAGE */}
          <div className="relative pb-4">
            <div className="overflow-hidden rounded-[16px] bg-[#eaf0f2]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos.introduction}
                alt="Heritage travel destination in India"
                loading="lazy"
                className="h-[290px] w-full object-cover object-center sm:h-[340px] lg:h-[380px]"
              />
            </div>

            {/* FLOATING LABEL */}
            <div className="absolute bottom-0 right-4 rounded-xl border border-[#e9e4dc] bg-white px-4 py-3 shadow-[0_8px_22px_rgba(15,35,55,0.06)] sm:right-[-10px]">
              <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#b98534]">
                VARU SHREYA
              </p>
              <p className="font-display mt-1 text-[15px] font-bold text-[#102941]">
                Travel & Experiences
              </p>
            </div>
          </div>

          {/* RIGHT CONTENT */}
          <div className="max-w-[610px] lg:pl-2">
            {/* Eyebrow */}
            <div className="mb-4 flex items-center gap-3">
              <span className="h-[2px] w-7 bg-[#c39339]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b98534]">
                WHO WE ARE
              </span>
            </div>

            {/* Heading */}
            <h2 className="font-display max-w-[530px] text-[24px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[27px] lg:text-[30px]">
              Travel experiences,
              <br className="hidden sm:block" />
              <span className="text-[#bb8935]"> thoughtfully planned.</span>
            </h2>

            {/* Description */}
            <p className="mt-4 max-w-[530px] text-[13px] leading-[1.85] text-[#63748a]">
              Varu Shreya Tour & Travels helps you explore India through
              thoughtfully selected travel services, spiritual journeys, and
              memorable holiday experiences.
            </p>

            <p className="mt-3 max-w-[530px] text-[13px] leading-[1.85] text-[#63748a]">
              From weekend getaways to family pilgrimages, we focus on
              understanding your plans and helping you choose suitable routes,
              comfortable stays and meaningful experiences.
            </p>

            {/* BENEFITS */}
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 border-t border-[#e8ebee] pt-5">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#243f58]">
                <MapPin size={15} className="text-[#b98534]" />
                Destinations across India
              </span>

              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#243f58]">
                <HeartHandshake size={15} className="text-[#b98534]" />
                Personal travel guidance
              </span>
            </div>

            {/* CTA */}
            <Link
              href="/packages"
              className="mt-6 inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#102941] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1c4565]"
            >
              Explore Our Packages
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 2: STORY: TEXT-LED, NO SECOND REPETITIVE CARD */}

      <section
        id="our-story"
        className="border-y border-[#ece8df] bg-[#faf8f3] py-12 md:py-16"
      >
        <div
          className={`${container} grid items-center gap-9 lg:grid-cols-[1.05fr_.95fr] lg:gap-14`}
        >
          {/* LEFT CONTENT */}
          <div className="max-w-[620px]">
            {/* Eyebrow */}

            {/* Heading */}
            <h2 className="font-display max-w-[550px] text-[24px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[27px] lg:text-[30px]">
              Every journey begins
              <br className="hidden sm:block" />
              with a <span className="text-[#bb8935]">conversation.</span>
            </h2>

            {/* Intro */}
            <p className="mt-4 max-w-[540px] whitespace-pre-line text-[13px] leading-[1.85] text-[#63748a]">
              {details?.about_short}
            </p>

            {/* Elegant quote */}
            <div className="mt-6 max-w-[520px] border-l-[3px] border-[#d2a044] bg-white/70 px-5 py-4">
              <p className="font-display text-[15px] italic leading-6 text-[#102941] sm:text-[16px]">
                “Less planning stress. More meaningful travel.”
              </p>
            </div>

            {/* Small signature */}
            <div className="mt-5 flex items-center gap-2 text-[11px] font-medium text-[#8a7758]">
              <span className="h-px w-7 bg-[#d2a044]" />
              THE VARU SHREYA PHILOSOPHY
            </div>
          </div>

          {/* RIGHT IMAGE */}
          <div className="relative">
            <div className="overflow-hidden rounded-[16px] bg-[#eaf0f2]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos.story}
                alt="Taj Mahal in Agra"
                loading="lazy"
                className="h-[290px] w-full object-cover object-center sm:h-[350px] lg:h-[380px]"
              />
            </div>

            {/* Floating Image Label */}
            <div className="absolute bottom-4 left-4 rounded-lg border border-white/70 bg-white/95 px-4 py-2.5 shadow-[0_5px_18px_rgba(16,44,71,0.07)]">
              <p className="text-[9px] font-bold uppercase tracking-[0.13em] text-[#b98534]">
                DISCOVER INDIA
              </p>
              <p className="mt-1 text-[12px] font-semibold text-[#102941]">
                Journeys worth remembering
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3: MISSION & VISION — SIMPLE TWO COLUMN PANELS */}
      <div id="customer-testimonials">
        <TestimonialsSection />
      </div>
      <section id="mission-vision" className="bg-white py-12 md:py-16">
        <div className={container}>
          {/* SECTION HEADING */}
          <div className="mx-auto mb-9 max-w-[650px] text-center">
            <h2 className="font-display text-[24px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[27px] lg:text-[30px]">
              Our Mission <span className="text-[#bb8935]">& Vision</span>
            </h2>

            <p className="mx-auto mt-3 max-w-[530px] text-[13px] leading-[1.8] text-[#64758a]">
              Guided by a simple purpose — making every travel experience
              easier, more meaningful and thoughtfully planned.
            </p>
          </div>

          {/* MISSION & VISION CARDS */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* MISSION */}
            <article className="group relative overflow-hidden rounded-[16px] border border-[#e4e9ed] bg-[#fbfcfd] p-6 transition-colors hover:border-[#dfc48e] sm:p-8">
              {/* Gold top accent */}
              <span className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-[#d6a13b] via-[#efd5a1] to-transparent" />

              <div className="flex items-start gap-4">
                <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[13px] bg-[#fff3df] text-[#b98534]">
                  <Target size={23} strokeWidth={1.7} />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#b98534]">
                    OUR PURPOSE
                  </span>

                  <h3 className="font-display mt-1 text-[21px] font-bold leading-tight text-[#102941] sm:text-[23px]">
                    {details?.mission_heading || "Our Mission"}
                  </h3>
                </div>
              </div>

              <MissionVisionDescription
                value={details?.mission_description}
                loading={loading}
              />

              <div className="mt-6 flex flex-wrap gap-2 border-t border-[#e8edf0] pt-5">
                {[
                  "Simple Planning",
                  "Personal Support",
                  "Travel Convenience",
                ].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[#e8dfce] bg-white px-3 py-1.5 text-[11px] font-medium text-[#6e5b3b]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </article>

            {/* VISION */}
            <article className="group relative overflow-hidden rounded-[16px] border border-[#e4e9ed] bg-[#fbfcfd] p-6 transition-colors hover:border-[#dfc48e] sm:p-8">
              <span className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-[#d6a13b] via-[#efd5a1] to-transparent" />

              <div className="flex items-start gap-4">
                <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[13px] bg-[#fff3df] text-[#b98534]">
                  <Eye size={23} strokeWidth={1.7} />
                </div>

                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#b98534]">
                    OUR FUTURE
                  </span>

                  <h3 className="font-display mt-1 text-[21px] font-bold leading-tight text-[#102941] sm:text-[23px]">
                    {details?.vision_heading || "Our Vision"}
                  </h3>
                </div>
              </div>

              <MissionVisionDescription
                value={details?.vision_description}
                loading={loading}
              />

              <div className="mt-6 flex flex-wrap gap-2 border-t border-[#e8edf0] pt-5">
                {[
                  "Better Experiences",
                  "Travel Innovation",
                  "Customer Confidence",
                ].map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-[#e8dfce] bg-white px-3 py-1.5 text-[11px] font-medium text-[#6e5b3b]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 4: SERVICES - THREE COLUMN CLEAN EDITORIAL LIST */}

      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="mb-7 text-center md:mb-9">
          <h2 className="text-[25px] font-bold tracking-tight text-[#102941] md:text-[32px]">
            Our Travel <span className="text-[#bb8935]">Services</span>
          </h2>

          <p className="mx-auto mt-2 max-w-xl text-[13px] leading-6 text-[#52657a]">
            Explore comfortable cab journeys, customised tour packages and hotel
            stays.
          </p>
        </div>

        {/* ACTIVE SERVICES */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Existing services cards */}
        </div>

        {/* ACTIVE SERVICES */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services
            .filter((item) => item.href)
            .map((item) => {
              const Icon = item.icon;

              if (!item.href) return null;

              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex min-h-[190px] flex-col rounded-xl border border-[#dfe5eb] bg-white p-5 transition-colors hover:border-[#c9a65e]"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#fff3dc] text-[#b98534]">
                      <Icon size={24} strokeWidth={1.8} />
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e2e7ec] text-[#b98534] transition-colors group-hover:border-[#102941] group-hover:bg-[#102941] group-hover:text-white">
                      <ArrowUpRight size={17} />
                    </div>
                  </div>

                  <h3 className="mt-4 text-[17px] font-bold text-[#102941]">
                    {item.title}
                  </h3>

                  <p className="mt-1.5 text-[13px] leading-6 text-[#52657a]">
                    {item.desc}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-[#edf0f3] pt-3">
                      <span className="text-[12px] font-semibold text-[#a67a29]">
                        Explore Service
                      </span>

                      <ArrowUpRight size={14} className="text-[#a67a29]" />
                    </div>
                  </div>
                </Link>
              );
            })}
        </div>

        {/* COMING SOON SERVICES */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services
            .filter((item) => !item.href)
            .map((item) => {
              const Icon = item.icon;

              return (
                <div
                  key={item.title}
                  className="flex items-center gap-4 rounded-xl border border-[#e0e6ec] bg-white px-4 py-4"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f0f3f6] text-[#8492a1]">
                    <Icon size={22} strokeWidth={1.7} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="text-[14px] font-bold text-[#102941]">
                      {item.title}
                    </h3>

                    <p className="mt-1 text-[11px] font-medium text-[#a67a29]">
                      Coming Soon
                    </p>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      <WhyChooseVaruShreya />
    </main>
  );
}
