"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Headphones,
  LockKeyhole,
  Phone,
  Plane,
  ShieldCheck,
  Luggage,
} from "lucide-react";

export default function Login() {
  const [mobile, setMobile] = useState("");
  const [notice, setNotice] = useState("");

  const validMobile = /^[6-9]\d{9}$/.test(mobile);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!validMobile) {
      setNotice("Please enter a valid 10-digit mobile number.");
      return;
    }

    setNotice(
      "Mobile number verified locally. OTP service will be connected in the backend phase.",
    );
  }

  return (
    <main className="relative min-h-[calc(100dvh-90px)] overflow-hidden bg-[#fcf9f4] px-4 py-9 sm:px-6 md:py-12 lg:py-16">
      {/* Subtle background decoration */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#f4eee5] to-transparent" />

      <div className="relative mx-auto max-w-[1120px]">
        {/* MAIN LOGIN CARD */}
        <div className="grid overflow-hidden rounded-[22px] border border-[#ebe7e1] bg-white shadow-[0_16px_45px_rgba(25,42,60,0.07)] lg:min-h-[520px] lg:grid-cols-[1.05fr_0.95fr]">
          {/* LEFT IMAGE */}
          <div className="relative hidden min-h-[520px] overflow-hidden bg-[#102941] lg:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1400&q=90"
              alt="Taj Mahal, Agra"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />

            {/* Soft contrast overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#08243d]/45 via-transparent to-[#071d31]/80" />

            {/* Top content */}
            <div className="absolute inset-x-0 top-0 p-8 xl:p-10">
              <div className="flex items-center gap-3">
                <span className="h-[3px] w-7 rounded-full bg-[#e8ae35]" />

                <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white">
                  VARU SHREYA
                  <span className="block text-[9px] tracking-[0.2em] text-white/80">
                    TOUR & TRAVELS
                  </span>
                </span>
              </div>

              <h2 className="mt-7 max-w-[360px] font-serif text-[33px] font-semibold leading-[1.16] tracking-[-0.025em] text-white xl:text-[37px]">
                Beautiful journeys
                <br />
                begin here.
              </h2>

              <span className="mt-5 block h-[3px] w-12 rounded-full bg-[#eab64c]" />
            </div>

            {/* Bottom travel features */}
            <div className="absolute inset-x-0 bottom-0 px-7 pb-7 xl:px-9">
              <div className="grid grid-cols-3 gap-2 border-t border-white/25 pt-4">
                <div className="flex items-center gap-2 text-white">
                  <Plane size={17} className="shrink-0 text-[#f1c268]" />
                  <span className="text-[11px] font-medium">Explore India</span>
                </div>

                <div className="flex items-center gap-2 text-white">
                  <CalendarDays size={17} className="shrink-0 text-[#f1c268]" />
                  <span className="text-[11px] font-medium">
                    Plan Your Trip
                  </span>
                </div>

                <div className="flex items-center gap-2 text-white">
                  <Headphones size={17} className="shrink-0 text-[#f1c268]" />
                  <span className="text-[11px] font-medium">
                    Travel Support
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT LOGIN PANEL */}
          <div className="flex items-center justify-center px-6 py-9 sm:px-10 lg:px-12 xl:px-14">
            <div className="w-full max-w-[390px]">
              {/* Login Icon */}
              <div className="mb-5 flex h-[48px] w-[48px] items-center justify-center rounded-[13px] bg-[#fff3dd] text-[#c08a26]">
                <LockKeyhole size={22} strokeWidth={1.8} />
              </div>

              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#be8426]">
                WELCOME BACK
              </p>

              <h1 className="mt-2 text-[25px] font-bold leading-[1.25] tracking-[-0.035em] text-[#102941] sm:text-[28px]">
                Login to your account
              </h1>

              <p className="mt-3 max-w-[340px] text-[12px] leading-[1.8] text-[#66778a] sm:text-[13px]">
                Enter your mobile number to access your travel bookings and
                upcoming journeys.
              </p>

              {/* LOGIN FORM */}
              <form onSubmit={handleSubmit} className="mt-7">
                <label
                  htmlFor="login-mobile"
                  className="mb-2 block text-[12px] font-semibold text-[#102941]"
                >
                  Mobile Number
                </label>

                <div className="flex h-[49px] overflow-hidden rounded-[11px] border border-[#dbe3ec] bg-white transition focus-within:border-[#c49544] focus-within:ring-2 focus-within:ring-[#c49544]/10">
                  <div className="flex shrink-0 items-center gap-2 border-r border-[#e7ebf0] bg-[#f8fafc] px-3.5">
                    <Phone size={15} className="text-[#b7822a]" />
                    <span className="text-[13px] font-semibold text-[#102941]">
                      +91
                    </span>
                  </div>

                  <input
                    id="login-mobile"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => {
                      setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                      setNotice("");
                    }}
                    placeholder="Enter 10-digit mobile number"
                    className="min-w-0 flex-1 bg-transparent px-4 text-[13px] text-[#102941] outline-none placeholder:text-[#9aa8b9]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={!validMobile}
                  className="mt-4 flex h-[48px] w-full items-center justify-center gap-2 rounded-[11px] bg-[#0c2d4a] text-[13px] font-semibold text-white transition hover:bg-[#174766] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  Continue
                  <ArrowRight size={17} />
                </button>

                {notice && (
                  <div
                    role="status"
                    className="mt-3 rounded-lg border border-[#eadabf] bg-[#fffaf0] px-3 py-2 text-[12px] leading-5 text-[#866329]"
                  >
                    {notice}
                  </div>
                )}
              </form>

              {/* SECURITY TEXT */}
              <div className="mt-4 flex items-center justify-center gap-2">
                <ShieldCheck size={15} className="text-[#bd892c]" />
                <span className="text-[11px] text-[#78889c]">
                  Secure mobile verification
                </span>
              </div>

              {/* DIVIDER */}
              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#e8edf2]" />
                <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#8592a3]">
                  Explore With Us
                </span>
                <div className="h-px flex-1 bg-[#e8edf2]" />
              </div>

              {/* EXPLORE PACKAGE BUTTON */}
              <Link
                href="/packages"
                className="flex h-[47px] w-full items-center justify-center gap-2 rounded-[11px] border border-[#d6a145] bg-white text-[12px] font-semibold text-[#102941] transition-colors hover:bg-[#fff7e8]"
              >
                <Luggage size={17} className="text-[#c08a2b]" />
                Explore Travel Packages
                <ArrowUpRight size={15} />
              </Link>

              {/* SMALL BOTTOM NOTE */}
              <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[#7c899a]">
                <CheckCircle2 size={14} className="text-[#b78934]" />
                Personal travel assistance
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
