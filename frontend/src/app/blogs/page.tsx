"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ImageIcon,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const BANNER_IMAGE =
  "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1920&q=85";

type Category = {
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
};

type BlogResponse = {
  success: boolean;
  categories: Category[];
  blogs: Blog[];
  message?: string;
};

type SortOrder = "latest" | "oldest" | "title";

function imageUrl(image: string) {
  return `${API_BASE}/uploads/blogs/${encodeURIComponent(image)}`;
}

function dateValue(date: string) {
  const value = Date.parse(date);
  return Number.isFinite(value) ? value : 0;
}

function formatDate(date: string) {
  const parsed = new Date(date);
  if (!date || Number.isNaN(parsed.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

function BlogCard({ blog }: { blog: Blog }) {
  const [failed, setFailed] = useState(false);
  const href = `/blogs/${encodeURIComponent(blog.url)}`;

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#dfe6ed] bg-white transition-colors hover:border-[#c5a573]">
      <Link
        href={href}
        className="relative block aspect-[16/9] w-full shrink-0 overflow-hidden bg-slate-100"
      >
        {blog.image && !failed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageUrl(blog.image)}
            alt={blog.heading}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#edf2f6]">
            <ImageIcon size={36} strokeWidth={1.2} className="text-slate-400" />
          </div>
        )}

        {blog.category_name && (
          <span className="absolute left-3 top-3 rounded-md bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-[#102941]">
            {blog.category_name}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-[18px]">
        <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <CalendarDays size={14} className="text-[#b98534]" />
          {formatDate(blog.created_at)}
        </p>

        <Link href={href} className="mt-2 block">
          <h3 className="line-clamp-2  text-[17px] font-bold leading-6 text-[#102941] transition-colors hover:text-[#ad7b31]">
            {blog.heading}
          </h3>
        </Link>

        <p className="mt-1.5 line-clamp-2 min-h-[42px] text-[13px] leading-[21px] text-slate-500">
          {blog.short_des || ""}
        </p>

        <div className="mt-2 pt-2">
          <Link
            href={href}
            className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[13px] font-semibold text-[#102941] hover:text-[#ad7b31]"
          >
            Read Article
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#e8dfce] bg-[#fffaf1] text-[#b98534] transition-colors group-hover:border-[#f3bf42] group-hover:bg-[#f3bf42] group-hover:text-[#102941]">
              <ArrowRight size={15} />
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}

function BlogSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-[16/9] bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-24 rounded bg-slate-100" />
        <div className="h-5 w-full rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
        <div className="h-8 w-28 rounded bg-slate-100" />
      </div>
    </div>
  );
}

function BlogsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedCategory = searchParams.get("category") || "all";
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOrder>("latest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBlogs() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE}/api/public/blogs`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data: BlogResponse = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load blogs.");
        }

        if (!Array.isArray(data.blogs) || !Array.isArray(data.categories)) {
          throw new Error("Invalid blog response.");
        }

        if (!controller.signal.aborted) {
          setBlogs(data.blogs);
          setCategories(data.categories);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to load travel blogs. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchBlogs();
    return () => controller.abort();
  }, [retry]);

  // Read the active tab directly from the address bar.
  // The data join uses category_id, while the public URL uses the category slug.
  const selectedCategory =
    requestedCategory === "all"
      ? undefined
      : (categories.find((item) => item.slug === requestedCategory) ??
        categories.find((item) => String(item.id) === requestedCategory));

  const category = selectedCategory?.slug || "all";

  function setCategory(slug: string) {
    const next = new URLSearchParams(searchParams.toString());
    if (slug === "all") {
      next.delete("category");
    } else {
      next.set("category", slug);
    }
    const queryString = next.toString();
    router.push(queryString ? `/blogs?${queryString}` : "/blogs", {
      scroll: false,
    });
  }

  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    blogs.forEach((blog) => {
      if (blog.category_id !== null) {
        const key = String(blog.category_id);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    });

    return [
      { value: "all", label: "All Blogs", count: blogs.length },
      ...categories.map((item) => ({
        value: item.slug,
        label: item.name,
        count: counts.get(String(item.id)) || 0,
      })),
    ];
  }, [blogs, categories]);

  const visibleBlogs = useMemo(() => {
    const search = query.trim().toLowerCase();
    const result = blogs.filter((blog) => {
      const matchesCategory =
        category === "all" ||
        String(blog.category_id) === String(selectedCategory?.id);
      const searchable = [blog.heading, blog.short_des, blog.category_name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesCategory && (!search || searchable.includes(search));
    });

    if (sort === "title") {
      return result.sort(
        (a, b) => a.heading.localeCompare(b.heading) || b.id - a.id,
      );
    }

    if (sort === "oldest") {
      return result.sort(
        (a, b) =>
          dateValue(a.created_at) - dateValue(b.created_at) || a.id - b.id,
      );
    }

    return result.sort(
      (a, b) =>
        dateValue(b.created_at) - dateValue(a.created_at) || b.id - a.id,
    );
  }, [blogs, category, selectedCategory, query, sort]);

  function clearFilters() {
    setCategory("all");
    setQuery("");
    setSort("latest");
  }

  const hasFilters =
    requestedCategory !== "all" || query.length > 0 || sort !== "latest";

  return (
    <section className="container-xl py-6 md:py-8">
      {/* Search & sorting */}
      <div className="flex flex-col gap-4 rounded-t-xl border border-slate-200 bg-white p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight md:text-2xl">
            Explore Our Travel Blogs
          </h2>
          <p className="mt-1.5 text-[13px] text-slate-500">
            Find destination guides, stories and travel tips by category.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
          <label className="relative block flex-1 sm:min-w-[270px]">
            <Search
              size={17}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <span className="sr-only">Search blogs</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search blogs or destinations"
              className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-[13px] outline-none focus:border-[#c49a51] [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#102941]"
              >
                <X size={16} />
              </button>
            )}
          </label>

          <label className="relative block sm:min-w-[190px]">
            <SlidersHorizontal
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <span className="sr-only">Sort blogs</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
              className="h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-[13px] outline-none focus:border-[#c49a51]"
            >
              <option value="latest">Latest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title: A to Z</option>
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </label>
        </div>
      </div>

      {/* Dynamic category filters */}
      <div className="flex flex-col gap-3 rounded-b-xl border-x border-b border-slate-200 bg-white px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Blog categories"
          className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1"
        >
          {categoryOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={loading || Boolean(error)}
              aria-pressed={category === option.value}
              onClick={() => setCategory(option.value)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border px-3 py-2 text-[13px] font-semibold transition-colors disabled:opacity-60 ${
                category === option.value
                  ? "border-[#102941] bg-[#102941] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-[#c49a51] hover:text-[#102941]"
              }`}
            >
              {option.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  category === option.value
                    ? "bg-white/15 text-white"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {loading ? "–" : option.count}
              </span>
            </button>
          ))}
        </div>

        {!loading && !error && (
          <div className="flex shrink-0 items-center justify-between gap-3">
            <p aria-live="polite" className="text-xs text-slate-500">
              Showing{" "}
              <strong className="text-[#102941]">{visibleBlogs.length}</strong>{" "}
              blogs
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#ad7b31] hover:underline"
              >
                <X size={13} /> Clear
              </button>
            )}
          </div>
        )}
      </div>

      {loading && (
        <div
          aria-label="Loading blogs"
          aria-busy="true"
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <BlogSkeleton key={index} />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="mt-7 rounded-xl border border-slate-200 bg-white px-5 py-14 text-center"
        >
          <BookOpen
            size={36}
            strokeWidth={1.4}
            className="mx-auto text-[#b98534]"
          />
          <h3 className="mt-4 text-lg font-bold">Unable to load blogs</h3>
          <p className="mt-2 text-sm text-slate-500">{error}</p>
          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="mt-5 rounded-lg bg-[#102941] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1e496a]"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Blog grid, no Swiper on listing page */}
      {!loading && !error && visibleBlogs.length > 0 && (
        <div className="mt-6 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleBlogs.map((blog) => (
            <BlogCard key={blog.id} blog={blog} />
          ))}
        </div>
      )}

      {!loading && !error && visibleBlogs.length === 0 && (
        <div className="mt-7 rounded-xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
          <Search
            size={36}
            strokeWidth={1.4}
            className="mx-auto text-[#b98534]"
          />
          <h3 className="mt-4 text-lg font-bold">No blogs found</h3>
          <p className="mt-2 text-sm text-slate-500">
            Try another category or search term.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-5 rounded-md border border-slate-200 px-5 py-2.5 text-xs font-semibold hover:border-[#b98534]"
          >
            Clear Filters
          </button>
        </div>
      )}
    </section>
  );
}

function BlogsLoading() {
  return (
    <section
      className="container-xl py-6 md:py-8"
      aria-busy="true"
      aria-label="Loading travel blogs"
    >
      <div className="mb-6 h-[150px] animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <BlogSkeleton key={index} />
        ))}
      </div>
    </section>
  );
}

export default function BlogsPage() {
  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#102941]">
      {/* Static breadcrumb — matches the Packages page */}
      <section className="relative flex min-h-[240px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[260px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BANNER_IMAGE}
          alt="Heritage architecture in Rajasthan"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-[#071b31]/65" />

        <div className="relative z-10 mx-auto max-w-[850px] px-5 py-10 text-center">
          <h1 className="font-display text-[30px] font-bold leading-tight text-white sm:text-[38px]">
            Travel Blogs &amp; Guides
          </h1>
          <p className="mx-auto mt-2 max-w-[600px] text-[13px] leading-6 text-white/85">
            Discover incredible destinations, travel stories and helpful advice
            for your next journey.
          </p>
          <nav
            aria-label="Breadcrumb"
            className="mt-4 flex items-center justify-center gap-2 text-xs text-white/80"
          >
            <Link href="/" className="hover:text-[#f4c778]">
              Home
            </Link>
            <ChevronRight size={13} />
            <span aria-current="page" className="font-semibold text-white">
              Blogs
            </span>
          </nav>
        </div>
      </section>
      <Suspense fallback={<BlogsLoading />}>
        <BlogsContent />
      </Suspense>
    </main>
  );
}
