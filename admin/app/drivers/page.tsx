"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  UsersRound,
  ChevronLeft,
  ChevronRight,
  Phone,
  Mail,
  AlertCircle,
  Loader2,
  UserRound,
} from "lucide-react";

import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const PAGE_SIZE = 10;

// ============================================
// TYPES
// ============================================

type Driver = {
  id: number;
  name: string;
  phone: string;
  alternate_phone: string | null;
  email: string | null;
  licence_number: string;
  photo: string | null;
  is_active: number | boolean;
};

type ListResponse = {
  success: boolean;
  message?: string;
  drivers: Driver[];
};

// ============================================
// PHOTO URL
// ============================================

function getPhotoUrl(photo: string | null) {
  if (!photo) return null;

  if (/^https?:\/\//i.test(photo)) return photo;

  const cleanPath = photo
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "");

  const path = cleanPath.startsWith("drivers/")
    ? cleanPath
    : `drivers/${cleanPath}`;

  return `${API_URL}/uploads/${path}`;
}

// ============================================
// DRIVER LIST
// ============================================

function DriverListContent() {
  const { can } = useAuth();

  const canView = can("drivers", "can_view");
  const canAdd = can("drivers", "can_add");
  const canEdit = can("drivers", "can_edit");
  const canDelete = can("drivers", "can_delete");
  const canStatus = can("drivers", "can_status");

  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // ============================================
  // LOAD DRIVERS
  // ============================================

  const loadDrivers = useCallback(
    async (signal?: AbortSignal) => {
      if (!canView) return;

      setLoading(true);
      setError("");

      try {
        const response = await api<ListResponse>(
          "/api/drivers?include_inactive=1",
          { signal },
        );

        if (signal?.aborted) return;

        if (response.success === false) {
          throw new Error(response.message || "Unable to load drivers.");
        }

        setDrivers(response.drivers || []);
      } catch (err) {
        if (signal?.aborted) return;

        setError(
          err instanceof Error ? err.message : "Unable to load drivers.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [canView],
  );

  useEffect(() => {
    if (!canView) return;

    const controller = new AbortController();
    void loadDrivers(controller.signal);
    sessionStorage.removeItem("drivers:list:needs-refresh");

    return () => controller.abort();
  }, [loadDrivers, refreshKey, canView]);

  // Refresh when returning from Add/Edit or restoring a cached browser tab.
  // This works even if Next.js keeps the list component mounted.
  useEffect(() => {
    if (!canView) return;

    const refreshOnReturn = () => {
      if (document.visibilityState === "visible") {
        setRefreshKey((key) => key + 1);
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refreshOnReturn();
    };
    const refreshAfterSave = () => {
      sessionStorage.removeItem("drivers:list:needs-refresh");
      setRefreshKey((key) => key + 1);
    };

    window.addEventListener("focus", refreshOnReturn);
    window.addEventListener("pageshow", refreshOnReturn);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("drivers:list:invalidate", refreshAfterSave);

    return () => {
      window.removeEventListener("focus", refreshOnReturn);
      window.removeEventListener("pageshow", refreshOnReturn);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("drivers:list:invalidate", refreshAfterSave);
    };
  }, [canView]);

  // ============================================
  // SEARCH FILTER
  // ============================================

  const filteredDrivers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return drivers.filter((driver) => {
      const active = Number(driver.is_active) === 1;
      if (statusFilter === "active" && !active) return false;
      if (statusFilter === "inactive" && active) return false;
      if (!keyword) return true;
      return [
        driver.name,
        driver.phone,
        driver.alternate_phone,
        driver.email,
        driver.licence_number,
      ].some((value) =>
        String(value || "")
          .toLowerCase()
          .includes(keyword),
      );
    });
  }, [drivers, search, statusFilter]);

  // ============================================
  // PAGINATION
  // ============================================

  const totalPages = Math.max(1, Math.ceil(filteredDrivers.length / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const paginatedDrivers = filteredDrivers.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  // ============================================
  // REFRESH
  // ============================================

  function refreshDrivers() {
    setRefreshKey((prev) => prev + 1);
  }

  async function toggleStatus(driver: Driver) {
    if (!canStatus || removingId !== null) return;
    const next = Number(driver.is_active) === 1 ? 0 : 1;
    if (!window.confirm(`${next ? "Activate" : "Deactivate"} ${driver.name}?`))
      return;
    setRemovingId(driver.id);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        `/api/drivers/${driver.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_active: next }),
        },
      );
      if (result.success === false)
        throw new Error(result.message || "Unable to change status");
      setDrivers((prev) =>
        prev.map((item) =>
          item.id === driver.id ? { ...item, is_active: next } : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change status");
    } finally {
      setRemovingId(null);
    }
  }

  // ============================================
  // DEACTIVATE DRIVER
  // ============================================

  async function handleDeactivate(driver: Driver) {
    if (!canDelete || removingId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${driver.name}"?\n\nExisting booking and expense history will be retained.`,
    );

    if (!confirmed) return;

    setRemovingId(driver.id);
    setError("");

    try {
      const response = await api<{
        success: boolean;
        message?: string;
      }>(`/api/drivers/${driver.id}`, {
        method: "DELETE",
      });

      if (response.success === false) {
        throw new Error(response.message || "Unable to deactivate driver.");
      }

      setDrivers((prev) =>
        prev.map((item) =>
          item.id === driver.id ? { ...item, is_active: 0 } : item,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to deactivate driver.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  // ============================================
  // UI
  // ============================================

  return (
    <div className="w-full min-w-0 space-y-3">
      {/* PAGE HEADING */}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Drivers
          </h1>

          <p className="mt-0.5 text-xs text-slate-500">
            Manage driver information and records.
          </p>
        </div>

        {canAdd && (
          <Link
            href="/drivers/add"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Add Driver
          </Link>
        )}
      </div>

      {/* MAIN TABLE CARD */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* TABLE HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-3 py-3 sm:px-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Driver List
              </h2>

              <span className="inline-flex items-center justify-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {drivers.length}
              </span>
            </div>

            <p className="mt-0.5 text-[11px] text-slate-500">
              All registered drivers — Active & Inactive
            </p>
          </div>

          {/* SEARCH & REFRESH */}

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="search"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search drivers..."
                aria-label="Search drivers"
                className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <button
              type="button"
              onClick={refreshDrivers}
              disabled={loading}
              title="Refresh list"
              aria-label="Refresh drivers"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6"
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {!canView ? (
          <div className="p-10 text-center text-sm text-red-600">
            You do not have permission to view drivers.
          </div>
        ) : loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2 size={26} className="animate-spin text-blue-600" />

            <p className="text-sm text-slate-500">Loading drivers...</p>
          </div>
        ) : filteredDrivers.length === 0 ? (
          /* EMPTY STATE */

          <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
              <UsersRound size={28} className="text-slate-400" />
            </div>

            <h3 className="font-semibold text-slate-800">
              {search ? "No matching drivers found" : "No drivers added yet"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {search
                ? "Try searching with a different keyword."
                : "Start by adding your first driver."}
            </p>

            {!search && canAdd && (
              <Link
                href="/drivers/add"
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <Plus size={17} />
                Add Driver
              </Link>
            )}
          </div>
        ) : (
          /* DATA TABLE */

          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[790px] table-fixed text-left text-xs">
              <colgroup>
                <col className="w-[45px]" />
                <col className="w-[190px]" />
                <col className="w-[136px]" />
                <col className="w-[175px]" />
                <col className="w-[126px]" />
                <col className="w-[85px]" />
                {(canEdit || canDelete || canStatus) && (
                  <col className="w-[144px]" />
                )}
              </colgroup>
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-2 py-2.5 font-semibold">#</th>
                  <th className="px-2 py-2.5 font-semibold">Driver</th>
                  <th className="px-2 py-2.5 font-semibold">Contact</th>
                  <th className="px-2 py-2.5 font-semibold">Email</th>
                  <th className="px-2 py-2.5 font-semibold">Licence</th>
                  <th className="px-2 py-2.5 font-semibold">Status</th>
                  {(canEdit || canDelete || canStatus) && (
                    <th className="px-2 py-2.5 text-right font-semibold">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedDrivers.map((driver, index) => {
                  const photoUrl = getPhotoUrl(driver.photo);
                  const active = Number(driver.is_active) === 1;
                  return (
                    <tr key={driver.id} className="hover:bg-blue-50/40">
                      <td className="px-2 py-2.5 text-slate-500">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-blue-50 text-blue-600">
                            {photoUrl ? (
                              <Image
                                src={photoUrl}
                                alt={driver.name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <UserRound size={18} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p
                              title={driver.name}
                              className="truncate text-xs font-semibold text-slate-900"
                            >
                              {driver.name}
                            </p>
                           
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5">
                        <a
                          href={`tel:${driver.phone}`}
                          className="block truncate font-medium text-slate-700 hover:text-blue-600"
                        >
                          {driver.phone}
                        </a>
                        <span
                          className="block truncate text-[10px] text-slate-400"
                          title={driver.alternate_phone || undefined}
                        >
                          {driver.alternate_phone
                            ? `Alt: ${driver.alternate_phone}`
                            : "No alternate"}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        {driver.email ? (
                          <a
                            title={driver.email}
                            href={`mailto:${driver.email}`}
                            className="block truncate text-slate-600 hover:text-blue-600"
                          >
                            {driver.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-2 py-2.5">
                        <span
                          title={driver.licence_number}
                          className="block truncate rounded bg-slate-100 px-1.5 py-1 font-medium text-slate-600"
                        >
                          {driver.licence_number || "—"}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                        >
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      {(canEdit || canDelete || canStatus) && (
                        <td className="px-2 py-2.5">
                          <div className="flex items-center justify-end gap-1">
                            {canStatus && (
                              <button
                                type="button"
                                disabled={removingId !== null}
                                onClick={() => void toggleStatus(driver)}
                                className={`h-8 rounded-md border px-2 text-[11px] font-semibold disabled:opacity-40 ${active ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}
                              >
                                {removingId === driver.id
                                  ? "Saving"
                                  : active
                                    ? "Deactivate"
                                    : "Activate"}
                              </button>
                            )}
                            {canEdit && (
                              <Link
                                href={`/drivers/edit/${driver.id}`}
                                title="Edit Driver"
                                aria-label={`Edit ${driver.name}`}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100"
                              >
                                <Pencil size={14} />
                              </Link>
                            )}
                            {canDelete && !canStatus && active && (
                              <button
                                type="button"
                                title="Deactivate Driver"
                                aria-label={`Deactivate ${driver.name}`}
                                disabled={removingId !== null}
                                onClick={() => void handleDeactivate(driver)}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-red-100 bg-red-50 text-red-600 disabled:opacity-50"
                              >
                                {removingId === driver.id ? (
                                  <Loader2 size={14} className="animate-spin" />
                                ) : (
                                  <Trash2 size={14} />
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE FOOTER + PAGINATION */}

        {canView && !loading && filteredDrivers.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4 sm:px-6">
            <p className="text-xs text-slate-500 sm:text-sm">
              Showing{" "}
              <span className="font-semibold text-slate-700">
                {startIndex + 1}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-slate-700">
                {Math.min(startIndex + PAGE_SIZE, filteredDrivers.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-700">
                {filteredDrivers.length}
              </span>{" "}
              drivers
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <span className="px-2 text-xs font-medium text-slate-600">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// ============================================
// MAIN PAGE
// ============================================

export default function DriversPage() {
  return (
    <AdminShell>
      <DriverListContent />
    </AdminShell>
  );
}
