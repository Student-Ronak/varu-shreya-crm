"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  CarFront,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const PAGE_SIZE = 10;

type Vehicle = {
  id: number;
  registration_number: string;
  vehicle_name: string;
  vehicle_type: string;
  seating_capacity: number | null;
  owner_type: string;
  owner_name: string | null;
  owner_phone: string | null;
  model_year: number | null;
  registration_expiry: string | null;
  insurance_expiry: string | null;
  permit_expiry: string | null;
  image: string | null;
  is_active: number;
};

type ListResponse = {
  success: boolean;
  message?: string;
  vehicles: Vehicle[];
};

function imageUrl(value: string | null) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;

  const path = value
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "");

  return `${API_URL}/uploads/${
    path.startsWith("vehicles/") ? path : `vehicles/${path}`
  }`;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function VehicleListContent() {
  const { can } = useAuth();

  const canView = can("vehicles", "can_view");
  const canAdd = can("vehicles", "can_add");
  const canEdit = can("vehicles", "can_edit");
  const canDelete = can("vehicles", "can_delete");

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canView) return;

    const controller = new AbortController();

    async function loadVehicles() {
      try {
        setLoading(true);
        setError("");

        const response = await api<ListResponse>("/api/vehicles", {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!response.success) {
          throw new Error(response.message || "Unable to load vehicles.");
        }

        setVehicles(response.vehicles || []);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Unable to load vehicles.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadVehicles();
    return () => controller.abort();
  }, [canView, refreshKey]);

  // Next.js may preserve a client page across navigation. Explicitly refetch
  // when a vehicle was saved, when returning to the tab, or on bfcache restore.
  useEffect(() => {
    if (!canView) return;

    const refreshList = () => {
      sessionStorage.removeItem("vehicles:list-dirty");
      setRefreshKey((value) => value + 1);
    };
    const onFocus = () => {
      if (sessionStorage.getItem("vehicles:list-dirty") === "1") refreshList();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) refreshList();
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshList();
    };

    // Handles an Add/Edit submission while this list stays mounted.
    window.addEventListener("vehicles:changed", refreshList);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    document.addEventListener("visibilitychange", onVisible);

    if (sessionStorage.getItem("vehicles:list-dirty") === "1") {
      refreshList();
    }

    return () => {
      window.removeEventListener("vehicles:changed", refreshList);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [canView]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return vehicles;

    return vehicles.filter((v) =>
      [
        v.registration_number,
        v.vehicle_name,
        v.vehicle_type,
        v.owner_type,
        v.owner_name,
        v.owner_phone,
        v.model_year,
      ].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(keyword),
      ),
    );
  }, [vehicles, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  async function deactivate(vehicle: Vehicle) {
    if (!canDelete || removingId !== null) return;

    const confirmed = window.confirm(
      `Deactivate vehicle ${vehicle.registration_number}?\nExisting booking history will be retained.`,
    );

    if (!confirmed) return;

    try {
      setRemovingId(vehicle.id);
      setError("");

      const response = await api<{ success: boolean; message?: string }>(
        `/api/vehicles/${vehicle.id}`,
        { method: "DELETE" },
      );

      if (response.success === false) {
        throw new Error(response.message || "Unable to deactivate vehicle.");
      }

      setVehicles((current) => current.filter((v) => v.id !== vehicle.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to deactivate vehicle.",
      );
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicles</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your fleet and vehicle records.
          </p>
        </div>

        {canAdd && (
          <Link
            href="/vehicles/add"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={18} /> Add Vehicle
          </Link>
        )}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-slate-900">Vehicle List</h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                {vehicles.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Active fleet vehicles</p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-72">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search vehicle, number, owner..."
                className="h-10 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => setRefreshKey((v) => v + 1)}
              title="Refresh vehicles"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={18} /> {error}
          </div>
        )}

        {!canView ? (
          <div className="p-10 text-center text-sm text-red-600">
            You do not have permission to view vehicles.
          </div>
        ) : loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 size={22} className="animate-spin text-blue-600" />
            Loading vehicles...
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 text-slate-500">
            <CarFront size={36} className="text-slate-300" />
            <p className="text-sm">
              {search ? "No matching vehicles" : "No vehicles added yet"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-250 border-collapse text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {[
                    "S.No.",
                    "Vehicle",
                    "Registration No.",
                    "Type",
                    "Seats",
                    "Ownership",
                    "Owner",
                    "Document Expiry",
                    ...(canEdit || canDelete ? ["Actions"] : []),
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rows.map((v, index) => {
                  const photo = imageUrl(v.image);

                  return (
                    <tr key={v.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-4 text-sm text-slate-500">
                        {startIndex + index + 1}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                            {photo ? (
                              <Image
                                src={photo}
                                alt={v.vehicle_name}
                                fill
                                unoptimized
                                className="object-cover"
                              />
                            ) : (
                              <CarFront size={23} className="text-slate-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {v.vehicle_name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {v.model_year || `ID: #${v.id}`}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <span className="rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700">
                          {v.registration_number}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-sm capitalize text-slate-600">
                        {v.vehicle_type.replace(/_/g, " ")}
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-600">
                        {v.seating_capacity ?? "—"}
                      </td>

                      <td className="px-4 py-4 text-sm capitalize text-slate-600">
                        {v.owner_type}
                      </td>

                      <td className="px-4 py-4 text-sm text-slate-600">
                        <p className="whitespace-nowrap">
                          {v.owner_name || "—"}
                        </p>
                        {v.owner_phone && (
                          <a
                            href={`tel:${v.owner_phone}`}
                            className="text-xs text-blue-600"
                          >
                            {v.owner_phone}
                          </a>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                        <div className="space-y-1">
                          <p>RC: {formatDate(v.registration_expiry)}</p>
                          <p>Insurance: {formatDate(v.insurance_expiry)}</p>
                          <p>Permit: {formatDate(v.permit_expiry)}</p>
                        </div>
                      </td>

                      {(canEdit || canDelete) && (
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            {canEdit && (
                              <Link
                                href={`/vehicles/edit/${v.id}`}
                                title="Edit vehicle"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100"
                              >
                                <Pencil size={16} />
                              </Link>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                title="Deactivate vehicle"
                                disabled={removingId !== null}
                                onClick={() => void deactivate(v)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                              >
                                {removingId === v.id ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : (
                                  <Trash2 size={16} />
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

        {canView && !loading && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm text-slate-500">
            <p>
              Showing {startIndex + 1}–
              {Math.min(startIndex + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((v) => Math.max(1, v - 1))}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage((v) => Math.min(totalPages, v + 1))}
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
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

export default function VehiclesPage() {
  return (
    <AdminShell>
      <VehicleListContent />
    </AdminShell>
  );
}
