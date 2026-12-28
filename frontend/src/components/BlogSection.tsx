"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";

import { ArrowRight, CalendarDays, ImageIcon } from "lucide-react";

import "swiper/css";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

type BlogCategory = {
  id: number;
  name: string;
  slug: string;
};

type Blog = {
  id: number;
  category_id: number | null;
  heading: string;
  url: string;
  short_des: string | null;
  image: string | null;
  created_at: string;
  category_name: string | null;
  category_slug: string | null;
};

type BlogResponse = {
  success: boolean;
  categories: BlogCategory[];
  blogs: Blog[];
  message?: string;
};

// =======================================
// HELPERS
// =======================================

function imageUrl(image: string | null) {
  if (!image) return "";

  return `${API_URL}/uploads/blogs/${encodeURIComponent(image)}`;
}

function formatDate(date: string) {
  if (!date) return "";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

// =======================================
// BLOG CARD
// =======================================

function BlogCard({ blog }: { blog: Blog }) {
  const [imageError, setImageError] = useState(false);

  const href = `/blogs/${encodeURIComponent(blog.url)}`;

  return (
    <article className="group flex w-full min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#e0e7ee] bg-white transition-colors duration-300 hover:border-[#c9a15c]">
      {/* Blog Image */}
      <Link
        href={href}
        className="relative block h-[190px] w-full shrink-0 overflow-hidden bg-[#eef3f7] sm:h-[205px]"
      >
        {blog.image && !imageError ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl(blog.image)}
            alt={blog.heading}
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100">
            <ImageIcon size={36} strokeWidth={1.2} className="text-slate-400" />
          </div>
        )}

        {/* Image Overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 to-transparent" />

        {/* Category */}
        {blog.category_name && (
          <span className="absolute left-3 top-3 rounded-md bg-white px-3 py-1.5 text-[10px] font-semibold text-[#102941]">
            {blog.category_name}
          </span>
        )}
      </Link>

      {/* Blog Content */}
      <div className="flex flex-1 flex-col px-4 pb-3 pt-3.5">
        {/* Date */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          <CalendarDays size={13} className="text-[#b98534]" />

          <span>{formatDate(blog.created_at)}</span>
        </div>

        {/* Blog Heading */}
        <Link href={href} className="mt-2 block">
          <h3 className="line-clamp-2  text-[14px] font-bold leading-[22px] text-[#102941] transition-colors group-hover:text-[#b98534]">
            {blog.heading}
          </h3>
        </Link>

        {/* Description */}
        <p className="mt-1.5 line-clamp-2 min-h-[42px] text-[13px] leading-[21px] text-slate-500">
          {blog.short_des || ""}
        </p>

        {/* Fixed Bottom Footer */}
        <div className="mt-auto pt-4">
          <Link
            href={href}
            className="flex items-center justify-between gap-3 border-t border-[#e8edf2] pt-3 text-[12px] font-semibold text-[#102941] transition-colors hover:text-[#b98534]"
          >
            <span>Read Article</span>

            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#e8dfce] bg-[#fffaf1] text-[#b98534] transition-colors group-hover:border-[#f3bf42] group-hover:bg-[#f3bf42] group-hover:text-[#102941]">
              <ArrowRight size={15} />
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
// =======================================
// BLOG SKELETON
// =======================================

function BlogSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-200">
      <div className="h-[200px] bg-slate-100" />

      <div className="space-y-3 p-4">
        <div className="h-3 w-24 rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-3/4 rounded bg-slate-200" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
        <div className="h-4 w-24 rounded bg-slate-200" />
      </div>
    </div>
  );
}

// =======================================
// MAIN BLOG SECTION
// =======================================

export default function BlogSection() {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [activeTab, setActiveTab] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch public blogs and categories
  useEffect(() => {
    const controller = new AbortController();

    async function fetchBlogs() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/public/blogs`, {
          cache: "no-store",
          signal: controller.signal,
        });

        const data: BlogResponse = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to fetch blogs");
        }

        if (!controller.signal.aborted) {
          setBlogs(data.blogs || []);
          setCategories(data.categories || []);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to load travel blogs.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBlogs();

    return () => controller.abort();
  }, []);

  // Dynamic Category Tabs
  const tabs = useMemo(
    () => [
      { id: "all", name: "All" },
      ...categories.map((category) => ({
        id: String(category.id),
        name: category.name,
      })),
    ],
    [categories],
  );

  // Category-wise Filtering
  const filteredBlogs = useMemo(() => {
    if (activeTab === "all") {
      return blogs;
    }

    return blogs.filter((blog) => String(blog.category_id) === activeTab);
  }, [blogs, activeTab]);

  return (
    <section
      id="blogs"
      aria-labelledby="blog-heading"
      className="w-full bg-white py-4 md:py-4"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center">
          <h2
            id="blog-heading"
            className="text-[24px] font-bold tracking-tight text-[#102941] md:text-[29px]"
          >
            Travel Blogs &amp; Guides
          </h2>

          <p className="mx-auto mt-2 max-w-[540px] text-[13px] leading-6 text-slate-500">
            Helpful guides, destination stories and practical travel advice.
          </p>
        </div>

        {/* Category Tabs */}
        {!loading && !error && (
          <div className="mb-5 mt-5 flex justify-start gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 whitespace-nowrap rounded-md border px-4 py-2.5 text-[12px] font-semibold transition-colors ${
                  activeTab === tab.id
                    ? "border-[#e9b21d] bg-[#f6c52f] text-[#102941]"
                    : "border-[#dfe6ed] bg-white text-[#38516a] hover:border-[#ddb96e] hover:bg-[#fffaf0]"
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <BlogSkeleton key={index} />
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="py-10 text-center text-sm text-slate-500">
            {error}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && filteredBlogs.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-200 py-12 text-center">
            <p className="text-sm font-medium text-slate-500">
              No blogs available in this category.
            </p>
          </div>
        )}

        {/* Dynamic Blog Swiper */}
        {!loading && !error && filteredBlogs.length > 0 && (
          <Swiper
            key={activeTab}
            modules={[Autoplay]}
            slidesPerView={1.12}
            spaceBetween={14}
            speed={650}
            grabCursor={filteredBlogs.length > 1}
            watchOverflow
            loop={filteredBlogs.length > 4}
            rewind={filteredBlogs.length <= 4}
            autoplay={
              filteredBlogs.length > 1
                ? {
                    delay: 3200,
                    disableOnInteraction: false,
                    pauseOnMouseEnter: true,
                  }
                : false
            }
            breakpoints={{
              480: {
                slidesPerView: 1.5,
                spaceBetween: 14,
              },
              640: {
                slidesPerView: 2,
                spaceBetween: 16,
              },
              1024: {
                slidesPerView: 3,
                spaceBetween: 18,
              },
              1280: {
                slidesPerView: 4,
                spaceBetween: 18,
              },
            }}
            className="mt-3 !pb-1 [&_.swiper-wrapper]:items-stretch"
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
