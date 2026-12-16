"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Plus,
  Search,
  RefreshCw,
  Pencil,
  CalendarDays,
  MapPin,
  CarFront,
  UserRound,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Loader2,
  ClipboardList,
  ReceiptText,
  X,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Booking = {
  id: number;
  booking_code?: string | null;
  booking_number?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  start_date?: string | null;
  pickup_datetime?: string | null;
  pickup_location?: string | null;
  drop_location?: string | null;
  driver_name?: string | null;
  vehicle_name?: string | null;
  registration_number?: string | null;
  total_amount?: string | number | null;
  received_amount?: string | number | null;
  pending_amount?: string | number | null;
  total_expense?: string | number | null;
  expense_count?: number | null;
  booking_status?: string | null;
  status_name?: string | null;
};

type BookingListResponse = {
  success: boolean;
  message?: string;
  bookings: Booking[];
};

type BookingStatusOption = { id: number; name: string; code: string };
type Charge = { id: number; name: string };
type ExpenseRecord = {
  id: number;
  charge_name: string;
  driver_name?: string | null;
  amount: number | string;
  description?: string | null;
  expense_date?: string | null;
};
type ExpensesResponse = {
  success: boolean;
  message?: string;
  expenses: ExpenseRecord[];
  total_expense: number | string;
  expense_count: number;
};

type ChargesResponse = {
  success: boolean;
  message?: string;
  charges: Charge[];
};

const PAGE_SIZE = 10;
const inputClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

function formatMoney(value: string | number | null | undefined) {
  const parsed = Number(value ?? 0);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(parsed) ? parsed : 0);
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusStyle(value: string) {
  switch (value.toLowerCase()) {
    case "confirmed":
      return "bg-blue-50 text-blue-700 ring-blue-200";
    case "ongoing":
      return "bg-violet-50 text-violet-700 ring-violet-200";
    case "completed":
      return "bg-emerald-50 text-emerald-700 ring-emerald-200";
    case "cancelled":
      return "bg-red-50 text-red-700 ring-red-200";
    default:
      return "bg-amber-50 text-amber-700 ring-amber-200";
  }
}

function BookingListContent() {
  const { can } = useAuth();
  const pathname = usePathname();
  const canView = can("bookings", "can_view");
  const canAdd = can("bookings", "can_add");
  const canEdit = can("bookings", "can_edit");

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingStatuses, setBookingStatuses] = useState<BookingStatusOption[]>(
    [],
  );
  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState("");

  const [expenseBooking, setExpenseBooking] = useState<Booking | null>(null);
  const [expenseListBooking, setExpenseListBooking] = useState<Booking | null>(
    null,
  );
  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>([]);
  const [expenseListTotal, setExpenseListTotal] = useState(0);
  const [expenseListLoading, setExpenseListLoading] = useState(false);
  const [expenseListError, setExpenseListError] = useState("");
  const [charges, setCharges] = useState<Charge[]>([]);
  const [chargesLoading, setChargesLoading] = useState(false);
  const [expenseError, setExpenseError] = useState("");
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [chargeId, setChargeId] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseNotes, setExpenseNotes] = useState("");

  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    async function loadBookings() {
      try {
        setLoading(true);
        setError("");
        const response = await api<BookingListResponse>("/api/bookings", {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.success === false || !Array.isArray(response.bookings)) {
          throw new Error(response.message || "Unable to load bookings.");
        }
        setBookings(response.bookings);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error ? err.message : "Unable to load bookings.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadBookings();
    return () => controller.abort();
  }, [canView, refreshKey]);

  // If Next.js retains the list component between navigations, the original
  // mount-only effect will not run again. Consume the successful-save signal.
  useEffect(() => {
    if (!canView || pathname !== "/bookings") return;

    const refreshIfUpdated = () => {
      const updated = sessionStorage.getItem("varu:bookings:updated");
      if (updated) {
        sessionStorage.removeItem("varu:bookings:updated");
        setRefreshKey((key) => key + 1);
      }
    };

    const refreshOnVisible = () => {
      if (document.visibilityState === "visible") {
        refreshIfUpdated();
      }
    };

    refreshIfUpdated();
    window.addEventListener("focus", refreshIfUpdated);
    window.addEventListener("pageshow", refreshIfUpdated);
    document.addEventListener("visibilitychange", refreshOnVisible);

    return () => {
      window.removeEventListener("focus", refreshIfUpdated);
      window.removeEventListener("pageshow", refreshIfUpdated);
      document.removeEventListener("visibilitychange", refreshOnVisible);
    };
  }, [canView, pathname]);

  useEffect(() => {
    if (!canView) return;
    let active = true;
    void api<{ success: boolean; statuses: BookingStatusOption[] }>(
      "/api/bookings/statuses",
    )
      .then((response) => {
        if (active && response.success && Array.isArray(response.statuses))
          setBookingStatuses(response.statuses);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : "Unable to load statuses.",
          );
      });
    return () => {
      active = false;
    };
  }, [canView]);

  const statusTransitions: Record<string, string[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["ongoing", "cancelled"],
    ongoing: ["completed"],
    completed: [],
    cancelled: [],
  };

  async function changeBookingStatus(booking: Booking, newStatus: string) {
    if (!canEdit || statusUpdatingId !== null) return;
    const previous = String(booking.booking_status || "pending").toLowerCase();
    if (newStatus === previous) return;
    if (!(statusTransitions[previous] || []).includes(newStatus)) {
      setError(`Cannot change status from ${previous} to ${newStatus}.`);
      return;
    }
    if (
      !window.confirm(
        `Change booking ${booking.booking_code || booking.id} to ${newStatus}?`,
      )
    )
      return;
    try {
      setStatusUpdatingId(booking.id);
      setError("");
      const response = await api<{
        success: boolean;
        message?: string;
        booking_status: string;
        status_id: number;
      }>(`/api/bookings/${booking.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status_code: newStatus }),
      });
      if (!response.success)
        throw new Error(response.message || "Could not update booking status.");
      setBookings((prev) =>
        prev.map((item) =>
          item.id === booking.id
            ? {
                ...item,
                booking_status: response.booking_status,
                status_name:
                  bookingStatuses.find(
                    (x) => x.code === response.booking_status,
                  )?.name || response.booking_status,
              }
            : item,
        ),
      );
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update booking status.",
      );
    } finally {
      setStatusUpdatingId(null);
    }
  }

  function statusControl(booking: Booking) {
    const code = String(booking.booking_status || "pending").toLowerCase();
    const allowed = statusTransitions[code] || [];
    if (!canEdit || allowed.length === 0 || bookingStatuses.length === 0) {
      return (
        <span
          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${statusStyle(code)}`}
        >
          {bookingStatuses.find((x) => x.code === code)?.name || code}
        </span>
      );
    }
    return (
      <select
        aria-label={`Update status for booking ${booking.booking_code || booking.id}`}
        value={code}
        disabled={statusUpdatingId !== null}
        onChange={(event) =>
          void changeBookingStatus(booking, event.target.value)
        }
        className={`max-w-36 rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold capitalize outline-none focus:border-blue-500 ${statusStyle(code)}`}
      >
        <option value={code}>
          {bookingStatuses.find((x) => x.code === code)?.name || code}
        </option>
        {bookingStatuses
          .filter((x) => allowed.includes(x.code))
          .map((x) => (
            <option key={x.id} value={x.code}>
              {x.name}
            </option>
          ))}
      </select>
    );
  }

  const filteredBookings = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const status = String(
        booking.status_name || booking.booking_status || "pending",
      ).toLowerCase();
      const matchesStatus = statusFilter === "all" || status === statusFilter;
      const matchesSearch =
        !needle ||
        [
          booking.booking_code,
          booking.booking_number,
          booking.customer_name,
          booking.customer_phone,
          booking.pickup_location,
          booking.drop_location,
          booking.driver_name,
          booking.vehicle_name,
          booking.registration_number,
        ].some((field) =>
          String(field ?? "")
            .toLowerCase()
            .includes(needle),
        );
      return matchesStatus && matchesSearch;
    });
  }, [bookings, search, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const rows = filteredBookings.slice(startIndex, startIndex + PAGE_SIZE);

  async function openExpense(booking: Booking) {
    setExpenseBooking(booking);
    setExpenseError("");
    setCharges([]);
    setChargeId("");
    setExpenseAmount("");
    setExpenseNotes("");
    // Local date; not a fixed date from the demo data.
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    setExpenseDate(local.toISOString().slice(0, 10));
    setChargesLoading(true);
    try {
      const response = await api<ChargesResponse>("/api/charges");
      if (response.success === false || !Array.isArray(response.charges)) {
        throw new Error(
          response.message || "Unable to load expense categories.",
        );
      }
      setCharges(response.charges);
    } catch (err) {
      setExpenseError(
        (err instanceof Error ? err.message : "Category API unavailable") +
          ". Configure GET /api/charges before saving expenses.",
      );
    } finally {
      setChargesLoading(false);
    }
  }

  async function openExpenseList(booking: Booking) {
    setExpenseListBooking(booking);
    setExpenseRecords([]);
    setExpenseListError("");
    setExpenseListTotal(0);
    setExpenseListLoading(true);
    try {
      const response = await api<ExpensesResponse>(
        `/api/expenses?booking_id=${booking.id}`,
      );
      if (response.success === false || !Array.isArray(response.expenses)) {
        throw new Error(response.message || "Unable to load expenses.");
      }
      setExpenseRecords(response.expenses);
      setExpenseListTotal(Number(response.total_expense) || 0);
    } catch (err) {
      setExpenseListError(
        err instanceof Error ? err.message : "Unable to load expense list.",
      );
    } finally {
      setExpenseListLoading(false);
    }
  }

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!expenseBooking || expenseSaving || charges.length === 0) return;
    const amount = Number(expenseAmount);
    if (!chargeId || !Number.isFinite(amount) || amount <= 0 || !expenseDate) {
      setExpenseError("Select category, date, and enter a valid amount.");
      return;
    }
    setExpenseSaving(true);
    setExpenseError("");
    try {
      const response = await api<{ success: boolean; message?: string }>(
        "/api/expenses",
        {
          method: "POST",
          body: JSON.stringify({
            booking_id: expenseBooking.id,
            charge_id: Number(chargeId),
            amount,
            expense_date: expenseDate,
            notes: expenseNotes.trim() || null,
          }),
        },
      );
      if (response.success === false) {
        throw new Error(response.message || "Unable to save expense.");
      }
      setExpenseBooking(null);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setExpenseError(
        err instanceof Error ? err.message : "Unable to save expense.",
      );
    } finally {
      setExpenseSaving(false);
    }
  }

  function renderActions(booking: Booking, mobile = false) {
    return (
      <div
        className={
          mobile ? "grid grid-cols-3 gap-2" : "flex items-center gap-1.5"
        }
      >
        {canEdit && (
          <Link
            href={`/bookings/edit/${booking.id}`}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Pencil size={14} /> Edit
          </Link>
        )}
        {canEdit && (
          <button
            type="button"
            onClick={() => void openExpense(booking)}
            className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2 text-xs font-semibold text-teal-700 hover:bg-teal-100"
          >
            <Plus size={14} /> Expense
          </button>
        )}
        <button
          type="button"
          onClick={() => void openExpenseList(booking)}
          className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ReceiptText size={14} /> View
        </button>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Bookings
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Manage trips, payments and expenses.
          </p>
        </div>
        {canAdd && (
          <Link
            href="/bookings/add"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 sm:px-5"
          >
            <Plus size={17} /> Add Booking
          </Link>
        )}
      </div>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm sm:rounded-2xl">
        <div className="space-y-3 border-b border-slate-100 p-3 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0 sm:px-6 sm:py-5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
              Booking List
            </h2>
            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {bookings.length}
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none lg:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Search booking or customer"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-2 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <select
              aria-label="Filter booking status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 max-w-27 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none sm:max-w-none sm:text-sm"
            >
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              title="Refresh"
              aria-label="Refresh bookings"
              disabled={loading}
              onClick={() => setRefreshKey((key) => key + 1)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="m-3 flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {!canView ? (
          <p className="p-8 text-center text-sm text-red-600">
            Booking access denied.
          </p>
        ) : loading ? (
          <div className="flex min-h-44 items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            Loading bookings...
          </div>
        ) : error ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Unable to display booking records.
          </p>
        ) : rows.length === 0 ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-slate-500">
            <ClipboardList size={28} />
            No matching bookings
          </div>
        ) : (
          <>
            {/* MOBILE: cards avoid the horizontal table scrollbar. */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {rows.map((booking) => {
                const code =
                  booking.booking_code ||
                  booking.booking_number ||
                  `#${booking.id}`;
                return (
                  <article key={booking.id} className="space-y-3 p-3 sm:p-4">
                    <div className="flex min-w-0 items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-all text-sm font-bold text-slate-900">
                          {code}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(
                            booking.pickup_datetime || booking.start_date,
                          )}
                        </p>
                      </div>
                      {statusControl(booking)}
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-slate-400">Customer</p>
                        <p className="break-words font-semibold text-slate-800">
                          {booking.customer_name || "—"}
                        </p>
                        {booking.customer_phone && (
                          <a
                            href={`tel:${booking.customer_phone}`}
                            className="text-xs text-blue-600"
                          >
                            {booking.customer_phone}
                          </a>
                        )}
                      </div>
                      <div className="min-w-0 text-right">
                        <p className="mb-1 text-xs text-slate-400">
                          Deal Amount
                        </p>
                        <p className="font-bold text-slate-900">
                          {formatMoney(booking.total_amount)}
                        </p>
                      </div>
                      <div className="col-span-2 flex items-start gap-2">
                        <MapPin
                          size={15}
                          className="mt-0.5 shrink-0 text-blue-500"
                        />
                        <p className="min-w-0 break-words text-slate-700">
                          {booking.pickup_location || "—"} →{" "}
                          {booking.drop_location || "—"}
                        </p>
                      </div>
                      <div className="col-span-2 flex items-start gap-2 text-xs text-slate-600">
                        <CarFront
                          size={15}
                          className="shrink-0 text-slate-400"
                        />
                        <span className="break-words">
                          {booking.vehicle_name || "Vehicle not assigned"} ·{" "}
                          {booking.driver_name || "Driver not assigned"}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 p-3 text-xs sm:grid-cols-3">
                      <div>
                        <p className="text-slate-500">Received</p>
                        <p className="mt-1 font-semibold text-slate-800">
                          {formatMoney(booking.received_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Customer Pending</p>
                        <p className="mt-1 font-bold text-amber-700">
                          {formatMoney(booking.pending_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Total Expenses</p>
                        <button
                          type="button"
                          onClick={() => void openExpenseList(booking)}
                          className="mt-1 font-bold text-teal-700 underline underline-offset-2"
                        >
                          {formatMoney(booking.total_expense)}
                        </button>
                      </div>
                    </div>
                    {renderActions(booking, true)}
                  </article>
                );
              })}
            </div>

            {/* DESKTOP: full data table remains available. */}
            <div className="hidden max-w-full overflow-x-auto lg:block">
              <table className="w-full min-w-270 border-collapse text-left">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    {[
                      "#",
                      "Booking",
                      "Customer",
                      "Trip Date",
                      "Route",
                      "Vehicle / Driver",
                      "Deal",
                      "Pending",
                      "Expenses",
                      "Status",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((booking, index) => {
                    return (
                      <tr key={booking.id} className="hover:bg-blue-50/40">
                        <td className="px-4 py-4 text-sm text-slate-500">
                          {startIndex + index + 1}
                        </td>
                        <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                          {booking.booking_code ||
                            booking.booking_number ||
                            `#${booking.id}`}
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex items-start gap-2">
                            <UserRound
                              size={16}
                              className="mt-0.5 shrink-0 text-slate-400"
                            />
                            <div>
                              <p className="font-semibold text-slate-800">
                                {booking.customer_name || "—"}
                              </p>
                              <p className="text-xs text-slate-500">
                                {booking.customer_phone || "—"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays size={15} />
                            {formatDate(
                              booking.pickup_datetime || booking.start_date,
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          <span className="inline-flex items-start gap-1">
                            <MapPin
                              size={15}
                              className="shrink-0 text-blue-500"
                            />
                            {booking.pickup_location || "—"} →{" "}
                            {booking.drop_location || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          <p className="font-medium">
                            {booking.vehicle_name || "Not assigned"}
                          </p>
                          <p className="text-xs text-slate-400">
                            {booking.driver_name || "No driver"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-800">
                          {formatMoney(booking.total_amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-amber-700">
                          {formatMoney(booking.pending_amount)}
                          <p className="mt-1 text-[11px] font-normal text-slate-500">
                            Received {formatMoney(booking.received_amount)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          <button
                            type="button"
                            onClick={() => void openExpenseList(booking)}
                            className="text-sm font-semibold text-teal-700 underline underline-offset-2"
                          >
                            {formatMoney(booking.total_expense)}
                          </button>
                        </td>
                        <td className="px-4 py-4">{statusControl(booking)}</td>
                        <td className="px-4 py-4">{renderActions(booking)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {canView && !loading && !error && filteredBookings.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-3 text-xs text-slate-500 sm:px-6 sm:py-4 sm:text-sm">
            <span>
              Showing {startIndex + 1}–
              {Math.min(startIndex + PAGE_SIZE, filteredBookings.length)} of{" "}
              {filteredBookings.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronLeft size={17} />
              </button>
              <span>
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* EXPENSE LIST: fetched live for the selected booking. */}
      {expenseListBooking && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-list-heading"
            className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-xl sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4">
              <div className="min-w-0">
                <h2
                  id="expense-list-heading"
                  className="text-lg font-bold text-slate-900"
                >
                  Booking Expenses
                </h2>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {expenseListBooking.booking_code ||
                    `#${expenseListBooking.id}`}{" "}
                  · {expenseListBooking.customer_name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close expense list"
                onClick={() => setExpenseListBooking(null)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {expenseListLoading ? (
                <p className="flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 size={18} className="animate-spin" />
                  Loading expenses...
                </p>
              ) : expenseListError ? (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {expenseListError}
                </p>
              ) : expenseRecords.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No expenses recorded for this booking.
                </p>
              ) : (
                expenseRecords.map((expense) => (
                  <div
                    key={expense.id}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800">
                          {expense.charge_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDate(expense.expense_date)}
                          {expense.driver_name
                            ? ` · ${expense.driver_name}`
                            : ""}
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-slate-900">
                        {formatMoney(expense.amount)}
                      </span>
                    </div>
                    {expense.description && (
                      <p className="mt-2 break-words text-sm text-slate-600">
                        {expense.description}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 p-4">
              <span className="text-sm font-semibold text-slate-600">
                Total Expense ({expenseRecords.length})
              </span>
              <span className="text-lg font-bold text-teal-700">
                {expenseListLoading || expenseListError
                  ? "—"
                  : formatMoney(expenseListTotal)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* EXPENSE MODAL: Requires GET /api/charges and POST /api/expenses on backend. */}
      {expenseBooking && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="expense-heading"
            className="flex max-h-[95dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
              <div>
                <h2
                  id="expense-heading"
                  className="flex items-center gap-2 text-lg font-bold text-slate-900"
                >
                  <ReceiptText size={19} /> Add Expense
                </h2>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {expenseBooking.booking_code ||
                    `Booking #${expenseBooking.id}`}{" "}
                  · {expenseBooking.customer_name}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close expense modal"
                onClick={() => setExpenseBooking(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            <form
              onSubmit={submitExpense}
              className="space-y-4 overflow-y-auto p-4 sm:p-5"
            >
              {expenseError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {expenseError}
                </p>
              )}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Category *
                </label>
                <select
                  className={inputClass}
                  required
                  value={chargeId}
                  onChange={(e) => setChargeId(e.target.value)}
                  disabled={chargesLoading || charges.length === 0}
                >
                  <option value="">
                    {chargesLoading
                      ? "Loading categories..."
                      : "Select category"}
                  </option>
                  {charges.map((charge) => (
                    <option key={charge.id} value={charge.id}>
                      {charge.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Amount (₹) *
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className={inputClass}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Expense Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={expenseNotes}
                  onChange={(e) => setExpenseNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                  placeholder="Expense details"
                />
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setExpenseBooking(null)}
                  className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    expenseSaving || chargesLoading || charges.length === 0
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {expenseSaving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}
                  Save Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BookingsPage() {
  return (
    <AdminShell>
      <BookingListContent />
    </AdminShell>
  );
}
