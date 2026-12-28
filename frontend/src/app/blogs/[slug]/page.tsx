import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import sanitizeHtml from "sanitize-html";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  ChevronRight,
  ImageIcon,
} from "lucide-react";

const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const MEDIA_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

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

type BlogDetail = Blog & {
  description: string | null;
  meta_title: string | null;
  meta_keywords: string | null;
  meta_description: string | null;
};
type Category = { id: number; name: string; slug: string };
type DetailResponse = {
  success: boolean;
  blog: BlogDetail;
  relatedBlogs: Blog[];
  message?: string;
};
type ListResponse = {
  success: boolean;
  categories: Category[];
  blogs: Blog[];
  message?: string;
};

const GRID =
  "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_320px]";

function blogHref(blog: Blog) {
  return `/blogs/${encodeURIComponent(blog.url)}`;
}

function categoryHref(slug: string) {
  return `/blogs?category=${encodeURIComponent(slug)}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

function BlogImage({
  blog,
  priority = false,
}: {
  blog: Blog;
  priority?: boolean;
}) {
  if (!blog.image) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#edf2f6]">
        <ImageIcon
          size={priority ? 42 : 22}
          strokeWidth={1.3}
          className="text-slate-400"
        />
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={`${MEDIA_URL}/uploads/blogs/${encodeURIComponent(blog.image)}`}
      alt={blog.heading}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className="h-full w-full object-cover"
    />
  );
}

const BANNER_IMAGE =
  "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1920&q=85";

function Breadcrumb({ heading }: { heading?: string }) {
  return (
    <section className="relative flex min-h-[200px] items-center justify-center overflow-hidden bg-[#102941] text-white sm:min-h-[240px]">
      {/* Static travel image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={BANNER_IMAGE}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-[#071b31]/65" />

      <div className="relative z-10 mx-auto w-full max-w-[900px] px-4 py-8 text-center sm:px-6">
        <p className="font-display text-[28px] font-bold leading-tight text-white sm:text-[36px]">
          Travel Blogs &amp; Guides
        </p>

        <p className="mt-2 text-[13px] leading-6 text-white/85">
          Discover destinations, travel experiences and helpful travel insights.
        </p>

        <nav
          aria-label="Breadcrumb"
          className="mt-4 flex min-w-0 flex-wrap items-center justify-center gap-2 text-[12px] text-white/85"
        >
          <Link
            href="/"
            className="shrink-0 transition-colors hover:text-[#f4c778]"
          >
            Home
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <Link
            href="/blogs"
            className="shrink-0 transition-colors hover:text-[#f4c778]"
          >
            Blogs
          </Link>
          <ChevronRight size={13} className="shrink-0" />
          <span
            aria-current="page"
            className="max-w-full break-words font-semibold text-white"
          >
            {heading || "Blog Details"}
          </span>
        </nav>
      </div>
    </section>
  );
}

function SidebarHeading({ children }: { children: string }) {
  return (
    <h2 className="flex items-center gap-2 text-[16px] font-bold leading-6 text-[#102941]">
      <span className="h-5 w-[3px] shrink-0 rounded-sm bg-[#e5b52e]" />
      {children}
    </h2>
  );
}

function SidebarArticle({ blog }: { blog: Blog }) {
  return (
    <Link
      href={blogHref(blog)}
      className="group flex items-start gap-3 border-b border-[#edf0f3] py-3 last:border-b-0 last:pb-0"
    >
      <div className="h-[70px] w-[86px] shrink-0 overflow-hidden rounded-md bg-slate-100">
        <BlogImage key={blog.image} blog={blog} />
      </div>
      <div className="min-w-0 flex-1 pt-0.5">
        <h3 className="line-clamp-2 text-[13px] font-semibold leading-[19px] text-[#102941] group-hover:text-[#ad7b31]">
          {blog.heading}
        </h3>
        <p className="mt-1.5 flex items-center gap-1 text-[10px] leading-4 text-slate-500">
          <CalendarDays size={11} className="shrink-0 text-[#b98534]" />
          {formatDate(blog.created_at)}
        </p>
      </div>
    </Link>
  );
}

type PageProps = { params: Promise<{ slug: string }> };

type DetailResult =
  | { status: "ok"; data: DetailResponse }
  | { status: "not-found" }
  | { status: "error"; message: string };

type SidebarResult =
  | { status: "ok"; categories: Category[]; blogs: Blog[] }
  | { status: "error"; categories: Category[]; blogs: Blog[] };

// Reuse the same detail response for metadata and page content within a request.
const getDetails = cache(async (slug: string): Promise<DetailResult> => {
  try {
    const response = await fetch(
      `${API_URL}/api/public/blogs/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );

    if (response.status === 404) return { status: "not-found" };
    if (!response.ok)
      return { status: "error", message: "Unable to load blog details." };

    const data: DetailResponse = await response.json();
    if (!data.success || !data.blog) {
      return { status: "error", message: "Unable to load blog details." };
    }

    return { status: "ok", data };
  } catch (error) {
    console.error("Blog details API error:", error);
    return {
      status: "error",
      message: "Unable to load blog details. Please try again.",
    };
  }
});

async function getSidebar(): Promise<SidebarResult> {
  try {
    const response = await fetch(`${API_URL}/api/public/blogs`, {
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Blog list unavailable");
    const data: ListResponse = await response.json();
    if (
      !data.success ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.blogs)
    ) {
      throw new Error("Invalid blog list");
    }
    return { status: "ok", categories: data.categories, blogs: data.blogs };
  } catch (error) {
    console.error("Blog sidebar API error:", error);
    return { status: "error", categories: [], blogs: [] };
  }
}

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const result = await getDetails(slug);

  if (result.status === "not-found") {
    return {
      title: { absolute: "Blog Not Found | Varu Shreya" },
      robots: { index: false, follow: true },
    };
  }

  if (result.status === "error") {
    return {
      title: { absolute: "Travel Blogs & Guides | Varu Shreya" },
      description:
        "Explore travel blogs and destination guides from Varu Shreya Tours & Travels.",
    };
  }

  const blog = result.data.blog;
  const title =
    clean(blog.meta_title) ||
    clean(blog.heading) ||
    "Travel Blogs & Guides | Varu Shreya";
  const description =
    clean(blog.meta_description) ||
    clean(blog.short_des) ||
    "Explore travel blogs and destination guides from Varu Shreya Tours & Travels.";
  const keywords = clean(blog.meta_keywords)
    .split(/[,;\n]+/)
    .map((word) => word.trim())
    .filter(Boolean);

  return {
    title: { absolute: title },
    description,
    ...(keywords.length ? { keywords } : {}),
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary", title, description },
  };
}

export default async function BlogDetailsPage({ params }: PageProps) {
  const { slug } = await params;
  const [details, sidebar] = await Promise.all([
    getDetails(slug),
    getSidebar(),
  ]);

  if (details.status === "not-found") notFound();

  if (details.status === "error") {
    return (
      <main className="min-h-screen bg-[#f7f9fb] text-[#102941]">
        <Breadcrumb />
        <section className="container-xl py-8">
          <div
            role="alert"
            className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center"
          >
            <BookOpen
              size={38}
              strokeWidth={1.4}
              className="mx-auto text-[#b98534]"
            />
            <h1 className="mt-4 text-lg font-bold">{details.message}</h1>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={`/blogs/${encodeURIComponent(slug)}`}
                className="rounded-md bg-[#102941] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Try Again
              </a>
              <Link
                href="/blogs"
                className="rounded-md border border-slate-200 px-4 py-2.5 text-sm font-semibold"
              >
                Back to Blogs
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const blog = details.data.blog;
  const relatedBlogs = (details.data.relatedBlogs || []).filter(
    (item) => item.id !== blog.id,
  );
  const { categories, blogs: allBlogs } = sidebar;
  const sidebarError = sidebar.status === "error";

  // The description is safe HTML before rendering it on the server.
  const description = sanitizeHtml(blog.description || "", {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
    allowedAttributes: {
      a: ["href", "title"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
  });

  const counts = new Map<string, number>();
  for (const item of allBlogs) {
    if (item.category_id === null) continue;
    const key = String(item.category_id);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const relatedIds = new Set(relatedBlogs.map((item) => item.id));
  const recentBlogs = allBlogs
    .filter((item) => item.id !== blog.id && !relatedIds.has(item.id))
    .sort(
      (a, b) =>
        (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0) ||
        b.id - a.id,
    )
    .slice(0, 4);

  return (
    <main className="min-h-screen bg-[#f7f9fb] text-[#102941]">
      <Breadcrumb heading={blog.heading} />
      <section className="container-xl py-5 md:py-7">
        <div className={GRID}>
          {/* Left: main image, heading, date and article in one card. */}
          <article className="min-w-0 overflow-hidden rounded-xl border border-[#e0e7ee] bg-white">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
              <BlogImage key={blog.image} blog={blog} priority />
              {blog.category_name && blog.category_slug && (
                <Link
                  href={categoryHref(blog.category_slug)}
                  className="absolute bottom-5 left-5 rounded-md bg-[#f6c52f] px-3 py-1.5 text-[11px] font-bold text-[#102941]"
                >
                  {blog.category_name}
                </Link>
              )}
            </div>

            <div className="px-4 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-5 lg:px-7">
              <h1 className="break-words text-[24px] font-bold leading-tight tracking-[-0.015em] text-[#102941] md:text-[30px]">
                {blog.heading}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-2 text-[14px] text-slate-500">
                <CalendarDays size={14} className="text-[#b98534]" />
                <span>{formatDate(blog.created_at)}</span>
                {blog.category_name && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>{blog.category_name}</span>
                  </>
                )}
              </div>
              {description && (
                <div
                  className="mt-2 break-words text-[15px] leading-[1.85] text-[#42576a]
                      [&_p]:mb-4 [&_p]:leading-[1.85] [&_h1]:mb-3 [&_h1]:mt-6 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#102941]
                      [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-[22px] [&_h2]:font-bold [&_h2]:text-[#102941]
                      [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-[18px] [&_h3]:font-semibold [&_h3]:text-[#102941]
                      [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1.5
                      [&_strong]:font-semibold [&_strong]:text-[#102941] [&_img]:my-5 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-lg
                      [&_a]:break-all [&_a]:text-[#ad7b31] [&_a]:underline
                      [&_blockquote]:my-5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#e4b63d] [&_blockquote]:bg-[#fffcf5] [&_blockquote]:p-4
                      [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:p-2"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              )}
            </div>
          </article>

          {/* Right: categories + related + recent; not a tall sticky sidebar. */}
          <aside className="min-w-0 space-y-5">
            <section className="rounded-xl border border-[#e0e7ee] bg-white p-4 sm:p-5">
              <SidebarHeading>Blog Categories</SidebarHeading>
              <div className="mt-3">
                {sidebarError ? (
                  <p className="py-3 text-xs text-slate-500">
                    Categories unavailable.{" "}
                    <Link href="/blogs" className="text-[#ad7b31] underline">
                      All blogs
                    </Link>
                  </p>
                ) : categories.length === 0 ? (
                  <p className="py-3 text-xs text-slate-500">
                    No categories available.
                  </p>
                ) : (
                  categories.map((category) => {
                    const selected =
                      String(category.id) === String(blog.category_id);
                    return (
                      <Link
                        key={category.id}
                        href={categoryHref(category.slug)}
                        className={`group flex items-center gap-2 border-b border-[#edf0f3] px-1 py-2.5 last:border-b-0 ${selected ? "text-[#ad7b31]" : "text-slate-600 hover:text-[#ad7b31]"}`}
                      >
                        <ChevronRight
                          size={13}
                          className="shrink-0 text-[#b98534]"
                        />
                        <span className="min-w-0 flex-1 text-[13px] font-semibold">
                          {category.name}
                        </span>
                        <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-[#f1f4f7] px-1 text-[10px] font-semibold text-[#52677b]">
                          {counts.get(String(category.id)) || 0}
                        </span>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>

            {relatedBlogs.length > 0 && (
              <section className="rounded-xl border border-[#e0e7ee] bg-white p-4 sm:p-5">
                <SidebarHeading>Related Articles</SidebarHeading>
                <div className="mt-1">
                  {relatedBlogs.map((item) => (
                    <SidebarArticle key={item.id} blog={item} />
                  ))}
                </div>
              </section>
            )}

            {recentBlogs.length > 0 && (
              <section className="rounded-xl border border-[#e0e7ee] bg-white p-4 sm:p-5">
                <SidebarHeading>Recent Articles</SidebarHeading>
                <div className="mt-1">
                  {recentBlogs.map((item) => (
                    <SidebarArticle key={item.id} blog={item} />
                  ))}
                </div>
                <Link
                  href="/blogs"
                  className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#ad7b31] hover:underline"
                >
                  View All Blogs <ArrowRight size={14} />
                </Link>
              </section>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
