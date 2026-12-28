"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, Home, FileText } from "lucide-react";
import DOMPurify from "dompurify";

import { useWebsiteDetails } from "@/context/WebsiteDetailsContext";

export default function TermsAndConditionsPage() {
  const { details, loading, error } = useWebsiteDetails();

  const [termsHtml, setTermsHtml] = useState("");

  useEffect(() => {
    setTermsHtml(
      DOMPurify.sanitize(details?.terms || "")
    );
  }, [details?.terms]);

  return (
    <main className="min-h-screen bg-[#f7f9fb]">
      {/* BREADCRUMB */}
      <section
        className="relative flex min-h-[180px] items-center justify-center overflow-hidden bg-[#102941] text-white md:min-h-[230px]"
        aria-labelledby="terms-page-title"
      >
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1800&q=85"
            alt=""
            className="h-full w-full object-cover object-center"
          />

          <div className="absolute inset-0 bg-[#071b31]/70" />
        </div>

        <div className="relative z-10 px-5 py-8 text-center">
          <FileText
            size={30}
            strokeWidth={1.5}
            className="mx-auto mb-3 text-[#e9bb60]"
          />

          <h1
            id="terms-page-title"
            className="font-display text-[28px] font-bold text-white sm:text-[36px]"
          >
            Terms & Conditions
          </h1>

          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-[12px]"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-white/80 hover:text-[#f5c76a]"
            >
              <Home size={13} />
              Home
            </Link>

            <ChevronRight
              size={13}
              className="text-white/60"
            />

            <span
              aria-current="page"
              className="font-semibold text-white"
            >
              Terms & Conditions
            </span>
          </nav>
        </div>
      </section>

      {/* TERMS CONTENT */}
      <section className="py-8 md:py-12">
        <div className="container-xl">
          <article className="rounded-xl border border-[#e1e7ed] bg-white px-5 py-7 sm:px-9 sm:py-10 lg:px-12">

            {loading ? (
              <p
                role="status"
                className="py-10 text-center text-[14px] text-slate-500"
              >
                Loading terms and conditions...
              </p>
            ) : error ? (
              <p className="py-10 text-center text-[14px] text-slate-500">
                Unable to load terms and conditions.
                Please try again later.
              </p>
            ) : termsHtml.trim() ? (
              <div
                className="
                  break-words whitespace-pre-line
                  text-[14px] leading-[1.85] text-[#53677d]

                  [&_h1]:mb-5
                  [&_h1]:text-[26px]
                  [&_h1]:font-bold
                  [&_h1]:text-[#102941]

                  [&_h2]:mb-3
                  [&_h2]:mt-7
                  [&_h2]:text-[21px]
                  [&_h2]:font-bold
                  [&_h2]:text-[#102941]

                  [&_h3]:mb-2
                  [&_h3]:mt-5
                  [&_h3]:text-[17px]
                  [&_h3]:font-semibold
                  [&_h3]:text-[#102941]

                  [&_p]:mb-4

                  [&_ul]:mb-5
                  [&_ul]:list-disc
                  [&_ul]:space-y-2
                  [&_ul]:pl-6

                  [&_ol]:mb-5
                  [&_ol]:list-decimal
                  [&_ol]:space-y-2
                  [&_ol]:pl-6

                  [&_strong]:font-semibold
                  [&_strong]:text-[#102941]

                  [&_a]:text-[#b98534]
                  [&_a]:underline

                  [&_blockquote]:my-4
                  [&_blockquote]:border-l-2
                  [&_blockquote]:border-[#b98534]
                  [&_blockquote]:pl-4

                  [&_hr]:my-6
                  [&_hr]:border-[#e1e7ed]
                "
                dangerouslySetInnerHTML={{
                  __html: termsHtml,
                }}
              />
            ) : (
              <p className="py-10 text-center text-[14px] text-slate-500">
                Terms and conditions are currently unavailable.
              </p>
            )}

            {/* BOTTOM LINKS */}
            <div className="mt-8 border-t border-[#e8edf2] pt-6">
              <p className="text-[14px] leading-7 text-[#53677d]">
                Have questions about our booking terms or travel
                services? Please contact our team for assistance.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/contact"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#102941] px-5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1c4565]"
                >
                  Contact Us
                  <ChevronRight size={15} />
                </Link>

                <Link
                  href="/privacy-policy"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#dfe6ed] bg-white px-5 py-2 text-[12px] font-semibold text-[#102941] transition hover:border-[#cfa85c]"
                >
                  Privacy Policy
                  <ChevronRight size={15} />
                </Link>

                <Link
                  href="/cancellation-policy"
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#dfe6ed] bg-white px-5 py-2 text-[12px] font-semibold text-[#102941] transition hover:border-[#cfa85c]"
                >
                  Cancellation Policy
                  <ChevronRight size={15} />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}