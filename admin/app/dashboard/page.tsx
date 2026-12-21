"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CarFront,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  IndianRupee,
  LayoutDashboard,
  Loader2,
  Plus,
  RefreshCw,
  ReceiptText,
  TrendingUp,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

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

const money = (v?: number | null) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(v || 0));
const number = (v?: number | null) =>
  new Intl.NumberFormat("en-IN").format(Number(v || 0));
const date = (v: string | null) => {
  if (!v) return "—";
  const normalized = /^\d{4}-\d{2}-\d{2}/.exec(v);
  const parsed = normalized
    ? new Date(`${normalized[0]}T12:00:00`)
    : new Date(v);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};
const statusClass = (value: string) => {
  switch (value.toLowerCase()) {
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "confirmed":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "ongoing":
      return "bg-violet-50 text-violet-700 ring-violet-200";
    case "pending":
      return "bg-amber-50 text-amber-700 ring-amber-200";
    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-rose-200";
    default:
      return "bg-slate-50 text-slate-700 ring-slate-200";
  }
};

type CalendarVehicle = {
  id: number;
  vehicle_name: string;
  registration_number: string;
  vehicle_type?: string | null;
  is_active: number | boolean;
};
type CalendarBooking = {
  id: number;
  booking_code: string;
  vehicle_id: number | null;
  booking_status: string;
  customer_name?: string | null;
  start_at: string;
  end_at: string;
  pickup_location?: string | null;
  drop_location?: string | null;
};
type VehicleCalendarResponse = {
  success: boolean;
  vehicles: CalendarVehicle[];
  bookings: CalendarBooking[];
  message?: string;
};

// Date-only arithmetic uses UTC to avoid daylight-saving/timezone date drift.
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const shiftDay = (iso: string, count: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + count);
  return isoDay(d);
};
const calendarDayLabel = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
const calendarRangeLabel = (from: string, to: string) => {
  const f = new Date(`${from}T12:00:00Z`);
  const t = new Date(`${to}T12:00:00Z`);
  const opts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  };
  return `${f.toLocaleDateString("en-IN", opts)} – ${t.toLocaleDateString("en-IN", opts)}`;
};
const bookingTouchesDay = (booking: CalendarBooking, day: string) => {
  const start = booking.start_at?.slice(0, 10);
  const end = booking.end_at?.slice(0, 10);
  return Boolean(start && end && start <= day && end >= day);
};

function DashboardVehicleCalendar() {
  const { can } = useAuth();
  const permitted = can("vehicles") || can("bookings");
  const [weekStart, setWeekStart] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [data, setData] = useState<VehicleCalendarResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endDay = useMemo(() => shiftDay(weekStart, 6), [weekStart]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => shiftDay(weekStart, i)),
    [weekStart],
  );

  useEffect(() => {
    if (!permitted) return;
    let alive = true;
    setLoading(true);
    setError("");
    api<VehicleCalendarResponse>(
      `/api/vehicle-calendar?from=${weekStart}&to=${endDay}`,
    )
      .then((result) => {
        if (!alive) return;
        if (
          !result.success ||
          !Array.isArray(result.vehicles) ||
          !Array.isArray(result.bookings)
        ) {
          throw new Error(result.message || "Vehicle calendar unavailable");
        }
        setData(result);
      })
      .catch((err) => {
        if (!alive) return;
        setData(null);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load vehicle calendar",
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [permitted, weekStart, endDay]);

  if (!permitted) return null;
  const vehicles = data?.vehicles ?? [];
  const bookings = data?.bookings ?? [];
  const visibleVehicles = vehicles.slice(0, 7);
  const assigned = bookings.filter((b) => b.vehicle_id != null);
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CalendarDays size={17} className="text-blue-600" /> Vehicle
            Calendar
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            7-day vehicle assignment overview · Pending trips are tentative
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600">
            {calendarRangeLabel(weekStart, endDay)}
          </span>
          <div className="flex overflow-hidden rounded-md border border-slate-200">
            <button
              type="button"
              title="Previous 7 days"
              aria-label="Previous 7 days"
              onClick={() => setWeekStart((d) => shiftDay(d, -7))}
              className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              title="Next 7 days"
              aria-label="Next 7 days"
              onClick={() => setWeekStart((d) => shiftDay(d, 7))}
              className="flex h-8 w-8 items-center justify-center border-l border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <Link
            href="/vehicle-calendar"
            className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            Full Calendar <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-2 text-[11px] text-slate-600 sm:px-5">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
          Confirmed
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
          Ongoing
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
          Pending (tentative)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
          Completed
        </span>
      </div>
      {error ? (
        <p role="alert" className="px-5 py-6 text-sm text-red-600">
          {error}
        </p>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 size={17} className="animate-spin" /> Loading vehicle
          schedule…
        </div>
      ) : !data ? (
        <p className="px-5 py-8 text-sm text-slate-500">
          Vehicle schedule unavailable.
        </p>
      ) : vehicles.length === 0 ? (
        <p className="px-5 py-8 text-sm text-slate-500">
          No vehicles added yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] table-fixed border-collapse text-xs">
            <colgroup>
              <col style={{ width: "175px" }} />
              {days.map((day) => (
                <col key={day} />
              ))}
            </colgroup>
            <thead className="bg-slate-50/80 text-slate-500">
              <tr>
                <th className="border-b border-r border-slate-100 px-3 py-2 text-left font-semibold">
                  Vehicle
                </th>
                {days.map((day) => (
                  <th
                    key={day}
                    className="border-b border-r border-slate-100 px-1 py-2 text-center font-semibold"
                  >
                    {calendarDayLabel(day)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="hover:bg-slate-50/50">
                  <td className="border-b border-r border-slate-100 px-3 py-2">
                    <div
                      className="truncate font-semibold text-slate-800"
                      title={vehicle.vehicle_name}
                    >
                      {vehicle.vehicle_name}
                    </div>
                    <div className="truncate text-[10px] text-slate-500">
                      {vehicle.registration_number}
                      {!Number(vehicle.is_active) ? " · Inactive" : ""}
                    </div>
                  </td>
                  {days.map((day) => {
                    const dayTrips = assigned.filter(
                      (b) =>
                        Number(b.vehicle_id) === Number(vehicle.id) &&
                        bookingTouchesDay(b, day),
                    );
                    const top = dayTrips[0];
                    const css =
                      top?.booking_status === "ongoing"
                        ? "bg-violet-100 text-violet-800 border-violet-200"
                        : top?.booking_status === "confirmed"
                          ? "bg-blue-100 text-blue-800 border-blue-200"
                          : top?.booking_status === "completed"
                            ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                            : "bg-amber-100 text-amber-800 border-amber-200";
                    return (
                      <td
                        key={day}
                        className="border-b border-r border-slate-100 px-1 py-1.5 text-center"
                      >
                        {top ? (
                          <Link
                            href={`/bookings/summary/${top.id}`}
                            title={`${top.booking_code} · ${top.booking_status}${top.customer_name ? ` · ${top.customer_name}` : ""}${dayTrips.length > 1 ? ` · ${dayTrips.length} trips` : ""}`}
                            className={`block truncate rounded border px-1 py-1.5 text-[10px] font-semibold hover:brightness-95 ${css}`}
                          >
                            {dayTrips.length > 1
                              ? `${dayTrips.length} trips`
                              : top.booking_status}
                          </Link>
                        ) : (
                          <span className="text-[10px] text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          {vehicles.length > visibleVehicles.length && (
            <div className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
              Showing {visibleVehicles.length} of {vehicles.length} vehicles ·{" "}
              <Link
                href="/vehicle-calendar"
                className="font-semibold text-blue-600"
              >
                View all
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function KpiCard({
  title,
  value,
  detail,
  icon: Icon,
  accent,
  href,
  loading,
}: {
  title: string;
  value: string;
  detail: string;
  icon: LucideIcon;
  accent: "blue" | "emerald" | "violet" | "amber" | "slate" | "rose";
  href?: string;
  loading: boolean;
}) {
  const variants = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="relative flex min-w-0 flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white px-2 py-3 text-center shadow-[0_2px_10px_rgba(15,23,42,0.035)]">
      <div className="flex items-center justify-center">
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-lg ${variants[accent]}`}
        >
          <Icon size={17} />
        </div>
        {href && (
          <Link
            aria-label={`Open ${title}`}
            href={href}
            className="absolute right-2 top-2 rounded-md p-1 text-slate-400 transition hover:bg-slate-50 hover:text-blue-600"
          >
            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>
      <p className="mt-1.5 text-[13px] font-semibold leading-snug text-slate-600">
        {title}
      </p>
      <p className="mt-0.5 max-w-full truncate text-[25px] font-bold leading-tight tracking-tight text-slate-900">
        {loading ? "…" : value}
      </p>
      <p className="mt-1 text-[11px] leading-tight text-slate-500">{detail}</p>
    </div>
  );
}

function DashboardContent() {
  const { admin, can } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api<DashboardResponse>("/api/dashboard/summary");
      if (!response.success) throw new Error("Unable to load dashboard");
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const stats = data?.stats;
  const recent = data?.recent_bookings || [];
  const statusBreakdown = useMemo(() => {
    const order = ["pending", "confirmed", "ongoing", "completed", "cancelled"];
    const counts = Object.fromEntries(order.map((s) => [s, 0])) as Record<
      string,
      number
    >;
    for (const b of recent) {
      const key = (b.booking_status || "").toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return order.map((name) => ({
      name,
      count: counts[name],
      fraction: recent.length ? (counts[name] / recent.length) * 100 : 0,
    }));
  }, [recent]);
  const collectionPct =
    stats && stats.booking_value > 0
      ? Math.min(
          100,
          Math.max(
            0,
            (Number(stats.received) / Number(stats.booking_value)) * 100,
          ),
        )
      : 0;
  const canBookings = can("bookings");
  const canPayments = can("payments");
  const actions: {
    title: string;
    detail: string;
    href: string;
    module: string;
    icon: LucideIcon;
  }[] = [
    {
      title: "Manage bookings",
      detail: "Trips & assignments",
      href: "/bookings",
      module: "bookings",
      icon: CalendarDays,
    },
    {
      title: "Vehicle management",
      detail: "Fleet overview",
      href: "/vehicles",
      module: "vehicles",
      icon: CarFront,
    },
    {
      title: "Driver management",
      detail: "Driver records",
      href: "/drivers",
      module: "drivers",
      icon: UsersRound,
    },
    {
      title: "Payments & expenses",
      detail: "Collection activity",
      href: "/payments",
      module: "payments",
      icon: Wallet,
    },
    {
      title: "Reports",
      detail: "Business insights",
      href: "/reports",
      module: "reports",
      icon: FileText,
    },
  ];

  return (
    <div className="-mt-3 min-w-0 space-y-3 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-blue-600">
            <LayoutDashboard size={14} /> Travel operations dashboard
          </div>
          <h1 className="mt-0.5 text-[23px] font-bold leading-tight tracking-tight text-slate-900">
            Welcome back, {admin?.name?.split(" ")[0] || "Admin"}
          </h1>
          <p className="mt-0.5 text-[12px] text-slate-500">
            Your business overview, bookings and collections in one place.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          {canBookings && (
            <Link
              href="/bookings/add"
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#2157c7] px-3 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <Plus size={15} /> New Booking
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <CircleAlert size={17} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Bookings"
          value={
            canBookings && stats
              ? number(stats.bookings)
              : canBookings
                ? "—"
                : "Restricted"
          }
          detail="All booking records"
          icon={CalendarCheck2}
          accent="blue"
          href={canBookings ? "/bookings" : undefined}
          loading={loading}
        />
        <KpiCard
          title="Confirmed"
          value={
            canBookings && stats
              ? number(stats.confirmed_bookings)
              : canBookings
                ? "—"
                : "Restricted"
          }
          detail="Confirmed trips"
          icon={CheckCircle2}
          accent="emerald"
          href={canBookings ? "/bookings" : undefined}
          loading={loading}
        />
        <KpiCard
          title="Pending"
          value={
            canBookings && stats
              ? number(stats.pending_bookings)
              : canBookings
                ? "—"
                : "Restricted"
          }
          detail="Awaiting confirmation"
          icon={Clock3}
          accent="amber"
          href={canBookings ? "/bookings" : undefined}
          loading={loading}
        />
        <KpiCard
          title="Total Drivers"
          value={
            can("drivers") && stats
              ? number(stats.drivers)
              : can("drivers")
                ? "—"
                : "Restricted"
          }
          detail="Registered drivers"
          icon={UsersRound}
          accent="violet"
          href={can("drivers") ? "/drivers" : undefined}
          loading={loading}
        />
        <KpiCard
          title="Available Drivers"
          value={
            can("drivers") && stats
              ? number(stats.available_drivers)
              : can("drivers")
                ? "—"
                : "Restricted"
          }
          detail="Ready for assignment"
          icon={CarFront}
          accent="slate"
          href={can("drivers") ? "/drivers" : undefined}
          loading={loading}
        />
        <KpiCard
          title="Total Invoices"
          value={
            can("invoices") && stats
              ? number(stats.invoices)
              : can("invoices")
                ? "—"
                : "Restricted"
          }
          detail="Generated invoices"
          icon={ReceiptText}
          accent="rose"
          loading={loading}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#123e91] to-[#1a5dc6] px-3 py-3 text-center text-white shadow-sm">
          <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-white/10" />
          <div className="relative flex items-center justify-center gap-2 text-xs font-medium text-blue-100">
            Total Booking Value <TrendingUp size={19} />
          </div>
          <div className="relative mt-2 text-[26px] font-bold tracking-tight">
            {loading
              ? "…"
              : !canBookings
                ? "Restricted"
                : stats
                  ? money(stats.booking_value)
                  : "—"}
          </div>
          <div className="relative mt-2 border-t border-white/15 pt-2 text-[11px] text-blue-100">
            Total value of non-cancelled bookings
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            Received Payments{" "}
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Wallet size={18} />
            </span>
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {loading
              ? "…"
              : !canPayments
                ? "Restricted"
                : stats
                  ? money(stats.received)
                  : "—"}
          </div>
          <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            Net payments recorded by the system
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-slate-500">
            Pending Collection{" "}
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <IndianRupee size={18} />
            </span>
          </div>
          <div className="mt-2 text-[26px] font-bold tracking-tight text-slate-900">
            {loading
              ? "…"
              : !canPayments
                ? "Restricted"
                : stats
                  ? money(stats.pending_collection)
                  : "—"}
          </div>
          <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            As reported by existing dashboard API
          </p>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.1fr_1.25fr_0.9fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Collection Overview
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Payment collection vs booking value
              </p>
            </div>
            <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Activity size={17} />
            </span>
          </div>
          {loading ? (
            <div className="flex h-40 items-center justify-center text-slate-400">
              <Loader2 size={22} className="animate-spin" />
            </div>
          ) : !canPayments || !canBookings ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Restricted
            </p>
          ) : !stats ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Data unavailable
            </p>
          ) : (
            <div className="mt-7">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold text-slate-900">
                  {Math.round(collectionPct)}%
                </span>
                <span className="text-xs text-slate-500">Collection ratio</span>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600"
                  style={{ width: `${collectionPct}%` }}
                />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
                <div>
                  <p className="text-slate-500">Received</p>
                  <p className="mt-1 font-bold text-emerald-700">
                    {money(stats.received)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Pending</p>
                  <p className="mt-1 font-bold text-amber-700">
                    {money(stats.pending_collection)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
                Totals are sourced from the current API; pending collection may
                include separate expense rules.
              </p>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Recent Booking Activity
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Status distribution from {recent.length} recently returned
                booking{recent.length === 1 ? "" : "s"}
              </p>
            </div>
            <span className="rounded-lg bg-violet-50 p-2 text-violet-600">
              <CalendarCheck2 size={17} />
            </span>
          </div>
          {!canBookings ? (
            <p className="py-12 text-center text-sm text-slate-500">
              Restricted
            </p>
          ) : loading ? (
            <div className="flex h-44 items-center justify-center">
              <Loader2 size={22} className="animate-spin text-slate-400" />
            </div>
          ) : !recent.length ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No recent bookings available
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {statusBreakdown.map((item) => {
                const fill: Record<string, string> = {
                  pending: "bg-amber-400",
                  confirmed: "bg-blue-500",
                  ongoing: "bg-violet-500",
                  completed: "bg-emerald-500",
                  cancelled: "bg-rose-400",
                };
                return (
                  <div
                    key={item.name}
                    className="grid grid-cols-[70px_1fr_22px] items-center gap-3"
                  >
                    <span className="text-[11px] font-medium capitalize text-slate-600">
                      {item.name}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${fill[item.name]}`}
                        style={{ width: `${item.fraction}%` }}
                      />
                    </div>
                    <span className="text-right text-xs font-bold tabular-nums text-slate-600">
                      {item.count}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Quick Access</h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Go straight to your work
              </p>
            </div>
            <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
              <ArrowRight size={17} />
            </span>
          </div>
          <div className="mt-3 space-y-0.5">
            {actions
              .filter((a) => can(a.module))
              .map(({ title, detail, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-blue-50/60"
                >
                  <span className="rounded-lg bg-blue-50 p-2 text-blue-600 group-hover:bg-white">
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold text-slate-800">
                      {title}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {detail}
                    </span>
                  </span>
                  <ArrowRight
                    size={14}
                    className="text-slate-300 group-hover:text-blue-600"
                  />
                </Link>
              ))}
            {!actions.some((a) => can(a.module)) && (
              <p className="py-8 text-center text-sm text-slate-400">
                No modules available
              </p>
            )}
          </div>
        </section>
      </div>

      <DashboardVehicleCalendar />

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Recent Bookings
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Latest booking records from your CRM
            </p>
          </div>
          {canBookings && (
            <Link
              href="/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
            >
              View all bookings <ArrowUpRight size={14} />
            </Link>
          )}
        </div>
        {!canBookings ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Booking access restricted.
          </p>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 p-9 text-sm text-slate-400">
            <Loader2 size={17} className="animate-spin" /> Loading bookings…
          </div>
        ) : !recent.length ? (
          <p className="p-9 text-center text-sm text-slate-500">
            No bookings yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Booking ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Trip Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Deal Amount</th>
                  <th className="px-4 py-3 text-center">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-800">
                      {b.booking_code}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {b.customer_name || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {date(b.start_date)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-[10px] font-semibold capitalize ring-1 ring-inset ${statusClass(b.booking_status || "")}`}
                      >
                        {b.booking_status || "Unknown"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-800">
                      {money(b.total_amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Link
                        href={`/bookings/summary/${b.id}`}
                        className="inline-flex rounded-md border border-slate-200 p-1.5 text-slate-500 hover:border-blue-200 hover:text-blue-600"
                        aria-label={`View booking ${b.booking_code}`}
                      >
                        <ArrowUpRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
        <span>Operations at a glance</span>
        <span className="h-1 w-1 rounded-full bg-slate-300" />
        {can("commissions") && (
          <span>
            Commissions:{" "}
            <strong className="text-slate-700">
              {loading ? "…" : stats ? money(stats.commissions) : "—"}
            </strong>
          </span>
        )}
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
