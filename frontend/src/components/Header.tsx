"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, MessageCircle, Phone } from "lucide-react";
import { Suspense, useState } from "react";
import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";
function normalizeNumber(value: string) {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  // Local 10-digit Indian numbers are converted to international format.
  const normalized =
    /^\d{10}$/.test(digits) && !raw.startsWith("+") ? `91${digits}` : digits;
  return /^[1-9]\d{7,14}$/.test(normalized) ? normalized : "";
}

const links = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Packages", href: "/packages" },
  { label: "Taxi Booking", href: "/cabs" },
  { label: "Hotels", href: "/hotels" },
  { label: "Flights", href: "/flights" },
  { label: "Blogs", href: "/blogs" },
  { label: "Contact", href: "/contact" },
];

function NavigationLinks({
  pathname = "",
  mobile = false,
  onClose,
}: {
  pathname?: string;
  mobile?: boolean;
  onClose?: () => void;
}) {
  return (
    <>
      {links.map((link) => {
        const isActive =
          link.href === "/"
            ? pathname === "/"
            : !link.href.includes("#") &&
              (pathname === link.href || pathname.startsWith(`${link.href}/`));

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            aria-current={pathname === link.href ? "page" : undefined}
            className={
              mobile
                ? `flex items-center justify-between rounded-lg px-3 py-3 text-[14px] font-semibold transition-colors ${
                    isActive
                      ? "bg-[#fff7e8] text-[#bd8b35]"
                      : "text-[#102941] hover:bg-[#fff7e8]"
                  }`
                : `relative inline-flex h-12 items-center whitespace-nowrap px-2.5 text-[13px] font-semibold leading-none transition-colors 2xl:px-3 ${
                    isActive
                      ? "text-[#a7772e]"
                      : "text-[#31465a] hover:text-[#a7772e]"
                  }`
            }
          >
            {link.label}

            {!mobile && isActive && (
              <span className="absolute inset-x-2.5 bottom-1 h-[2px] rounded-full bg-[#c99a43]" />
            )}
          </Link>
        );
      })}
    </>
  );
}

// Only the navigation links depend on the current pathname.
function ActiveNavigation({
  mobile = false,
  onClose,
}: {
  mobile?: boolean;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <NavigationLinks
      pathname={pathname || ""}
      mobile={mobile}
      onClose={onClose}
    />
  );
}

export default function Header() {
  const [open, setOpen] = useState(false);

  const { details } = useWebsiteDetails();

  const WHATSAPP_NUMBER = normalizeNumber(details?.phone1 || "");

  const CALL_NUMBER = normalizeNumber(details?.phone2 || "") || WHATSAPP_NUMBER;

  const WHATSAPP_HREF = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        "Hello Varu Shreya Tours & Travels, I would like to enquire about your travel services.",
      )}`
    : undefined;

  const CALL_HREF = CALL_NUMBER ? `tel:+${CALL_NUMBER}` : undefined;

  return (
    <header className="sticky top-0 z-50 isolate border-b border-[#e3e9ee] bg-white">
      <div className="container-xl flex h-[72px] items-center justify-between gap-3 xl:grid xl:h-[80px] xl:grid-cols-[150px_minmax(0,1fr)_auto] xl:gap-4">
        {/* Original brand logo */}
        <Link
          href="/"
          onClick={() => setOpen(false)}
          aria-label="Varu Shreya Tours & Travels home"
          className="relative block h-[60px] w-[112px] shrink-0 xl:h-[70px] xl:w-[145px]"
        >
          <Image
            src="/images/varu-shreya-logo.webp"
            alt="Varu Shreya Tours & Travels"
            fill
            sizes="(max-width: 1279px) 112px, 145px"
            priority
            className="object-contain object-left"
          />
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden min-w-0 items-center justify-center gap-1 xl:flex 2xl:gap-3"
        >
          <Suspense fallback={<NavigationLinks />}>
            <ActiveNavigation />
          </Suspense>
        </nav>

        {/* Contact actions — available on desktop and mobile */}
        <div className="ml-auto flex shrink-0 items-center gap-2 xl:ml-0">
          {/* WhatsApp Enquiry */}
          <a
            href={WHATSAPP_HREF}
            target={WHATSAPP_HREF ? "_blank" : undefined}
            rel={WHATSAPP_HREF ? "noopener noreferrer" : undefined}
            aria-label="Enquire on WhatsApp"
            aria-disabled={!WHATSAPP_HREF}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#16844c] text-white transition-colors xl:w-auto xl:px-4 ${
              WHATSAPP_HREF
                ? "hover:bg-[#116b3c]"
                : "cursor-not-allowed opacity-50"
            }`}
          >
            <MessageCircle size={19} strokeWidth={1.8} />

            <span className="hidden whitespace-nowrap text-[13px] font-semibold xl:inline">
              Enquire Now
            </span>
          </a>

          {/* Call Now */}
          <a
            href={CALL_HREF}
            aria-label="Call Now"
            aria-disabled={!CALL_HREF}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#102941] text-white transition-colors xl:w-auto xl:px-4 ${
              CALL_HREF ? "hover:bg-[#21445f]" : "cursor-not-allowed opacity-50"
            }`}
          >
            <Phone size={18} strokeWidth={1.8} />

            <span className="hidden whitespace-nowrap text-[13px] font-semibold xl:inline">
              Call Now
            </span>
          </a>

          {/* Mobile Menu */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((value) => !value)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#f4f6f8] text-[#102941] transition-colors hover:bg-[#e9edf1] xl:hidden"
          >
            {open ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation */}
      {open && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-[#e9edf2] bg-white px-5 py-4 xl:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            <Suspense
              fallback={
                <NavigationLinks mobile onClose={() => setOpen(false)} />
              }
            >
              <ActiveNavigation mobile onClose={() => setOpen(false)} />
            </Suspense>
          </div>
        </nav>
      )}
    </header>
  );
}
