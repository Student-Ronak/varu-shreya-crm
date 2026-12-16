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
} from "lucide-react";
import TestimonialsSection from "@/components/TestimonialsSection";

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
    desc: "City rides and intercity journeys",
    icon: CarFront,
    href: "/#search",
  },
  {
    title: "Hotels & Stays",
    desc: "Travel-friendly accommodation options",
    icon: Hotel,
    href: "/#search",
  },
  {
    title: "Tirth Yatra",
    desc: "Spiritual journeys and sacred destinations",
    icon: Landmark,
    href: "/packages",
  },
  {
    title: "Holiday Packages",
    desc: "Tailored getaways across India",
    icon: Compass,
    href: "/packages",
  },
  {
    title: "Flights",
    desc: "Flight planning and travel assistance",
    icon: Plane,
    href: "/#search",
  },
  {
    title: "Trains & Buses",
    desc: "Overland travel enquiry support",
    icon: TrainFront,
    href: "/#search",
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

export default function AboutPage() {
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
            <div className="mb-4 flex items-center gap-3">
              <span className="h-[2px] w-7 bg-[#c39339]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b98534]">
                OUR STORY
              </span>
            </div>

            {/* Heading */}
            <h2 className="font-display max-w-[550px] text-[24px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[27px] lg:text-[30px]">
              Every journey begins
              <br className="hidden sm:block" />
              with a <span className="text-[#bb8935]">conversation.</span>
            </h2>

            {/* Intro */}
            <p className="mt-4 max-w-[540px] text-[13px] leading-[1.85] text-[#63748a]">
              We believe the best journeys start with understanding where you
              want to go — and how you want to experience it.
            </p>

            {/* Description */}
            <p className="mt-3 max-w-[540px] text-[13px] leading-[1.85] text-[#63748a]">
              Our focus is to make it easier to explore transport, accommodation
              and thoughtfully planned travel packages in one place. Whether
              you're planning a spiritual journey or a relaxing holiday, we
              believe travel planning should feel simple, comfortable and
              personal.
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
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className="h-[2px] w-7 bg-[#c39339]" />

              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b98534]">
                WHAT DRIVES US
              </span>

              <span className="h-[2px] w-7 bg-[#c39339]" />
            </div>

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
                    Our Mission
                  </h3>
                </div>
              </div>

              <p className="mt-5 max-w-[490px] text-[13px] leading-[1.9] text-[#65768a]">
                To make travel planning simpler by bringing destinations,
                comfortable stays and transportation options together with clear
                information, personal guidance and dependable assistance
                throughout the journey.
              </p>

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
                    Our Vision
                  </h3>
                </div>
              </div>

              <p className="mt-5 max-w-[490px] text-[13px] leading-[1.9] text-[#65768a]">
                To create a trusted and accessible travel platform where
                travellers can explore destinations, plan different journeys and
                manage their travel experiences conveniently through one
                connected service.
              </p>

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
      <section
        id="services"
        className="bg-[#f7f9fb] py-12 md:py-16"
        aria-labelledby="about-services-heading"
      >
        <div className={container}>
          {/* SECTION HEADING */}
          <div className="mx-auto mb-8 max-w-[650px] text-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <span className="h-[2px] w-7 bg-[#c39339]" />

              <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#b98534]">
                WHAT WE OFFER
              </span>

              <span className="h-[2px] w-7 bg-[#c39339]" />
            </div>

            <h2
              id="about-services-heading"
              className="font-display text-[25px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[28px] lg:text-[31px]"
            >
              Explore Our{" "}
              <span className="text-[#bb8935]">Travel Services</span>
            </h2>

            <p className="mx-auto mt-3 max-w-[550px] text-[14px] leading-6 text-[#52657a]">
              From everyday travel to memorable holidays, discover services
              designed around your journey.
            </p>
          </div>

          {/* SERVICES GRID */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((item) => {
              const Icon = item.icon;

              return (
                <Link
                  href={item.href}
                  key={item.title}
                  className="group relative flex min-h-[205px] flex-col items-center justify-center rounded-[16px] border border-[#e0e6ec] bg-white px-5 py-6 text-center transition-all duration-300 hover:border-[#d3ae68] hover:bg-[#fffdf8]"
                >
                  {/* ICON */}
                  <div className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px] border border-[#f0dfbf] bg-[#fff4df] text-[#b98534] transition-colors group-hover:bg-[#f9e9c7]">
                    <Icon size={25} strokeWidth={1.8} />
                  </div>

                  {/* TITLE */}
                  <h3 className="mt-4 text-[16px] font-bold leading-6 text-[#102941]">
                    {item.title}
                  </h3>

                  {/* DESCRIPTION */}
                  <p className="mt-2 max-w-[265px] text-[13px] leading-[1.7] text-[#52657a]">
                    {item.desc}
                  </p>

                  {/* BOTTOM LINK */}
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#ae7d2d]">
                    Explore Service
                    <ArrowUpRight
                      size={15}
                      className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </Link>
              );
            })}
          </div>

          {/* BOTTOM CTA */}
          {/* <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center">
            <p className="text-[13px] text-[#607187]">
              Looking for a personalised travel experience?
            </p>

            <Link
              href="/#search"
              className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#ae7d2d] transition-colors hover:text-[#102941]"
            >
              Plan Your Journey
              <ArrowUpRight size={15} />
            </Link>
          </div> */}
        </div>
      </section>

      {/* 5: WHY CHOOSE - FEATURE ROWS WITH PHOTO, NOT 4 MORE CARDS */}

      <section
        id="why-choose-us"
        className="bg-white py-12 md:py-16"
        aria-labelledby="why-choose-heading"
      >
        <div
          className={`${container} grid items-center gap-9 lg:grid-cols-[1.05fr_.95fr] lg:gap-12`}
        >
          {/* LEFT CONTENT */}
          <div>
            {/* Eyebrow */}
            <div className="mb-4 flex items-center gap-3">
              <span className="h-[2px] w-7 bg-[#c39339]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b98534]">
                WHY CHOOSE VARU SHREYA
              </span>
            </div>

            {/* Heading */}
            <h2
              id="why-choose-heading"
              className="font-display max-w-[550px] text-[24px] font-bold leading-[1.25] tracking-[-0.025em] text-[#102941] sm:text-[27px] lg:text-[30px]"
            >
              A better way to plan
              <br className="hidden sm:block" />
              <span className="text-[#bb8935]"> your travel.</span>
            </h2>

            <p className="mt-3 max-w-[520px] text-[13px] leading-[1.85] text-[#63748a]">
              Thoughtful planning, flexible travel choices and personal
              assistance to make every journey more convenient.
            </p>

            {/* FEATURES */}
            <div className="mt-6 grid gap-x-6 sm:grid-cols-2">
              {advantages.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 border-t border-[#e6e9ec] py-4"
                  >
                    <div className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-[11px] border border-[#f1e1c2] bg-[#fff5e3] text-[#b98534]">
                      <Icon size={21} strokeWidth={1.8} />
                    </div>

                    <div className="min-w-0 pt-0.5">
                      <h3 className="text-[14px] font-bold leading-5 text-[#102941] sm:text-[15px]">
                        {item.title}
                      </h3>

                      <p className="mt-1.5 text-[13px] leading-[1.7] text-[#63748a]">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* CTA */}
            <Link
              href="/packages"
              className="mt-5 inline-flex h-[42px] items-center gap-2 rounded-lg bg-[#102941] px-5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1c4565]"
            >
              Explore Our Packages
              <ArrowUpRight size={15} />
            </Link>
          </div>

          {/* RIGHT IMAGE */}
          <div className="relative pb-5">
            <div className="relative h-[310px] overflow-hidden rounded-[17px] bg-[#e9eff2] sm:h-[370px] lg:h-[410px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photos.experience}
                alt="Scenic coastal holiday destination in India"
                loading="lazy"
                className="h-full w-full object-cover object-center"
              />

              {/* Subtle overlay */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#061c30]/85 via-[#061c30]/20 to-transparent px-6 pb-8 pt-28">
                <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#eac16b]">
                  DISCOVER INDIA
                </p>

                <p className="font-display mt-2 text-[21px] font-semibold leading-tight text-white sm:text-[24px]">
                  Your next story
                  <br />
                  starts here.
                </p>
              </div>
            </div>

            {/* Floating detail */}
            <div className="absolute bottom-0 left-5 flex items-center gap-3 rounded-xl border border-[#ebe5d8] bg-white px-4 py-3 shadow-[0_8px_22px_rgba(16,44,71,0.07)] sm:-left-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#fff2da] text-[#b98534]">
                <HeartHandshake size={20} strokeWidth={1.8} />
              </span>

              <div>
                <p className="text-[12px] font-bold text-[#102941]">
                  Travel Made Personal
                </p>
                <p className="mt-0.5 text-[11px] text-[#718096]">
                  Guidance for your journey
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
