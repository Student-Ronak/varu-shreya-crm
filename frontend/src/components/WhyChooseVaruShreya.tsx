import {
  ArrowUpRight,
  BadgeCheck,
  Headphones,
  MapPinned,
  Wallet,
  CalendarCheck2,
} from "lucide-react";

const benefits = [
  {
    icon: MapPinned,
    title: "All Your Travel Needs",
    description: "Cabs, hotels, holidays and pilgrimages.",
  },
  {
    icon: Wallet,
    title: "Transparent Travel Planning",
    description: "Clear quotations without surprises.",
  },
  {
    icon: Headphones,
    title: "Personal Travel Assistance",
    description: "Real people to guide your journey.",
  },
  {
    icon: CalendarCheck2,
    title: "Made Around Your Plans",
    description: "Flexible trips designed for your comfort.",
  },
];

export default function WhyChooseVaruShreya() {
  return (
    <section
      id="why-varu-shreya"
      aria-labelledby="why-varu-heading"
      className="relative overflow-hidden bg-[#fdfaf4] py-14 md:py-20"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
          {/* LEFT CONTENT */}
          <div className="relative z-10">
            {/* Section label */}
            <div className="mb-5 flex items-center gap-3">
              <span className="h-[2px] w-8 bg-[#d5a02d]" />
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#b58520]">
                WHY CHOOSE VARU SHREYA
              </span>
            </div>

            {/* Heading */}
            <h2
              id="why-varu-heading"
              className="max-w-[590px] font-serif text-[30px] font-bold leading-[1.2] tracking-[-0.035em] text-[#102c47] sm:text-[37px] lg:text-[43px]"
            >
              Great journeys begin
              <br className="hidden sm:block" /> with{" "}
              <span className="text-[#c18d24]">better planning.</span>
            </h2>

            {/* Description */}
            <p className="mt-5 max-w-[490px] text-[13px] leading-[1.85] text-[#617082] sm:text-[14px]">
              Discover memorable destinations with thoughtfully planned travel
              experiences, clear guidance and personal assistance along the way.
            </p>

            {/* Benefits */}
            <div className="mt-7 max-w-[570px]">
              {benefits.map((item) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.title}
                    className="flex items-center gap-4 border-b border-[#e7e1d6] py-3.5 first:pt-0"
                  >
                    <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[#fff2d9] text-[#b88727]">
                      <Icon size={23} strokeWidth={1.7} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-[14px] font-bold text-[#102c47] sm:text-[15px]">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-[12px] leading-5 text-[#667488] sm:text-[13px]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* CTA */}
            <a
              href="#search"
              className="mt-7 inline-flex h-[46px] items-center justify-center gap-3 rounded-xl bg-[#102c47] px-6 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-[#1c4565] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c18d24]"
            >
              Plan Your Journey
              <ArrowUpRight size={17} className="text-[#edbf58]" />
            </a>
          </div>

          {/* RIGHT IMAGE */}
          <div className="relative pb-7 sm:pb-9 lg:pb-10">
            <div className="relative h-[400px] overflow-hidden rounded-[22px] bg-[#e6e4de] sm:h-[510px] lg:h-[610px]">
              {/* Using a live image URL for the static frontend */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1300&q=90"
                alt="Beautiful Rajasthan heritage architecture"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-center"
              />

              {/* Bottom gradient */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071d31]/85 via-[#071d31]/10 to-transparent" />

              {/* Photo caption */}
              <div className="absolute bottom-16 left-6 right-6 text-white sm:bottom-20 sm:left-9">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#f5c76a]">
                    DISCOVER INDIA
                  </span>
                  <span className="h-px w-10 bg-[#edc36b]" />
                </div>

                <p className="mt-2 font-serif text-[24px] font-semibold leading-tight sm:text-[30px]">
                  Your next story
                  <br />
                  starts here.
                </p>
              </div>
            </div>

            {/* Floating card */}
            <div className="absolute bottom-0 left-1/2 flex w-[90%] max-w-[390px] -translate-x-1/2 items-center gap-4 rounded-2xl border border-[#eee6d9] bg-white px-4 py-4 shadow-[0_10px_28px_rgba(16,44,71,0.08)] sm:px-5 lg:left-auto lg:right-[-8px] lg:w-[85%] lg:translate-x-0">
              <div className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-xl bg-[#fff2d9] text-[#b88727]">
                <BadgeCheck size={26} strokeWidth={1.7} />
              </div>

              <div className="min-w-0 border-l border-[#e7d7b6] pl-4">
                <p className="text-[14px] font-bold text-[#102c47]">
                  Thoughtfully Planned
                </p>
                <p className="mt-1 text-[12px] leading-5 text-[#738094]">
                  Travel experiences made for you
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
