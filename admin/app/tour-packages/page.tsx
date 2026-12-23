"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const PAGE_SIZE = 10;
const imageURL = (file: string | null) => {
  if (!file) return null;

  if (/^https?:\/\//i.test(file)) return file;

  const normalized = file
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//i, "");

  const filename = normalized.split("/").pop();

  if (!filename) return null;

  return `${API_BASE}/uploads/tour-packages/${encodeURIComponent(filename)}`;
};

const currency = (n: number | string | null) =>
  n === null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(Number(n) || 0);

type PackageItem = {
  id: number;
  package_code: string | null;
  title: string;
  slug: string;
  category_name: string | null;
  category_id: number | null;
  state_id: number | null;
  city_id: number | null;
  state_name: string | null;
  city_name: string | null;
  duration_days: number;
  duration_nights: number;
  regular_price: number;
  offer_price: number | null;
  cover_image: string | null;
  image_count: number;
  status: "draft" | "published" | "inactive";
  is_featured: number | boolean;
};
type ListResult = {
  success: boolean;
  message?: string;
  packages: PackageItem[];
};

function PackageListContent() {
  const { can } = useAuth();
  const canView = can("packages", "can_view");
  const canAdd = can("packages", "can_add");
  const canEdit = can("packages", "can_edit");
  const canDelete = can("packages", "can_delete");
  const [items, setItems] = useState<PackageItem[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [stateFilter, setStateFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [states, setStates] = useState<{ id: number; name: string }[]>([]);
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [deleting, setDeleting] = useState<number | null>(null);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!canView) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const result = await api<ListResult>("/api/tour-packages", { signal });
        if (signal?.aborted) return;
        if (!result.success || !Array.isArray(result.packages))
          throw new Error(result.message || "Unable to load packages");
        setItems(result.packages);
      } catch (e) {
        if (!signal?.aborted)
          setError(e instanceof Error ? e.message : "Unable to load packages");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [canView],
  );

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, revision]);

  useEffect(() => {
    let active = true;
    void api<{ success: boolean; states: { id: number; name: string }[] }>(
      "/api/tour-packages/lookups",
    )
      .then((r) => {
        if (active && r.success) setStates(r.states || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!stateFilter) {
      setCities([]);
      return;
    }
    let active = true;
    void api<{ success: boolean; cities: { id: number; name: string }[] }>(
      `/api/tour-packages/lookups/cities?state_id=${stateFilter}`,
    )
      .then((r) => {
        if (active && r.success) setCities(r.cities || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [stateFilter]);
  const filtered = useMemo(
    () =>
      items.filter((p) => {
        if (stateFilter && String(p.state_id || "") !== stateFilter)
          return false;
        if (cityFilter && String(p.city_id || "") !== cityFilter) return false;
        if (status !== "all" && p.status !== status) return false;
        const q = search.trim().toLowerCase();
        return (
          !q ||
          [p.title, p.slug, p.package_code, p.category_name].some((v) =>
            String(v || "")
              .toLowerCase()
              .includes(q),
          )
        );
      }),
    [items, search, status, stateFilter, cityFilter],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const counts = {
    all: items.length,
    published: items.filter((p) => p.status === "published").length,
    draft: items.filter((p) => p.status === "draft").length,
    inactive: items.filter((p) => p.status === "inactive").length,
  };

  async function removeItem(item: PackageItem) {
    if (!canDelete || deleting !== null) return;
    if (
      !window.confirm(
        `Permanently delete "${item.title}"?\n\nIts itinerary, PDF and all uploaded images will be deleted. This cannot be undone.`,
      )
    )
      return;
    setDeleting(item.id);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        `/api/tour-packages/${item.id}`,
        { method: "DELETE" },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to delete package");
      setItems((prev) => prev.filter((p) => p.id !== item.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete package");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="w-full min-w-0 space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tour Packages
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your travel packages, pricing, gallery and itineraries.
          </p>
        </div>
        {canAdd && (
          <Link
            href="/tour-packages/add"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} /> Add Package
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(["all", "published", "draft", "inactive"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setStatus(key);
              setPage(1);
            }}
            className={`rounded-xl border p-3 text-left transition ${status === key ? "border-blue-500 bg-blue-50 shadow-sm" : "border-slate-200 bg-white hover:border-blue-200"}`}
          >
            <p className="text-xs font-medium capitalize text-slate-500">
              {key === "all" ? "Total Packages" : key}
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {counts[key]}
            </p>
          </button>
        ))}
      </div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div className="text-sm font-semibold text-slate-800">
            Package List{" "}
            <span className="ml-1 text-xs font-normal text-slate-500">
              ({filtered.length})
            </span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <select
              aria-label="Filter state"
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter("");
                setPage(1);
              }}
              className="h-10 max-w-44 rounded-lg border border-slate-200 bg-white px-2 text-sm"
            >
              <option value="">All States</option>
              {states.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter city"
              value={cityFilter}
              disabled={!stateFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 max-w-44 rounded-lg border border-slate-200 bg-white px-2 text-sm"
            >
              <option value="">All Cities</option>
              {cities.map((ct) => (
                <option key={ct.id} value={ct.id}>
                  {ct.name}
                </option>
              ))}
            </select>
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Search
                size={16}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                aria-label="Search packages"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, code or category"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setRevision((v) => v + 1)}
              disabled={loading}
              title="Refresh"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="m-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          >
            <AlertCircle size={17} />
            {error}
          </div>
        )}
        {!canView ? (
          <p className="p-10 text-center text-sm text-rose-600">
            You do not have permission to view packages.
          </p>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <Loader2 size={19} className="animate-spin" /> Loading packages...
          </div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            {items.length === 0
              ? "No tour packages yet. Add your first package."
              : "No packages match these filters."}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Duration</th>
                  <th className="px-3 py-3">Price</th>
                  <th className="px-3 py-3">Gallery</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((p) => {
                  const photo = imageURL(p.cover_image);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                            {photo ? (
                              <Image
                                src={photo}
                                alt={p.title}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <ImageIcon size={21} className="text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p
                              className="max-w-[270px] truncate font-semibold text-slate-800"
                              title={p.title}
                            >
                              {p.title}
                            </p>
                            <p className="mt-0.5 max-w-[270px] truncate text-xs text-slate-500">
                              {p.package_code || `#${p.id}`} · {p.slug}
                            </p>
                            {Boolean(Number(p.is_featured)) && (
                              <span className="text-[11px] font-medium text-amber-700">
                                ★ Featured
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {p.category_name || "—"}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        <div>{p.state_name || "—"}</div>
                        <div className="text-xs text-slate-400">
                          {p.city_name || ""}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex items-center gap-1 whitespace-nowrap text-slate-600">
                          <CalendarDays size={14} /> {p.duration_days}D /{" "}
                          {p.duration_nights}N
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-slate-800">
                          {currency(p.offer_price ?? p.regular_price)}
                        </div>
                        {p.offer_price !== null && (
                          <div className="text-xs text-slate-400 line-through">
                            {currency(p.regular_price)}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-600">
                        {p.image_count || 0}/5
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : p.status === "draft" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {canEdit && (
                            <Link
                              href={`/tour-packages/edit/${p.id}`}
                              aria-label={`Edit ${p.title}`}
                              title="Edit"
                              className="rounded-lg border border-blue-100 bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                            >
                              <Pencil size={16} />
                            </Link>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void removeItem(p)}
                              disabled={deleting !== null}
                              aria-label={`Delete ${p.title}`}
                              title="Delete permanently"
                              className="rounded-lg border border-rose-100 bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              {deleting === p.id ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {canView && !loading && filtered.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((v) => Math.max(1, v - 1))}
                className="rounded-md border p-1.5 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <span>
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
                className="rounded-md border p-1.5 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function TourPackageListPage() {
  return (
    <AdminShell>
      <PackageListContent />
    </AdminShell>
  );
}
