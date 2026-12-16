import Link from "next/link";
import { ArrowUpRight, ChevronRight, Mail, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "All Packages", href: "/packages" },
  { label: "Contact Us", href: "/contact" },
  { label: "My Trips", href: "/my-trips" },
];

const serviceLinks = [
  { label: "Cabs & Transfers", href: "/#search" },
  { label: "Hotels & Stays", href: "/#hotels" },
  { label: "Tirth Yatra", href: "/#yatras" },
  { label: "Holiday Packages", href: "/#holidays" },
  { label: "Flights & More", href: "/#search" },
];

function SocialIcon({ type }: { type: "facebook" | "instagram" | "youtube" }) {
  if (type === "facebook") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="h-[16px] w-[16px]"
        aria-hidden="true"
      >
        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06C2 17.09 5.66 21.26 10.44 22v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.5-3.9 3.8-3.9 1.1 0 2.26.2 2.26.2v2.49h-1.28c-1.26 0-1.66.78-1.66 1.58v1.9h2.82l-.45 2.91h-2.37V22C18.34 21.26 22 17.09 22 12.06Z" />
      </svg>
    );
  }
  if (type === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        className="h-[17px] w-[17px]"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.6" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-[18px] w-[18px]"
      aria-hidden="true"
    >
      <path d="M21.8 7.1a2.9 2.9 0 0 0-2-2C18 4.65 12 4.65 12 4.65s-6 0-7.8.45a2.9 2.9 0 0 0-2 2A30 30 0 0 0 1.75 12c0 1.65.13 3.3.45 4.9a2.9 2.9 0 0 0 2 2c1.8.45 7.8.45 7.8.45s6 0 7.8-.45a2.9 2.9 0 0 0 2-2 30 30 0 0 0 .45-4.9c0-1.65-.13-3.3-.45-4.9ZM10.1 15.2V8.8l5.5 3.2-5.5 3.2Z" />
    </svg>
  );
}

function Skyline() {
  // Original lightweight vector illustration: decorative, not a photograph.
  return (
    <svg
      viewBox="0 0 1440 185"
      preserveAspectRatio="xMidYMax slice"
      className="h-full w-full"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="skylineShade" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#072842" />
          <stop offset="1" stopColor="#062138" />
        </linearGradient>
      </defs>
      <path
        d="M0 142q110-47 213-24t194 14q95-47 204-11t191 6q127-39 243 6t198-8q91-17 197-5v65H0Z"
        fill="#133D59"
        opacity=".78"
      />
      <path
        d="M0 153q135-26 267-13t228-5q90-23 184 3t167-1q114-29 230 11t164-3q86-10 200 7v33H0Z"
        fill="#0B314D"
      />
      <g fill="url(#skylineShade)" opacity=".94">
        {/* left low buildings and shrines */}
        <path d="M55 157v-31l8-10 8 10v31h-16Zm43 0v-44h8v-12l7-8 7 8v12h8v44H98Zm54 0v-34l14-14 14 14v34h-28Zm61 0v-38h11v-10h9v10h13v38h-33Z" />
        {/* large left minaret and center Taj-inspired monument */}
        <path d="M285 158V84h7V70h7v14h6v74h-20Zm-7-73h35l-17-16-18 16Z" />
        <path d="M330 158v-46q0-17 17-24 9-27 36-31 26 4 35 31 17 7 17 24v46H330Z" />
        <path d="M358 158v-34a25 25 0 0 1 50 0v34h-50Z" fill="#103C58" />
        <path d="M382 58V42m-6 7h12" stroke="#072842" strokeWidth="4" />
        <path d="M453 158V84h7V70h7v14h6v74h-20Zm-7-73h35l-17-16-18 16Z" />
        <path d="M315 158v-24h17v24h-17Zm120 0v-24h18v24h-18Z" />
        {/* middle distant palace skyline */}
        <path d="M665 158v-24h16v-21h11v21h17v24h-44Zm71 0v-37h17v-20h13v20h17v37h-47Zm97 0v-33h22v-16h14v16h22v33h-58Z" />
        <path d="M940 158v-44h11v-15h13v15h12v44h-36Zm66 0v-28h18v-18h15v18h21v28h-54Zm86 0v-44h19v-12h15v12h19v44h-53Z" />
        <path d="M1210 158v-35h20v-15h16v15h23v35h-59Zm102 0v-45h17V96h13v17h18v45h-48Z" />
      </g>
      <path
        d="M0 168c170-35 277-22 408-6 151 21 272 27 428-2 172-31 329-49 604-38"
        stroke="#E7AC32"
        strokeWidth="2.4"
      />
      <path
        d="M0 177c179-21 294-13 435-1 154 13 287 7 419-15 202-35 366-37 586-26"
        stroke="#B67C27"
        strokeOpacity=".6"
        strokeWidth="1"
      />
    </svg>
  );
}

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string }[];
}) {
  return (
    <div>
      <h3 className="font-display text-[18px] font-semibold text-white sm:text-[19px]">
        {title}
      </h3>
      <div className="mt-2.5 h-[2px] w-9 rounded-full bg-[#E9AE35]" />
      <ul className="mt-5 space-y-3">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              className="group inline-flex items-center gap-2 text-[12px] text-[#DBE7F1] transition hover:text-[#F4C46A]"
            >
              <ChevronRight
                size={13}
                className="text-[#F2B841] transition group-hover:translate-x-0.5"
              />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactLine({
  icon,
  children,
  href,
}: {
  icon: ReactNode;
  children: ReactNode;
  href?: string;
}) {
  const contents = (
    <span className="flex items-start gap-2.5 text-[12px] leading-6 text-[#DCE8F3]">
      {" "}
      <span className="mt-[4px] shrink-0 text-[#F0B841]">{icon}</span>
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
  return href ? (
    <a className="hover:text-white" href={href}>
      {contents}
    </a>
  ) : (
    <div>{contents}</div>
  );
}

export default function Footer() {
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ?? "";
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ?? "";
  const address = process.env.NEXT_PUBLIC_CONTACT_ADDRESS?.trim() ?? "";
  const socials = [
    {
      type: "facebook" as const,
      label: "Facebook",
      href: process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim(),
    },
    {
      type: "instagram" as const,
      label: "Instagram",
      href: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim(),
    },
    {
      type: "youtube" as const,
      label: "YouTube",
      href: process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim(),
    },
  ];

  return (
    <footer className="relative isolate overflow-hidden bg-[#072B47] text-white">
      <div className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_22%_100%,#195373_0%,transparent_53%),linear-gradient(105deg,#05253f_0%,#092e4c_55%,#04213a_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-[55px] -z-10 h-[155px] opacity-[.96] sm:h-[185px]">
        <Skyline />
      </div>

      <div className="mx-auto grid w-full max-w-[1320px] gap-x-10 gap-y-9 px-5 pb-[145px] pt-11 sm:grid-cols-2 sm:px-8 sm:pb-[155px] lg:grid-cols-[1.6fr_.85fr_.98fr_1.1fr] lg:gap-x-12 lg:pb-[166px] lg:pt-12">
        <div>
          <Link href="/" className="inline-block" aria-label="Varu Shreya home">
            <div className="flex items-end gap-1.5 text-[#F2B942]">
              <span className="h-px w-8 bg-[#F2B942]" />
              <svg
                viewBox="0 0 32 30"
                fill="none"
                className="h-[26px] w-[30px]"
                aria-hidden="true"
              >
                <path
                  d="m3 22 11-4 10-13 3 2-7 15-5 2-5-3-7 1Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="m19 13-8-7m8 7 9 3"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="mt-1 text-[27px] font-black leading-none tracking-[-.035em] sm:text-[29px]">
              VARU <span className="text-[#F2B942]">SHREYA</span>
            </div>
            <p className="mt-2 text-[9px] font-semibold uppercase tracking-[.31em] text-[#D5E3EF]">
              Tour & Travels
            </p>
          </Link>
          <p className="mt-5 max-w-[315px] text-[12px] leading-[1.85] text-[#D6E3EE]">
            Discover beautiful destinations, thoughtfully planned holiday
            packages, spiritual journeys and convenient travel services across
            India.
          </p>
          <div
            className="mt-5 flex items-center gap-2.5"
            aria-label="Social media"
          >
            {socials.map((social) =>
              social.href ? (
                <a
                  key={social.type}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.label}
                  className="flex h-[35px] w-[35px] items-center justify-center rounded-[9px] border border-[#DEA934] text-[#F2BA49] transition hover:bg-[#EAB643] hover:text-[#092D49]"
                >
                  <SocialIcon type={social.type} />
                </a>
              ) : (
                <span
                  key={social.type}
                  role="img"
                  aria-label={`${social.label} icon (link not configured)`}
                  className="flex h-[35px] w-[35px] items-center justify-center rounded-[9px] border border-[#DEA934]/70 text-[#F2BA49]/90"
                >
                  <SocialIcon type={social.type} />
                </span>
              ),
            )}
          </div>
        </div>

        <FooterColumn title="Quick Links" items={quickLinks} />
        <FooterColumn title="Our Services" items={serviceLinks} />

        <div>
          <h3 className="font-display text-[18px] font-semibold text-white sm:text-[19px]">
            Get in Touch
          </h3>
          <div className="mt-2.5 h-[2px] w-9 rounded-full bg-[#E9AE35]" />
          <div className="mt-5 space-y-3">
            {phone && (
              <ContactLine
                icon={<Phone size={16} />}
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
              >
                {phone}
              </ContactLine>
            )}
            {email && (
              <ContactLine icon={<Mail size={16} />} href={`mailto:${email}`}>
                {email}
              </ContactLine>
            )}
            {address && (
              <ContactLine icon={<MapPin size={16} />}>{address}</ContactLine>
            )}
            {!phone && !email && !address && (
              <p className="max-w-[240px] text-[12px] leading-6 text-[#D9E5EF]">
                For bookings and travel enquiries, our team is here to help.
              </p>
            )}
          </div>
          <Link
            href="/contact"
            className="mt-5 inline-flex h-[41px] items-center gap-2 rounded-[10px] border border-[#F0B83A] px-4 text-[12px] font-semibold text-[#F5C55B] transition hover:bg-[#F0B83A] hover:text-[#092B45]"
          >
            Send an Enquiry <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>

      <div className="relative border-t border-[#D3A343]/60 bg-[#07253F]/80">
        <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-5 py-5 text-center sm:px-8 md:flex-row md:text-left">
          <p className="text-[11px] text-[#D0DEE9]">
            © 2026 Varu Shreya Tour & Travels. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-[11px] text-[#D0DEE9]">
            <Link href="/privacy-policy" className="hover:text-[#F6C869]">
              Privacy Policy
            </Link>
            <span className="text-[#8DA6B9]">|</span>
            <Link href="/terms-and-conditions" className="hover:text-[#F6C869]">
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
