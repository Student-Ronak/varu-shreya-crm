"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  MessageCircle,
  Check,
  ChevronRight,
} from "lucide-react";
import { packages } from "@/lib/data";

// Use your current site's destination photography for the static UI.
// Replace these with locally optimised /public images before launch.
const images: Record<string, string> = {
  "char-dham-yatra-10-nights": "https://varushreya.com/images/yatra/char-dham.jpg",
  "mathura-vrindavan-darshan": "https://varushreya.com/images/yatra/mathura-vrindavan.jpg",
  "kashi-prayag-gaya-yatra": "https://varushreya.com/images/yatra/kashi.jpg",
};
const fallbackImage = "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=80";
const departures: Record<string, string> = {
  "char-dham-yatra-10-nights": "11 May 2027",
  "mathura-vrindavan-darshan": "Flexible dates",
  "kashi-prayag-gaya-yatra": "12 Oct 2027",
};
const highlights: Record<string, string[]> = {
  "char-dham-yatra-10-nights": ["Stay included", "Meals", "Transfers"],
  "mathura-vrindavan-darshan": ["Stay included", "Breakfast", "Private cab"],
  "kashi-prayag-gaya-yatra": ["Stay included", "Meals", "Transfers"],
};

function PackagePhoto({ slug, name }: { slug: string; name: string }) {
  const [broken, setBroken] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={broken ? fallbackImage : (images[slug] ?? fallbackImage)}
      alt={`${name} destination`}
      loading="lazy"
      onError={() => setBroken(true)}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
    />
  );
}

function whatsappUrl(name: string) {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  const text = encodeURIComponent(
    `Hello Varu Shreya, I am interested in ${name}. Please share the itinerary, departure dates, availability and final price.`
  );
  return number ? `https://wa.me/${number}?text=${text}` : `https://api.whatsapp.com/send?text=${text}`;
}

export default function PopularPackages() {
  return (
    <section id="packages" aria-labelledby="popular-packages-heading" className="bg-[#f7f9fb] py-12 md:py-[60px]">
      <div className="container-xl">
        <div className="relative mb-7 flex flex-col items-center text-center">
          <span className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#b67c29]">Explore spiritual India</span>
          <h2 id="popular-packages-heading" className="text-[24px] font-bold leading-tight tracking-tight text-[#102941] md:text-[29px]">Popular Yatra Packages</h2>
          <p className="mt-2 max-w-lg text-[13px] leading-6 text-slate-500">Meaningful journeys, thoughtfully planned for every traveller.</p>
          <Link href="/tirth-yatra/search" className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-[#a7732d] hover:underline md:absolute md:bottom-1 md:right-0 md:mt-0">
            View all packages <ChevronRight size={15} />
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {packages.slice(0, 3).map((pkg) => (
            <article key={pkg.slug} className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[15px] border border-[#dde5ec] bg-white transition-colors hover:border-[#c5a573]">
              <Link href={`/tirth-yatra/${pkg.slug}`} className="relative block h-[205px] overflow-hidden bg-[#eef2f5] sm:h-[220px]">
                <PackagePhoto slug={pkg.slug} name={pkg.name} />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#061a2d]/65 to-transparent" />
                <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-[#19344e]">TIRTH YATRA</span>
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-[12px] font-semibold text-white">
                  <Clock3 size={14} /> {pkg.days} Days · {pkg.nights} Nights
                </span>
              </Link>

              <div className="flex flex-1 flex-col p-[18px]">
                <Link href={`/tirth-yatra/${pkg.slug}`} className="w-fit text-[17px] font-bold leading-6 text-[#102941] hover:text-[#ad7b31]">{pkg.name}</Link>
                <p className="mt-1.5 line-clamp-2 min-h-10 text-[12px] leading-5 text-[#66778a]">{pkg.description}</p>

                <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#edf0f3] py-3.5">
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500"><MapPin size={13} className="text-[#b3813e]" /> Boarding</span>
                    <p className="mt-1 truncate text-[12px] font-semibold text-[#19344e]">{pkg.boarding}</p>
                  </div>
                  <div className="min-w-0">
                    <span className="flex items-center gap-1.5 text-[10px] font-medium text-slate-500"><CalendarDays size={13} className="text-[#b3813e]" /> Next departure</span>
                    <p className="mt-1 truncate text-[12px] font-semibold text-[#19344e]">{departures[pkg.slug] ?? "On request"}</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5">
                  {(highlights[pkg.slug] ?? ["Custom planning"]).map((item) => (
                    <span key={item} className="inline-flex items-center gap-1 text-[10px] text-[#627487]"><Check size={12} className="text-[#2b8a67]" />{item}</span>
                  ))}
                </div>

                <div className="mt-auto pt-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <span className="block text-[10px] text-slate-500">Starting from / person</span>
                      <span className="mt-0.5 block text-[22px] font-bold tracking-tight text-[#102941]">{pkg.price}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">*Final fare on enquiry</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <Link
                      href={`/tirth-yatra/${pkg.slug}`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#cbd7e2] bg-white px-2 text-[12px] font-semibold text-[#16334c] transition-colors hover:border-[#173b59] hover:bg-[#f5f8fa]"
                    >
                      View Details <ArrowUpRight size={14} />
                    </Link>
                    <a
                      href={whatsappUrl(pkg.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Enquire about ${pkg.name} on WhatsApp`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#12334f] px-2 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e506d]"
                    >
                      <MessageCircle size={14} /> Enquire Now
                    </a>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
