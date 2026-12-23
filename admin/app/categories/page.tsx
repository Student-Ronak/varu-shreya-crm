"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tags,
  XCircle,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type { Category } from "@/components/tour-categories/CategoryForm";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

// Both new filename-only records and legacy folder-prefixed records work.
const categoryImageUrl = (value?: string | null): string | null => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  const normalized = value
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//i, "");
  const filename = normalized.split("/").pop();
  if (!filename) return null;

  return `${API_BASE}/uploads/tour-categories/${encodeURIComponent(filename)}`;
};

const PAGE_SIZE = 10;
function CategoryList() {
  const { can } = useAuth();
  const canView = can("categories", "can_view");
  const canAdd = can("categories", "can_add");
  const canEdit = can("categories", "can_edit");
  const canStatus = can("categories", "can_status");
  const [items, setItems] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const result = await api<{
        success: boolean;
        categories: Category[];
        message?: string;
      }>("/api/tour-categories", { signal });
      if (signal.aborted) return;
      if (!result.success || !Array.isArray(result.categories))
        throw new Error(result.message || "Unable to load categories");
      setItems(result.categories);
    } catch (err) {
      if (!signal.aborted)
        setError(
          err instanceof Error ? err.message : "Unable to load categories",
        );
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [canView, load, refresh]);
  const filtered = useMemo(
    () =>
      items.filter((c) => {
        const active = Number(c.is_active) === 1;
        return (
          (filter === "all" || (filter === "active" ? active : !active)) &&
          `${c.category_name} ${c.slug} ${c.id}`
            .toLowerCase()
            .includes(search.trim().toLowerCase())
        );
      }),
    [items, search, filter],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const offset = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(offset, offset + PAGE_SIZE);
  const activeCount = items.filter((c) => Number(c.is_active) === 1).length;
  async function toggle(c: Category) {
    if (!canStatus || savingId !== null) return;
    const next = Number(c.is_active) === 1 ? 0 : 1;
    if (
      !window.confirm(
        `${next ? "Activate" : "Deactivate"} category "${c.category_name}"?`,
      )
    )
      return;
    setSavingId(c.id);
    setError("");
    try {
      const res = await api<{ success: boolean; message?: string }>(
        `/api/tour-categories/${c.id}/status`,
        { method: "PATCH", body: JSON.stringify({ is_active: next }) },
      );
      if (!res.success) throw new Error(res.message || "Status update failed");
      setItems((prev) =>
        prev.map((item) =>
          item.id === c.id ? { ...item, is_active: next } : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setSavingId(null);
    }
  }
  return (
    <div className="w-full min-w-0 space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Tour Categories
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Manage Holiday, Tirth Yatra and other package types
          </p>
        </div>
        {canAdd && (
          <Link
            href="/categories/add"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} /> Add Category
          </Link>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          {
            title: "Total Categories",
            value: items.length,
            color: "text-slate-900",
          },
          { title: "Active", value: activeCount, color: "text-emerald-700" },
          {
            title: "Inactive",
            value: items.length - activeCount,
            color: "text-rose-600",
          },
        ].map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl border border-slate-200 bg-white px-3 py-3 sm:px-4"
          >
            <p className="text-xs text-slate-500">{stat.title}</p>
            <p className={`mt-1 text-xl font-bold ${stat.color}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-3 sm:px-4">
          <div className="flex items-center gap-2">
            <Tags size={17} className="text-blue-600" />
            <h2 className="text-sm font-bold text-slate-800">Category List</h2>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {filtered.length}
            </span>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <label className="relative min-w-0 flex-1 sm:w-60">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search categories..."
                className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500"
              />
            </label>
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button
              type="button"
              title="Refresh"
              aria-label="Refresh categories"
              onClick={() => setRefresh((v) => v + 1)}
              disabled={loading}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="m-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
          >
            {error}
          </div>
        )}
        {!canView ? (
          <p className="p-10 text-center text-sm text-rose-600">
            You do not have permission to view categories.
          </p>
        ) : loading ? (
          <div className="flex h-44 items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 size={19} className="animate-spin" /> Loading categories...
          </div>
        ) : !filtered.length ? (
          <div className="py-12 text-center">
            <Tags className="mx-auto mb-2 text-slate-300" size={28} />
            <p className="text-sm font-medium text-slate-700">
              No categories found
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add your first category or adjust filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">#</th>
                  <th className="px-3 py-2.5">Category</th>
                  <th className="px-3 py-2.5">Slug</th>
                  <th className="px-3 py-2.5 text-center">Sort Order</th>
                  <th className="px-3 py-2.5 text-center">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((c, i) => {
                  const src = categoryImageUrl(c.image);
                  const active = Number(c.is_active) === 1;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-xs text-slate-500">
                        {offset + i + 1}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                            {src ? (
                              <Image
                                src={src}
                                alt={c.category_name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <ImageIcon size={19} className="text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">
                              {c.category_name}
                            </p>
                            <span className="text-[11px] text-slate-400">
                              ID #{c.id}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        {c.slug}
                      </td>
                      <td className="px-3 py-2.5 text-center text-xs font-medium text-slate-700">
                        {c.sort_order}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                        >
                          {active ? (
                            <CheckCircle2 size={12} />
                          ) : (
                            <XCircle size={12} />
                          )}{" "}
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          {canStatus && (
                            <button
                              type="button"
                              onClick={() => void toggle(c)}
                              disabled={savingId !== null}
                              className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold disabled:opacity-50 ${active ? "border-rose-200 text-rose-700" : "border-emerald-200 text-emerald-700"}`}
                            >
                              {savingId === c.id
                                ? "Saving..."
                                : active
                                  ? "Deactivate"
                                  : "Activate"}
                            </button>
                          )}
                          {canEdit && (
                            <Link
                              href={`/categories/edit/${c.id}`}
                              title="Edit Category"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600"
                            >
                              <Pencil size={15} />
                            </Link>
                          )}
                          {!canStatus && !canEdit && (
                            <span className="text-xs text-slate-400">—</span>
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
        {canView && !loading && filtered.length > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            <span>
              Showing {offset + 1}–
              {Math.min(offset + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() => setPage((v) => Math.max(1, v - 1))}
                className="rounded-md border p-1.5 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              Page {currentPage} of {pages}
              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage >= pages}
                onClick={() => setPage((v) => Math.min(pages, v + 1))}
                className="rounded-md border p-1.5 disabled:opacity-40"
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
export default function TourCategoryListPage() {
  return (
    <AdminShell>
      <CategoryList />
    </AdminShell>
  );
}
