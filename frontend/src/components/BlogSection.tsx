"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperInstance } from "swiper";
import { Autoplay } from "swiper/modules";
import { ArrowRight, CalendarDays } from "lucide-react";
import "swiper/css";

type BlogCategory = "Travel Guides" | "Travel Tips" | "Destinations";
type Blog = {
  id: number;
  title: string;
  excerpt: string;
  category: BlogCategory;
  date: string;
  image: string;
  alt: string;
  href?: string;
};

// Demo content only. Replace with real posts or CMS data later.
const blogs: Blog[] = [
  {
    id: 1,
    title: "A Complete Guide to Planning Your Char Dham Yatra",
    excerpt:
      "How to plan your route, travel dates and essentials for a comfortable pilgrimage.",
    category: "Travel Guides",
    date: "10 Nov 2026",
    image:
      "https://images.unsplash.com/photo-1606293926075-69a00dbfde81?auto=format&fit=crop&w=1000&q=85",
    alt: "Mountain pilgrimage destination in India",
  },
  {
    id: 2,
    title: "Best Places to Explore in Jaipur",
    excerpt:
      "Discover royal architecture, colorful markets and unforgettable local experiences.",
    category: "Destinations",
    date: "08 Nov 2026",
    image:
      "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=1000&q=85",
    alt: "Historic Jaipur architecture",
  },
  {
    id: 3,
    title: "Things to Know Before Visiting Agra",
    excerpt:
      "Simple tips for sightseeing, local transport and getting the most out of your visit.",
    category: "Travel Tips",
    date: "05 Nov 2026",
    image:
      "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1000&q=85",
    alt: "The Taj Mahal in Agra",
  },
  {
    id: 4,
    title: "A Relaxing Kerala Holiday: What to Include",
    excerpt:
      "From backwaters to green landscapes, build an easy and memorable itinerary.",
    category: "Destinations",
    date: "02 Nov 2026",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=85",
    alt: "Kerala backwaters and tropical scenery",
  },
  {
    id: 5,
    title: "How to Choose the Right Cab for Your Trip",
    excerpt:
      "A practical guide to choosing a comfortable vehicle for your travel group.",
    category: "Travel Tips",
    date: "30 Oct 2026",
    image:
      "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=85",
    alt: "Travel planning essentials",
  },
  {
    id: 6,
    title: "A First-Timer’s Guide to Goa",
    excerpt: "Enjoy the beaches, local sights and a laid-back coastal getaway.",
    category: "Travel Guides",
    date: "28 Oct 2026",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1000&q=85",
    alt: "Beach destination in Goa",
  },
];

const tabs = ["All", "Travel Guides", "Travel Tips", "Destinations"] as const;
type Tab = (typeof tabs)[number];
const fallbackImage =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1000&q=80";

function BlogCard({ blog }: { blog: Blog }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-[#e0e7ee] bg-white transition-colors hover:border-[#b9cddd]">
      <div className="relative h-[175px] overflow-hidden bg-[#eaf0f4] sm:h-[185px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={blog.image}
          alt={blog.alt}
          loading="lazy"
          onError={(event) => {
            const img = event.currentTarget;
            if (img.src !== fallbackImage) img.src = fallbackImage;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
        />
        <span className="absolute left-3 top-3 rounded-md border border-white/75 bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-[#17344f]">
          {blog.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <p className="flex items-center gap-1.5 text-[11px] text-[#7b8da4]">
          <CalendarDays size={13} /> {blog.date}
        </p>
        <h3 className="mt-2 line-clamp-2 min-h-[42px] text-[15px] font-bold leading-[21px] text-[#102941]">
          {blog.title}
        </h3>
        <p className="mt-2 line-clamp-2 min-h-[38px] text-[12px] leading-[19px] text-[#61748a]">
          {blog.excerpt}
        </p>
        <div className="mt-auto pt-4">
          {blog.href ? (
            <Link
              href={blog.href}
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#ab741e] hover:underline"
            >
              Read Article <ArrowRight size={14} />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8a9bae]">
              Article coming soon <ArrowRight size={14} />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export default function BlogSection() {
  const [activeTab, setActiveTab] = useState<Tab>("All");
  const [mounted, setMounted] = useState(false);
  const swiperRef = useRef<SwiperInstance | null>(null);

  // Do not instantiate Swiper during Next.js server prerender.
  useEffect(() => {
    setMounted(true);
  }, []);

  const filteredBlogs = useMemo(
    () =>
      activeTab === "All"
        ? blogs
        : blogs.filter((blog) => blog.category === activeTab),
    [activeTab],
  );

  return (
    <section
      id="blogs"
      aria-labelledby="blog-heading"
      className="w-full bg-white py-6 md:py-6"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2
            id="blog-heading"
            className="mt-3 text-[23px] font-bold tracking-tight text-[#102941] md:text-[29px]"
          >
            Travel Blogs &amp; Guides
          </h2>
          <p className="mx-auto mt-2 max-w-[540px] text-[13px] leading-6 text-slate-500">
            Helpful guides, destination stories and practical travel advice.
          </p>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab}
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg border px-4 py-2 text-[12px] font-semibold transition-colors ${
                activeTab === tab
                  ? "border-[#e9b21d] bg-[#f6c52f] text-[#102941]"
                  : "border-[#dfe6ed] bg-white text-[#38516a] hover:border-[#ddb96e]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Server-safe initial cards; replaced by Swiper only after hydration. */}
        {!mounted ? (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBlogs.slice(0, 4).map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </div>
        ) : (
          <Swiper
            key={activeTab}
            modules={[Autoplay]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            slidesPerView={1}
            spaceBetween={16}
            breakpoints={{
              640: { slidesPerView: 2, spaceBetween: 16 },
              1024: { slidesPerView: 3, spaceBetween: 18 },
              1280: { slidesPerView: 4, spaceBetween: 18 },
            }}
            loop={filteredBlogs.length > 4}
            autoplay={
              filteredBlogs.length > 1
                ? {
                    delay: 3200,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            speed={650}
            grabCursor
            className="mt-3 !pb-1"
          >
            {filteredBlogs.map((blog) => (
              <SwiperSlide key={blog.id} className="!h-auto">
                <BlogCard blog={blog} />
              </SwiperSlide>
            ))}
          </Swiper>
        )}
      </div>
    </section>
  );
}
