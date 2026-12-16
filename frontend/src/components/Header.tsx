"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, X, MapPin, ChevronRight } from "lucide-react";
import { useState } from "react";

const links = [
  { label: "Home", href: "/" },
  { label: "Cabs", href: "/#search" },
  { label: "Hotels", href: "/#hotels" },
  { label: "Tirth Yatra", href: "/#yatras" },
  { label: "Packages", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      {/* TOP BAR */}
      <div className="bg-[#102c47] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2 text-[11px]">
          <span className="flex items-center gap-2">
            <MapPin size={13} />
            Tours, Cabs & Travel Across India
          </span>

          <span className="flex items-center gap-2">
            <Phone size={13} />
            Travel help & enquiries
          </span>
        </div>
      </div>

      {/* MAIN HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#e7edf2] bg-white">
        <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5">
          {/* LOGO */}
          <Link href="/" className="flex shrink-0 flex-col">
            <span className="text-[23px] font-black tracking-tight text-[#102c47]">
              VARU <span className="text-[#dfaa13]">SHREYA</span>
            </span>

            <span className="text-[9px] uppercase tracking-[0.24em] text-slate-500">
              Tour & Travels
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav className="hidden items-center gap-5 xl:flex">
            {links.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : !link.href.includes("#") && pathname.startsWith(link.href);

              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`relative py-2 text-[12px] font-semibold transition-colors ${
                    isActive
                      ? "text-[#bd8b35]"
                      : "text-[#31465a] hover:text-[#bd8b35]"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#d9a844]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* DESKTOP ACTIONS */}
          <div className="hidden shrink-0 items-center gap-2 md:flex">
            <Link
              href="/login"
              className="rounded-full border border-[#dfe7ef] px-4 py-2 text-[12px] font-semibold text-[#102941] hover:border-[#cba55e]"
            >
              Login
            </Link>

            <Link
              href="/my-trips"
              className="rounded-full bg-[#102c47] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#1c4867]"
            >
              My Trips
            </Link>
          </div>

          {/* MOBILE MENU BUTTON */}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="ml-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#e4eaf0] text-[#102941] xl:hidden"
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>

        {/* MOBILE / TABLET MENU */}
        {open && (
          <nav className="border-t border-[#e9edf2] bg-white px-5 py-4 xl:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-3 text-[13px] font-semibold text-[#102941] hover:bg-[#fff7e8]"
                >
                  {link.label}
                  <ChevronRight size={15} className="text-[#b88b42]" />
                </Link>
              ))}

              <div className="mt-3 flex gap-3 border-t border-[#edf0f3] pt-4 md:hidden">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg border border-[#dfe7ef] py-3 text-center text-[12px] font-semibold"
                >
                  Login
                </Link>

                <Link
                  href="/my-trips"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-[#102c47] py-3 text-center text-[12px] font-semibold text-white"
                >
                  My Trips
                </Link>
              </div>
            </div>
          </nav>
        )}
      </header>
    </>
  );
}
