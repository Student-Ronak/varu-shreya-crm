"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Mail, Phone, Clock3, MapPin } from "lucide-react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
import type { ReactNode } from "react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "All Tour Packages", href: "/packages" },
  { label: "Taxi Booking", href: "/cabs" },
  { label: "Hotels", href: "/hotels" },
  { label: "Travel Blogs", href: "/blogs" },
  { label: "Contact Us", href: "/contact" },
];

const businessHours = "10:00 AM – 6:00 PM";

const policies = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms & Conditions", href: "/terms-and-conditions" },
  { label: "Cancellation Policy", href: "/cancellation-policy" },
];

type FooterLink = { label: string; href: string };
type TourPackage = {
  id: number;
  title: string;
  slug: string;
  is_featured: number | string;
};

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

function FooterHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-5 border-l-[3px] border-[#e7b854] pl-3 text-[16px] font-semibold leading-5 text-white">
      {children}
    </h3>
  );
}

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: FooterLink[];
}) {
  return (
    <div className="min-w-0">
      <FooterHeading>{title}</FooterHeading>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="group flex items-start gap-2.5 text-[13px] leading-5 text-slate-300 transition-colors hover:text-[#f0c66b]"
            >
              <span
                aria-hidden="true"
                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#788795] group-hover:bg-[#e4b75a]"
              />
              <span className="min-w-0 break-words">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PopularPackageLinks() {
  const [items, setItems] = useState<FooterLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API_BASE}/api/public/tour-packages`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Unable to fetch packages");
        const data = await response.json();
        if (!data.success || !Array.isArray(data.packages))
          throw new Error("Invalid package response");
        const packages = (data.packages as TourPackage[]).filter(
          (pkg) =>
            typeof pkg.title === "string" &&
            pkg.title.trim() &&
            typeof pkg.slug === "string" &&
            pkg.slug.trim(),
        );
        const seen = new Set<string>();
        const links = packages
          .sort(
            (a, b) =>
              Number(Number(b.is_featured) === 1) -
              Number(Number(a.is_featured) === 1),
          )
          .filter((pkg) => {
            if (seen.has(pkg.slug)) return false;
            seen.add(pkg.slug);
            return true;
          })
          .slice(0, 5)
          .map((pkg) => ({
            label: pkg.title,
            href: `/packages/${encodeURIComponent(pkg.slug)}`,
          }));
        if (!controller.signal.aborted) setItems(links);
      } catch {
        if (!controller.signal.aborted) setItems([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  if (loading) {
    return (
      <div>
        <FooterHeading>Popular Packages</FooterHeading>
        <p role="status" className="text-[12px] text-slate-300">
          Loading packages…
        </p>
      </div>
    );
  }

  return (
    <FooterColumn
      title="Popular Packages"
      items={
        items.length
          ? items
          : [{ label: "Explore all packages", href: "/packages" }]
      }
    />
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
  const content = (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#e8b756]/10 text-[#e1b85e]">
        {icon}
      </span>
      <span className="min-w-0 break-words">{children}</span>
    </>
  );
  const classes =
    "flex items-center gap-3 text-[13px] leading-5 text-slate-300";
  return href ? (
    <a
      href={href}
      className={classes + " transition-colors hover:text-[#f0c66b]"}
    >
      {content}
    </a>
  ) : (
    <div className={classes}>{content}</div>
  );
}

export default function Footer() {
  const { details } = useWebsiteDetails();

  const businessContacts = [
    { label: "Cab booking", phone: details?.phone1 },
    {
      label: "Group and corporate travel, tie-ups, finance and insurance",
      phone: details?.phone2,
    },
    {
      label: "Customised and retail tour packages",
      phone: details?.phone3,
    },
    { label: "Complaints", phone: details?.phone4 },
  ]
    .map((item) => {
      const phone = item.phone?.trim() || "";
      const digits = phone.replace(/\D/g, "");
      const normalized =
        digits.length === 10 && !phone.startsWith("+") ? `91${digits}` : digits;
      return {
        label: item.label,
        phone,
        href: /^[1-9]\d{7,14}$/.test(normalized) ? `tel:+${normalized}` : "",
      };
    })
    .filter((item) => item.phone && item.href);

  const businessEmail = details?.email?.trim() || "";
  const addressLines = Array.from(
    new Set(
      [details?.address, details?.address1, details?.address2]
        .map((value) => value?.trim() || "")
        .filter(Boolean),
    ),
  );

  const socials = [
    {
      type: "facebook" as const,
      label: "Facebook",
      href:
        details?.facebook_url?.trim() ||
        process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() ||
        "",
    },
    {
      type: "instagram" as const,
      label: "Instagram",
      href:
        details?.instagram_url?.trim() ||
        process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() ||
        "",
    },
    {
      type: "youtube" as const,
      label: "YouTube",
      href:
        details?.youtube_url?.trim() ||
        process.env.NEXT_PUBLIC_YOUTUBE_URL?.trim() ||
        "",
    },
  ]
    .map((item) => ({
      ...item,
      href: /^https?:\/\//i.test(item.href) ? item.href : "",
    }))
    .filter((item) => item.type !== "youtube" || item.href);

  return (
    <footer className="relative isolate overflow-hidden bg-[#0b263b] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_0%_0%,#18415a_0%,transparent_58%),linear-gradient(115deg,#102e45_0%,#081d30_100%)]"
      />
      <div
        aria-hidden="true"
        className="h-[2px] bg-gradient-to-r from-[#af8031] via-[#f0cf83] to-[#af8031]"
      />

      <div className="container-xl grid gap-x-8 gap-y-9 py-9 sm:grid-cols-2 lg:grid-cols-[1.1fr_.8fr_1.12fr_1.35fr] lg:gap-x-9 lg:py-11">
        {/* BRAND AND BUSINESS DETAILS */}
        <div className="min-w-0">
          <Link
            href="/"
            aria-label="Varu Shreya home"
            className="inline-flex rounded-lg border border-[#e6d6b7] bg-[#fffdf8] px-4 py-2"
          >
            <Image
              src="/images/varu-shreya-logo.webp"
              alt="Varu Shreya Tours & Travels"
              width={142}
              height={88}
              className="h-[74px] w-auto max-w-[142px] object-contain"
            />
          </Link>
          <div className="mt-5 space-y-3">
            {addressLines.length > 0 && (
              <ContactLine icon={<MapPin size={15} />}>
                <span className="mt-0.5 block whitespace-pre-line font-medium leading-5 text-white">
                  {addressLines.join("\n")}
                </span>
              </ContactLine>
            )}
            {businessEmail && (
              <ContactLine
                icon={<Mail size={15} />}
                href={`mailto:${businessEmail}`}
              >
                <span className="block text-[11px] leading-4 text-slate-400">
                  Email Us
                </span>
                <span className="mt-0.5 block font-medium text-white">
                  {businessEmail}
                </span>
              </ContactLine>
            )}
            <ContactLine icon={<Clock3 size={15} />}>
              <span className="block text-[11px] leading-4 text-slate-400">
                Business Hours
              </span>
              <span className="mt-0.5 block font-medium text-white">
                {businessHours}
              </span>
            </ContactLine>
          </div>

          {socials.length > 0 && (
            <div
              aria-label="Social media"
              className="mt-5 flex flex-wrap gap-2"
            >
              {socials.map((social) =>
                social.href ? (
                  <a
                    key={social.type}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    title={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-white/20 bg-white/[0.035] text-slate-200 transition-colors hover:border-[#d5a74a] hover:text-[#e9ba5d]"
                  >
                    <SocialIcon type={social.type} />
                  </a>
                ) : (
                  <span
                    key={social.type}
                    aria-label={`${social.label} link not configured`}
                    title={`${social.label} link not configured`}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-white/[0.035] text-slate-400 opacity-70"
                  >
                    <SocialIcon type={social.type} />
                  </span>
                ),
              )}
            </div>
          )}
        </div>

        <FooterColumn title="Quick Links" items={quickLinks} />
        <PopularPackageLinks />

        {/* DEPARTMENT-WISE CONTACT NUMBERS */}
        <div className="min-w-0">
          <FooterHeading>Contact & Booking</FooterHeading>
          <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.035] px-3.5">
            {businessContacts.map((contact) => (
              <a
                key={contact.label}
                href={contact.href}
                className="group flex items-start gap-3 border-b border-white/10 py-3 last:border-b-0"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#e8b756]/10 text-[#f0c66b] transition-colors group-hover:bg-[#e8b756]/20">
                  <Phone size={15} strokeWidth={1.8} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[11px] leading-[17px] text-slate-300">
                    {contact.label}
                  </span>
                  <span className="mt-0.5 block text-[14px] font-semibold leading-5 tracking-wide text-white transition-colors group-hover:text-[#f0c66b]">
                    {contact.phone}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* POLICIES */}
      <div className="border-t border-white/10 bg-[#061b2c]/60">
        <div className="container-xl flex flex-col items-center justify-between gap-3 py-4 text-center md:flex-row md:text-left">
          <p className="text-[11px] leading-5 text-slate-300">
            {details?.copyright_text?.trim() ||
              `© ${new Date().getFullYear()} Varu Shreya Tours & Travels. All rights reserved.`}
          </p>
          <nav
            aria-label="Legal policies"
            className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[11px] text-slate-300"
          >
            {policies.map((policy) => (
              <Link
                key={policy.href}
                href={policy.href}
                className="transition-colors hover:text-[#f0c66b]"
              >
                {policy.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
