import Link from "next/link";
import SearchWidget from "@/components/SearchWidget";
import HeroSwiper from "@/components/HeroSwiper";
import PopularRoutes from "@/components/PopularRoutes";
import PopularPackages from "@/components/PopularPackages";
import HolidayCollection from "@/components/HolidayCollection";
import BlogSection from "@/components/BlogSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import InstagramReelReviews from "@/components/InstagramReelReviews";
import WhyChooseVaruShreya from "@/components/WhyChooseVaruShreya";
import TrustedPartners from "@/components/TrustedPartners";
import { imagery } from "@/lib/data";
import { ArrowUpRight } from "lucide-react";

function SectionHeading({
  eyebrow,
  title,
  desc,
  href,
}: {
  eyebrow: string;
  title: string;
  desc?: string;
  href?: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="section-title mt-2">{title}</h2>
        {desc && (
          <p className="mt-2 max-w-xl text-sm leading-7 text-slate-500">
            {desc}
          </p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="flex items-center gap-2 text-sm font-bold text-[#a6762d]"
        >
          Explore all <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
export default function Home() {
  return (
    <main>
      <HeroSwiper />
      <div className="container-xl relative z-20 -mt-[114px] pb-6 md:-mt-[103px]">
        <SearchWidget />
      </div>
      <PopularRoutes />
      <PopularPackages />
      <TestimonialsSection />
      <HolidayCollection />
      <BlogSection />
      <InstagramReelReviews />
      <WhyChooseVaruShreya />
      <TrustedPartners />
    </main>
  );
}
