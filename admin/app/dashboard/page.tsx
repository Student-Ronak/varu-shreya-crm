"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

import {
  CalendarCheck2,
  CarFront,
  Wallet,
  ReceiptText,
  ArrowUpRight,
  TrendingUp,
  BadgePercent,
  RefreshCw,
  CalendarDays,
  ArrowRight,
  CircleAlert,
  CheckCircle2,
  Clock3,
  IndianRupee,
} from "lucide-react";

// ==========================================
// TYPES
// ==========================================

type DashboardStats = {
  bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  enquiries: number;
  drivers: number;
  available_drivers: number;
  invoices: number;
  booking_value: number;
  received: number;
  pending_collection: number;
  commissions: number;
};

type RecentBooking = {
  id: number;
  booking_code: string;
  customer_name: string;
  booking_status: string;
  start_date: string | null;
  total_amount: number;
};

type DashboardResponse = {
  success: boolean;
  stats: DashboardStats;
  recent_bookings: RecentBooking[];
};

// ==========================================
// HELPERS
// ==========================================

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-IN").format(Number(value || 0));

const formatDate = (value: string | null) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ==========================================
// DASHBOARD CONTENT
// ==========================================

function DashboardContent() {
  const { admin, can } = useAuth();

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api<DashboardResponse>("/api/dashboard/summary");

      if (!response.success) {
        throw new Error("Unable to load dashboard");
      }

      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, reload]);

  const stats = data?.stats;

  // ========================================
  // STAT CARDS
  // ========================================

  const statCards = [
    {
      title: "Total Bookings",
      value: stats?.bookings,
      permission: "bookings",
      icon: CalendarCheck2,
      color: "blue",
      href: "/bookings",
    },
    {
      title: "Confirmed Bookings",
      value: stats?.confirmed_bookings,
      permission: "bookings",
      icon: CheckCircle2,
      color: "green",
      href: "/bookings",
    },
    {
      title: "Total Drivers",
      value: stats?.drivers,
      permission: "drivers",
      icon: CarFront,
      color: "purple",
      href: "/drivers",
    },
    {
      title: "Pending Bookings",
      value: stats?.pending_bookings,
      permission: "bookings",
      icon: Clock3,
      color: "orange",
      href: "/bookings",
    },
  ];

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (
    <div className="vs-dashboard space-y-7">
      {/* HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-600">
            Travel Operations Overview
          </p>

          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Welcome back, {admin?.name?.split(" ")[0] || "Admin"} 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your bookings, vehicles, drivers and payments from one place.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReload((v) => v + 1)}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* API ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <CircleAlert size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((item) => {
          const Icon = item.icon;
          const allowed = can(item.permission);

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
            >
              <div className="mb-5 flex items-center justify-between">
                <div className={`vs-stat-icon vs-stat-${item.color}`}>
                  <Icon size={21} />
                </div>

                {allowed && (
                  <Link
                    href={item.href}
                    className="text-slate-400 hover:text-blue-600"
                  >
                    <ArrowUpRight size={18} />
                  </Link>
                )}
              </div>

              <p className="text-sm text-slate-500">{item.title}</p>

              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {!allowed
                  ? "Restricted"
                  : loading
                    ? "..."
                    : stats
                      ? formatNumber(item.value ?? 0)
                      : "—"}
              </h2>
            </div>
          );
        })}
      </div>

      {/* FINANCIAL SUMMARY */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-[#123d70] p-6 text-white">
          <div className="flex items-center justify-between">
            <p className="text-sm text-blue-100">Total Booking Value</p>
            <TrendingUp size={22} />
          </div>

          <h2 className="mt-5 text-3xl font-bold">
            {!can("bookings")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? formatMoney(stats.booking_value)
                  : "—"}
          </h2>

          <p className="mt-3 text-xs text-blue-100">
            Total non-cancelled booking value
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Received Payments</p>
            <Wallet size={22} className="text-emerald-600" />
          </div>

          <h2 className="mt-5 text-3xl font-bold text-slate-900">
            {!can("payments")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? formatMoney(stats.received)
                  : "—"}
          </h2>

          <p className="mt-3 text-xs text-slate-500">
            Net customer payments received
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Pending Collection</p>
            <IndianRupee size={22} className="text-orange-500" />
          </div>

          <h2 className="mt-5 text-3xl font-bold text-slate-900">
            {!can("payments")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? formatMoney(stats.pending_collection)
                  : "—"}
          </h2>

          <p className="mt-3 text-xs text-slate-500">
            Outstanding customer payments
          </p>
        </div>
      </div>

      {/* MAIN CONTENT */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
        {/* RECENT BOOKINGS */}

        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Recent Bookings
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest offline booking records
              </p>
            </div>

            {can("bookings") && (
              <Link
                href="/bookings"
                className="flex items-center gap-1 text-sm font-semibold text-blue-600"
              >
                View All
                <ArrowUpRight size={16} />
              </Link>
            )}
          </div>

          {!can("bookings") ? (
            <p className="p-6 text-sm text-slate-500">
              Booking access restricted.
            </p>
          ) : loading ? (
            <p className="p-6 text-sm text-slate-500">Loading bookings...</p>
          ) : !data?.recent_bookings?.length ? (
            <div className="p-10 text-center">
              <CalendarDays size={34} className="mx-auto mb-3 text-slate-300" />
              <p className="font-medium text-slate-600">No bookings yet</p>
              <p className="mt-1 text-xs text-slate-400">
                New bookings will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="p-4">Booking</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {data.recent_bookings.map((booking) => (
                    <tr key={booking.id} className="border-t border-slate-100">
                      <td className="p-4 font-semibold">
                        {booking.booking_code}
                      </td>
                      <td className="p-4">{booking.customer_name}</td>
                      <td className="p-4">{formatDate(booking.start_date)}</td>
                      <td className="p-4">
                        <span className="rounded-full bg-blue-50 px-3 py-1 text-xs capitalize text-blue-700">
                          {booking.booking_status}
                        </span>
                      </td>
                      <td className="p-4 text-right font-semibold">
                        {formatMoney(booking.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* QUICK ACTIONS */}

        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Quick Access</h2>
          <p className="mt-1 text-xs text-slate-500">
            Manage your daily travel operations
          </p>

          <div className="mt-5 space-y-3">
            {[
              {
                label: "Manage Bookings",
                href: "/bookings",
                module: "bookings",
                icon: CalendarCheck2,
              },
              {
                label: "Vehicle Management",
                href: "/vehicles",
                module: "vehicles",
                icon: CarFront,
              },
              {
                label: "Driver Management",
                href: "/drivers",
                module: "drivers",
                icon: CalendarDays,
              },
              {
                label: "Payments & Expenses",
                href: "/payments",
                module: "payments",
                icon: Wallet,
              },
              {
                label: "Reports",
                href: "/reports",
                module: "reports",
                icon: ReceiptText,
              },
            ]
              .filter((item) => can(item.module))
              .map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    href={item.href}
                    key={item.href}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-4 transition hover:border-blue-100 hover:bg-blue-50"
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={19} className="text-blue-600" />

                      <span className="text-sm font-medium text-slate-700">
                        {item.label}
                      </span>
                    </div>

                    <ArrowRight size={16} className="text-slate-400" />
                  </Link>
                );
              })}
          </div>
        </section>
      </div>

      {/* BOTTOM SUMMARY */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-500">Available Drivers</p>
          <h3 className="mt-2 text-2xl font-bold">
            {!can("drivers")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? stats.available_drivers
                  : "—"}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-500">Total Invoices</p>
          <h3 className="mt-2 text-2xl font-bold">
            {!can("invoices")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? stats.invoices
                  : "—"}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5">
          <p className="text-sm text-slate-500">Total Commissions</p>
          <h3 className="mt-2 text-2xl font-bold">
            {!can("commissions")
              ? "Restricted"
              : loading
                ? "..."
                : stats
                  ? formatMoney(stats.commissions)
                  : "—"}
          </h3>
        </div>
      </div>
    </div>
  );
}
export default function DashboardPage() {
  return (
    <AdminShell>
      <DashboardContent />
    </AdminShell>
  );
}
