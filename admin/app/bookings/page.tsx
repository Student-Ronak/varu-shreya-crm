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
  SlidersHorizontal,
  RotateCcw,
  Eye,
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
  driver_id?: number | string | null;
  vehicle_id?: number | string | null;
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

// Net pending as requested: deal - received - expenses.
// This is a net booking balance, not the customer's unpaid invoice balance.
function netPending(booking: Booking) {
  const deal = Number(booking.total_amount ?? 0);
  const received = Number(booking.received_amount ?? 0);
  const expenses = Number(booking.total_expense ?? 0);
  return deal - received - expenses;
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
  const [sortOrder, setSortOrder] = useState("latest");
  const [showFilters, setShowFilters] = useState(false);
  const [driverFilter, setDriverFilter] = useState("all");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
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
          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${statusStyle(code)}`}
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
        className={`max-w-28 rounded-md border border-slate-200 px-1.5 py-1 text-[10px] font-semibold capitalize outline-none focus:border-blue-500 ${statusStyle(code)}`}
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

  // Use the actual booking driver_id/vehicle_id so duplicate names remain distinct.
  // Do not issue extra API calls: the list endpoint already returns b.* and names.
  const driverOptions = useMemo(() => {
    const unique = new Map<string, string>();
    for (const booking of bookings) {
      if (booking.driver_id != null && booking.driver_name) {
        unique.set(String(booking.driver_id), booking.driver_name);
      }
    }
    return [...unique].sort((a, b) => a[1].localeCompare(b[1]));
  }, [bookings]);

  const vehicleOptions = useMemo(() => {
    const unique = new Map<string, string>();
    for (const booking of bookings) {
      if (booking.vehicle_id != null) {
        unique.set(
          String(booking.vehicle_id),
          [booking.vehicle_name, booking.registration_number]
            .filter(Boolean)
            .join(" · ") || `Vehicle #${booking.vehicle_id}`,
        );
      }
    }
    return [...unique].sort((a, b) => a[1].localeCompare(b[1]));
  }, [bookings]);

  // Interpret MySQL DATETIME as the literal trip date, not as a UTC timestamp.
  function tripDate(booking: Booking) {
    const raw = booking.pickup_datetime || booking.start_date || "";
    return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : "";
  }

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== "all" ||
    driverFilter !== "all" ||
    vehicleFilter !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setDriverFilter("all");
    setVehicleFilter("all");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  const filteredBookings = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return bookings.filter((booking) => {
      const status = String(booking.booking_status || "pending").toLowerCase();
      const date = tripDate(booking);
      const matchesStatus = statusFilter === "all" || status === statusFilter;
      const matchesDriver =
        driverFilter === "all" || String(booking.driver_id ?? "") === driverFilter;
      const matchesVehicle =
        vehicleFilter === "all" || String(booking.vehicle_id ?? "") === vehicleFilter;
      const matchesDate =
        (!dateFrom || (date !== "" && date >= dateFrom)) &&
        (!dateTo || (date !== "" && date <= dateTo));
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
          String(field ?? "").toLowerCase().includes(needle),
        );
      return (
        matchesStatus &&
        matchesDriver &&
        matchesVehicle &&
        matchesDate &&
        matchesSearch
      );
    });
  }, [bookings, search, statusFilter, driverFilter, vehicleFilter, dateFrom, dateTo]);

  const sortedBookings = useMemo(() => {
    const copy = [...filteredBookings];
    if (sortOrder === "oldest") return copy.sort((a, b) => a.id - b.id);
    if (sortOrder === "date_asc") return copy.sort((a, b) => tripDate(a).localeCompare(tripDate(b)));
    if (sortOrder === "date_desc") return copy.sort((a, b) => tripDate(b).localeCompare(tripDate(a)));
    if (sortOrder === "amount_high") return copy.sort((a, b) => Number(b.total_amount || 0) - Number(a.total_amount || 0));
    return copy.sort((a, b) => b.id - a.id);
  }, [filteredBookings, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(sortedBookings.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const rows = sortedBookings.slice(startIndex, startIndex + PAGE_SIZE);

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
    const buttonClass = "inline-flex h-7 items-center justify-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700";
    return (
      <div className={`flex items-center gap-1 ${mobile ? "flex-wrap" : "whitespace-nowrap"}`}>
        <Link href={`/bookings/summary/${booking.id}`} title="Booking summary" className="inline-flex h-7 items-center gap-1 rounded border border-indigo-200 bg-indigo-50 px-2 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100">
          <Eye size={12} /> Summary
        </Link>
        {canEdit && <Link href={`/bookings/edit/${booking.id}`} title="Edit booking" aria-label="Edit booking" className={buttonClass}>
          <Pencil size={13} /> <span className="sr-only">Edit</span>
        </Link>}
        {canEdit && <button type="button" title="Add expense" aria-label="Add expense" onClick={() => void openExpense(booking)} className={buttonClass}>
          <Plus size={13} /> <span className="sr-only">Add expense</span>
        </button>}
        <button type="button" title="View expenses" aria-label="View expenses" onClick={() => void openExpenseList(booking)} className={buttonClass}>
          <ReceiptText size={13} /> <span className="sr-only">View expenses</span>
        </button>
      </div>
    );
  }

  const views = [
    { key: "all", label: "All Bookings" },
    { key: "pending", label: "Pending" },
    { key: "confirmed", label: "Confirmed" },
    { key: "ongoing", label: "Ongoing" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Bookings</h1>
          <p className="mt-0.5 text-xs text-slate-500">Manage every trip from one workspace</p>
        </div>
        {canAdd && <Link href="/bookings/add" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"><Plus size={15} /> New Booking</Link>}
      </div>

      <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Spreadsheet-style view tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/40 px-3 pt-2">
          {views.map((view) => {
            const count = view.key === "all" ? bookings.length : bookings.filter((b) => String(b.booking_status || "pending").toLowerCase() === view.key).length;
            return <button key={view.key} type="button" onClick={() => { setStatusFilter(view.key); setPage(1); }} className={`flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-md border-b-2 px-3 text-xs font-semibold transition-colors ${statusFilter === view.key ? "border-indigo-600 bg-white text-indigo-700" : "border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800"}`}>
              {view.label} <span className={`rounded px-1.5 py-0.5 text-[10px] ${statusFilter === view.key ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>{count}</span>
            </button>;
          })}
        </div>

        {/* Table controls in a single horizontal CRM toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-3 py-2.5">
          <div className="relative min-w-[200px] flex-1">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" aria-label="Search bookings" placeholder="Search booking, customer, route..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-2.5 text-xs outline-none focus:border-indigo-500" />
          </div>
          <button type="button" onClick={() => setShowFilters((x) => !x)} className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium ${showFilters || hasFilters ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
            <SlidersHorizontal size={14} /> Filter {hasFilters ? "•" : ""}
          </button>
          <select aria-label="Sort bookings" value={sortOrder} onChange={(e) => { setSortOrder(e.target.value); setPage(1); }} className="h-8 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600">
            <option value="latest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="date_desc">Trip date ↓</option>
            <option value="date_asc">Trip date ↑</option>
            <option value="amount_high">Highest deal</option>
          </select>
          {hasFilters && <button type="button" onClick={clearFilters} className="inline-flex h-8 items-center gap-1 text-xs text-slate-500 hover:text-slate-900"><RotateCcw size={13} /> Clear</button>}
          <span className="hidden text-[11px] text-slate-400 sm:inline">{filteredBookings.length} records</span>
          <button type="button" title="Refresh" aria-label="Refresh bookings" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button>
        </div>
        {showFilters && <div className="grid gap-2 border-b border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          <select aria-label="Filter by booking status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="all">All Statuses</option><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>
          <select aria-label="Filter by driver" value={driverFilter} onChange={(e) => { setDriverFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="all">All Drivers</option>{driverOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <select aria-label="Filter by vehicle" value={vehicleFilter} onChange={(e) => { setVehicleFilter(e.target.value); setPage(1); }} className="h-9 rounded-md border border-slate-200 bg-white px-2 text-xs"><option value="all">All Vehicles</option>{vehicleOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <label className="flex items-center gap-1 text-[11px] text-slate-500"><span className="shrink-0">From</span><input type="date" aria-label="Trip Date From" value={dateFrom} max={dateTo || undefined} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} className="h-9 min-w-0 w-full rounded-md border border-slate-200 bg-white px-1.5 text-xs" /></label>
          <label className="flex items-center gap-1 text-[11px] text-slate-500"><span className="shrink-0">To</span><input type="date" aria-label="Trip Date To" value={dateTo} min={dateFrom || undefined} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} className="h-9 min-w-0 w-full rounded-md border border-slate-200 bg-white px-1.5 text-xs" /></label>
        </div>}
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
                    <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
                      <div>
                        <p className="text-slate-500">Deal Amount</p>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                          {formatMoney(booking.total_amount)}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Pending Amount</p>
                        <p className="mt-1 text-sm font-semibold text-amber-700">
                          {formatMoney(netPending(booking))}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-600">
                          Received {formatMoney(booking.received_amount)}
                        </p>
                        <button
                          type="button"
                          onClick={() => void openExpenseList(booking)}
                          className="mt-1 block text-left text-[11px] text-teal-700 underline underline-offset-2"
                        >
                          Expenses {formatMoney(booking.total_expense)}
                        </button>
                      </div>
                    </div>
                    {renderActions(booking, true)}
                  </article>
                );
              })}
            </div>

            {/* Desktop spreadsheet table: small rows, subtle column lines, compact actions. */}
            <div className="hidden w-full overflow-x-auto lg:block">
              <table className="w-full min-w-[1000px] table-fixed border-collapse text-left">
                <colgroup>
                  <col style={{width:"4%"}} />
                  <col style={{width:"17%"}} />
                  <col style={{width:"13%"}} />
                  <col style={{width:"12%"}} />
                  <col style={{width:"16%"}} />
                  <col style={{width:"10%"}} />
                  <col style={{width:"10%"}} />
                  <col style={{width:"18%"}} />
                </colgroup>
                <thead className="bg-slate-50">
                  <tr>{["#", "Booking / Date", "Customer", "Route", "Vehicle / Driver", "Deal / Due", "Status", "Actions"].map((heading) => <th key={heading} className="border-b border-r border-slate-200 px-2.5 py-2 text-[10px] font-bold uppercase tracking-wide text-slate-500 last:border-r-0">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.map((booking, index) => <tr key={booking.id} className="group border-b border-slate-100 hover:bg-indigo-50/40 last:border-b-0">
                    <td className="border-r border-slate-100 px-2.5 py-2 text-[11px] tabular-nums text-slate-400">{startIndex + index + 1}</td>
                    <td className="border-r border-slate-100 px-2.5 py-2"><Link href={`/bookings/summary/${booking.id}`} className="block truncate text-[11px] font-semibold text-indigo-700 hover:underline" title={booking.booking_code || ""}>{booking.booking_code || booking.booking_number || `#${booking.id}`}</Link><p className="mt-0.5 text-[10px] text-slate-500">{formatDate(booking.pickup_datetime || booking.start_date)}</p></td>
                    <td className="border-r border-slate-100 px-2.5 py-2"><p className="truncate text-[11px] font-semibold text-slate-800" title={booking.customer_name || ""}>{booking.customer_name || "—"}</p><p className="mt-0.5 text-[10px] text-slate-400">{booking.customer_phone || "—"}</p></td>
                    <td className="border-r border-slate-100 px-2.5 py-2 text-[11px] text-slate-700"><p className="line-clamp-2 leading-4">{booking.pickup_location || "—"} <span className="text-indigo-400">→</span> {booking.drop_location || "—"}</p></td>
                    <td className="border-r border-slate-100 px-2.5 py-2"><p className="truncate text-[11px] text-slate-800">{booking.vehicle_name || "Unassigned"}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">{booking.driver_name || "No driver"}</p></td>
                    <td className="border-r border-slate-100 px-2.5 py-2"><p className="text-[11px] font-semibold tabular-nums text-slate-800">{formatMoney(booking.total_amount)}</p><p className="mt-0.5 text-[10px] tabular-nums text-amber-700">Due {formatMoney(netPending(booking))}</p><p className="mt-0.5 text-[10px] tabular-nums text-teal-700">Expenses {formatMoney(booking.total_expense)}</p></td>
                    <td className="border-r border-slate-100 px-2.5 py-2">{statusControl(booking)}</td>
                    <td className="px-2 py-2">{renderActions(booking)}</td>
                  </tr>)}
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
