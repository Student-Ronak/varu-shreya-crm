"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CarFront,
  FileText,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  ReceiptText,
  UserRound,
  Wallet,
  X,
  AlertCircle,
  Printer,
  ShieldCheck,
  Users,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

type MoneyValue = string | number | null | undefined;
type Booking = {
  id: number;
  booking_code?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  pickup_location?: string | null;
  drop_location?: string | null;
  pickup_datetime?: string | null;
  drop_datetime?: string | null;
  start_date?: string | null;
  vehicle_name?: string | null;
  registration_number?: string | null;
  driver_name?: string | null;
  notes?: string | null;
  passenger_count?: number | null;
  booking_status?: string | null;
  total_amount?: MoneyValue;
  received_amount?: MoneyValue;
  total_expense?: MoneyValue;
  trip_type?: string | null;
  driver_id?: number | null;
  vehicle_id?: number | null;
};
type Payment = {
  id: number;
  booking_id: number;
  amount: MoneyValue;
  payment_type?: string | null;
  payment_method?: string | null;
  payment_date?: string | null;
  status?: string | null;
  transaction_reference?: string | null;
  notes?: string | null;
};
type Receipt = {
  id: number;
  receipt_no: string;
  payment_id: number;
  amount_snapshot: MoneyValue;
  receipt_date?: string | null;
};
type Expense = {
  id: number;
  amount: MoneyValue;
  charge_name?: string | null;
  driver_name?: string | null;
  description?: string | null;
  expense_date?: string | null;
  expense_image_url?: string | null;
};
// The separate admin-only settlement API is added in the next backend step.
// Never substitute customer payments for driver-held cash.
type DriverSettlement = {
  driver_name?: string | null;
  from_client: number;
  from_agency: number;
  returned_to_agency: number;
  driver_paid_expenses: number;
  cash_with_driver: number | null;
  entries?: Array<{
    id: number;
    kind: string;
    source?: string | null;
    amount: number;
    date?: string | null;
    remarks?: string | null;
  }>;
};

const currency = (amount: MoneyValue) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
const asNumber = (n: MoneyValue) => Number(n ?? 0) || 0;
function dateText(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}
function Section({
  title,
  children,
  subtitle,
}: {
  title: string;
  children: ReactNode;
  subtitle?: string;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-xs leading-5 text-slate-500">{subtitle}</p>
        )}
      </div>
      {children}
    </section>
  );
}
function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof MapPin;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
      <Icon size={18} className="mt-0.5 shrink-0 text-blue-600" />
      <div className="min-w-0">
        <div className="text-xs text-slate-500">{label}</div>
        <div className="mt-0.5 break-words text-sm font-medium text-slate-900">
          {value || "—"}
        </div>
      </div>
    </div>
  );
}

function ExpenseImage({ path }: { path: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!/^\/api\/expenses\/\d+\/image$/.test(path)) return;
    const controller = new AbortController();
    let objectUrl: string | null = null;
    (async () => {
      try {
        const base =
          process.env.NODE_ENV === "production"
            ? "/backend-api"
            : process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
        const res = await fetch(`${base}${path}`, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Image unavailable");
        const blob = await res.blob();
        if (!blob.type.startsWith("image/")) throw new Error("Not an image");
        objectUrl = URL.createObjectURL(blob);
        if (!controller.signal.aborted) setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    })();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);
  if (failed)
    return <span className="text-xs text-amber-700">Image unavailable</span>;
  if (!url)
    return <span className="text-xs text-slate-400">Loading image…</span>;
  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="mt-2 overflow-hidden rounded-lg border border-slate-200 text-left"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Expense receipt"
          className="h-20 w-24 object-cover"
        />
        <span className="block p-1 text-center text-[11px] text-blue-700">
          View image
        </span>
      </button>
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expense receipt preview"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/90 p-5"
        >
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Close preview"
            className="absolute right-5 top-5 rounded-full bg-white p-2 text-slate-900"
          >
            <X size={20} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt="Expense receipt enlarged"
            className="max-h-[85dvh] max-w-full object-contain"
          />
        </div>
      )}
    </>
  );
}

function BookingSummaryContent() {
  const params = useParams<{ id: string }>();
  const bookingId = Number(params.id);
  const validId = Number.isSafeInteger(bookingId) && bookingId > 0;
  const { can } = useAuth();
  const canView = can("bookings", "can_view");
  const canViewPayments = can("payments", "can_view");
  const canEditBooking = can("bookings", "can_edit");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");
  const [markCompleted, setMarkCompleted] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [settlement, setSettlement] = useState<DriverSettlement | null>(null);
  const [settlementError, setSettlementError] = useState("");
  const [financialError, setFinancialError] = useState("");
  const [expenseError, setExpenseError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (!validId || !canView) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError("");
    const read = async () => {
      try {
        const result = await api<{ success: boolean; booking: Booking }>(
          `/api/bookings/${bookingId}`,
        );
        if (!result.success || !result.booking)
          throw new Error("Booking not found");
        if (active) setBooking(result.booking);
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Unable to load booking");
      } finally {
        if (active) setLoading(false);
      }
      const [ex, pay, rc, dr] = await Promise.allSettled([
        api<{ success: boolean; expenses: Expense[] }>(
          `/api/expenses?booking_id=${bookingId}`,
        ),
        canViewPayments
          ? api<{ success: boolean; payments: Payment[] }>(
              `/api/payments?booking_id=${bookingId}`,
            )
          : Promise.resolve(null),
        canViewPayments
          ? api<{ success: boolean; receipts: Receipt[] }>(
              `/api/receipts?booking_id=${bookingId}`,
            )
          : Promise.resolve(null),
        api<{ success: boolean; settlement: DriverSettlement }>(
          `/api/bookings/${bookingId}/driver-settlement`,
        ),
      ]);
      if (!active) return;
      if (ex.status === "fulfilled" && ex.value.success) {
        setExpenses(ex.value.expenses || []);
        setExpenseError("");
      } else {
        setExpenses(null);
        setExpenseError(
          ex.status === "rejected"
            ? String(ex.reason?.message || "Expenses unavailable")
            : "Expenses unavailable",
        );
      }
      if (!canViewPayments) {
        setPayments(null);
        setReceipts(null);
        setFinancialError("Payment viewing permission required.");
      } else {
        if (pay.status === "fulfilled" && pay.value?.success) {
          setPayments(pay.value.payments || []);
          setFinancialError("");
        } else {
          setPayments(null);
          setFinancialError("Payment history unavailable.");
        }
        if (rc.status === "fulfilled" && rc.value?.success)
          setReceipts(rc.value.receipts || []);
        else setReceipts(null);
      }
      if (
        dr.status === "fulfilled" &&
        dr.value.success &&
        dr.value.settlement
      ) {
        setSettlement(dr.value.settlement);
        setSettlementError("");
      } else {
        setSettlement(null);
        setSettlementError(
          "Driver settlement details are not available from the admin API yet.",
        );
      }
    };
    void read();
    return () => {
      active = false;
    };
  }, [bookingId, validId, canView, canViewPayments, refresh]);

  const figures = useMemo(() => {
    if (!booking) return null;
    const deal = asNumber(booking.total_amount);
    const received = asNumber(booking.received_amount);
    const expense = expenses
      ? expenses.reduce((sum, e) => sum + asNumber(e.amount), 0)
      : null;
    return {
      deal,
      received,
      expense,
      clientDue: Math.max(0, deal - received),
      netBalance: expense === null ? null : deal - received - expense,
    };
  }, [booking, expenses]);
  // Requested operational balance: subtract recorded trip expenses from client pending.
  // Only count expenses once; direct client-paid expenses must not also be in tbl_payment.
  // Display the driver collection separately to avoid quietly treating it as an
  // official payment; a duplicated tbl_payment record must be reconciled.
  const clientFinancials = useMemo(() => {
    if (!figures) return null;
    const driverClient = settlement ? asNumber(settlement.from_client) : null;
    const official = figures.received;
    return {
      official,
      driverClient,
      combined: driverClient === null ? null : official + driverClient,
      pending:
        driverClient === null || figures.expense === null
          ? null
          : Math.max(
              0,
              figures.deal - official - driverClient - figures.expense,
            ),
    };
  }, [figures, settlement]);

  const driverBalance = useMemo(() => {
    if (!settlement || !expenses) return null;
    const clientCash = asNumber(settlement.from_client);
    const agencyCash = asNumber(settlement.from_agency);
    const tripExpenses = expenses.reduce(
      (sum, e) => sum + asNumber(e.amount),
      0,
    );
    const returned = asNumber(settlement.returned_to_agency);
    return {
      clientCash,
      agencyCash,
      tripExpenses,
      returned,
      totalReceived: clientCash + agencyCash,
      balance: clientCash + agencyCash - tripExpenses - returned,
    };
  }, [settlement, expenses]);

  async function receivePendingPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !canEditBooking ||
      paymentSaving ||
      !booking ||
      !clientFinancials ||
      clientFinancials.pending === null
    )
      return;
    const amount = Number(paymentAmount);
    const due = clientFinancials.pending;
    if (!Number.isFinite(amount) || amount <= 0 || amount > due + 0.001) {
      setPaymentError(`Enter an amount between ₹0.01 and ${currency(due)}.`);
      return;
    }
    const remaining = Math.max(0, Math.round((due - amount) * 100) / 100);
    if (markCompleted && remaining > 0) {
      setPaymentError(
        "Full pending amount must be received before completing the booking.",
      );
      return;
    }
    if (
      !booking.trip_type ||
      !booking.pickup_datetime ||
      !booking.customer_phone
    ) {
      setPaymentError(
        "Booking details are incomplete for safe update. Please use Edit Booking / Payments.",
      );
      return;
    }
    setPaymentSaving(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      // Reuse the existing Edit Booking PUT contract: new money is recorded as
      // additional_payment, not an overwrite of earlier customer payments.
      const response = await api<{ success: boolean; message?: string }>(
        `/api/bookings/${bookingId}`,
        {
          method: "PUT",
          body: JSON.stringify({
            customer_name: booking.customer_name,
            customer_phone: booking.customer_phone,
            trip_type: booking.trip_type,
            pickup_location: booking.pickup_location,
            drop_location: booking.drop_location,
            pickup_datetime: booking.pickup_datetime,
            drop_datetime: booking.drop_datetime || null,
            start_date: (
              booking.pickup_datetime ||
              booking.start_date ||
              ""
            ).slice(0, 10),
            end_date: booking.drop_datetime
              ? booking.drop_datetime.slice(0, 10)
              : null,
            driver_id: booking.driver_id || null,
            vehicle_id: booking.vehicle_id || null,
            base_amount: asNumber(booking.total_amount),
            total_amount: asNumber(booking.total_amount),
            additional_payment: amount,
            booking_status: markCompleted
              ? "completed"
              : booking.booking_status,
            payment_method: paymentMode,
            payment_notes: paymentNotes.trim() || null,
            notes: booking.notes || null,
          }),
        },
      );
      if (!response.success)
        throw new Error(response.message || "Unable to receive payment.");
      setPaymentMessage(
        "Update accepted. Verify the new payment and booking status below after refresh.",
      );
      setPaymentAmount("");
      setPaymentNotes("");
      setMarkCompleted(false);
      setRefresh((x) => x + 1);
    } catch (err) {
      setPaymentError(
        err instanceof Error
          ? err.message
          : "Payment failed. No success confirmed.",
      );
    } finally {
      setPaymentSaving(false);
    }
  }

  const receiptByPayment = useMemo(
    () => new Map((receipts || []).map((r) => [r.payment_id, r])),
    [receipts],
  );

  if (!canView)
    return (
      <div className="p-6 text-sm text-red-700">Booking access denied.</div>
    );
  if (!validId)
    return <div className="p-6 text-sm text-red-700">Invalid booking ID.</div>;

  const badge = (booking?.booking_status || "Booking").toLowerCase();
  const statusTone =
    badge === "completed"
      ? "bg-emerald-100 text-emerald-800"
      : badge === "cancelled"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-800";

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 pb-10 text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/bookings"
            aria-label="Back to Bookings"
            className="grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white shadow-sm hover:bg-slate-50"
          >
            <ArrowLeft size={19} />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#0b234a] sm:text-2xl">
              Booking Summary
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Trip details, payments, expenses and driver settlement
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setRefresh((x) => x + 1)}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700"
          >
            <Printer size={16} /> Print
          </button>
          <Link
            href={`/bookings/edit/${bookingId}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0b234a] px-4 text-sm font-medium text-white"
          >
            <FileText size={16} /> Edit Booking
          </Link>
        </div>
      </div>
      {loading && (
        <div className="flex gap-2 rounded-2xl bg-white p-6 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin" /> Loading summary…
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {!loading && booking && figures && (
        <>
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071b3a] via-[#12366c] to-[#24569c] p-5 text-white shadow-sm sm:p-7">
            <div className="pointer-events-none absolute -right-12 -top-24 h-60 w-60 rounded-full border-[40px] border-white/5" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#f2ce91]">
                  Varu Shreya · Trip Overview
                </p>
                <h2 className="mt-2 break-all text-xl font-semibold sm:text-2xl">
                  {booking.booking_code || `Booking #${bookingId}`}
                </h2>
                <div className="mt-3 flex items-center gap-2 text-sm text-blue-100">
                  <MapPin size={17} />
                  <span className="break-words">
                    {booking.pickup_location || "Pickup"}{" "}
                    <span className="mx-1 text-[#f2ce91]">→</span>{" "}
                    {booking.drop_location || "Destination"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-blue-100">
                  {dateText(booking.pickup_datetime || booking.start_date)} ·{" "}
                  {booking.customer_name || "Customer"}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusTone}`}
              >
                {booking.booking_status || "Booking"}
              </span>
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <Section title="Trip Details">
              <div className="grid gap-2 sm:grid-cols-2">
                <Detail
                  icon={MapPin}
                  label="Route"
                  value={`${booking.pickup_location || "—"} → ${booking.drop_location || "—"}`}
                />
                <Detail
                  icon={CalendarDays}
                  label="Pickup Date"
                  value={dateText(
                    booking.pickup_datetime || booking.start_date,
                  )}
                />
                <Detail
                  icon={CalendarDays}
                  label="Drop Date"
                  value={dateText(booking.drop_datetime)}
                />
                <Detail
                  icon={Users}
                  label="Passengers"
                  value={
                    booking.passenger_count == null
                      ? "—"
                      : String(booking.passenger_count)
                  }
                />
                <Detail
                  icon={FileText}
                  label="Trip Notes"
                  value={booking.notes}
                />
              </div>
            </Section>
            <Section title="Customer & Assignment">
              <div className="grid gap-2 sm:grid-cols-2">
                <Detail
                  icon={UserRound}
                  label="Customer"
                  value={booking.customer_name}
                />
                <Detail
                  icon={Phone}
                  label="Contact"
                  value={booking.customer_phone}
                />
                <Detail
                  icon={UserRound}
                  label="Assigned Driver"
                  value={booking.driver_name}
                />
                <Detail
                  icon={CarFront}
                  label="Assigned Vehicle"
                  value={[booking.vehicle_name, booking.registration_number]
                    .filter(Boolean)
                    .join(" · ")}
                />
                <Detail
                  icon={ShieldCheck}
                  label="Booking Status"
                  value={booking.booking_status}
                />
              </div>
            </Section>
          </div>

          <Section
            title="Financial Summary"
            subtitle="Booking value, received money and actual trip expenses"
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <p className="text-xs text-blue-700">Deal Amount</p>
                <p className="mt-2 text-xl font-semibold text-blue-950">
                  {currency(figures.deal)}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">
                  Customer Payments (Recorded)
                </p>
                <p className="mt-2 text-xl font-semibold text-emerald-900">
                  {currency(figures.received)}
                </p>
              </div>
              <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                <p className="text-xs text-rose-700">Trip Expenses</p>
                <p className="mt-2 text-xl font-semibold text-rose-900">
                  {figures.expense === null ? "—" : currency(figures.expense)}
                </p>
              </div>
              <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                <p className="text-xs text-amber-800">Net Booking Balance</p>
                <p className="mt-2 text-xl font-semibold text-amber-950">
                  {figures.netBalance === null
                    ? "—"
                    : currency(figures.netBalance)}
                </p>
                <p className="mt-1 text-[11px] text-amber-800">
                  Deal − Recorded Receipts − Expenses
                </p>
              </div>
            </div>
          </Section>

          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Section
              title="Customer Payments & Receipts"
              subtitle="Payments recorded through the Agency payment system"
            >
              {financialError && (
                <p role="alert" className="mb-3 text-sm text-amber-700">
                  {financialError}
                </p>
              )}
              {payments === null ? (
                <p className="text-sm text-slate-500">
                  Payment records unavailable.
                </p>
              ) : payments.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No recorded payments.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[370px] text-left text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50 text-xs text-slate-500">
                        <th className="px-2 py-3 font-medium">Date / Mode</th>
                        <th className="px-2 py-3 font-medium">Type</th>
                        <th className="px-2 py-3 text-right font-medium">
                          Amount
                        </th>
                        <th className="px-2 py-3 text-right font-medium">
                          Receipt
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((p) => {
                        const r = receiptByPayment.get(p.id);
                        return (
                          <tr key={p.id} className="border-b border-slate-100">
                            <td className="px-2 py-3">
                              <span className="block">
                                {dateText(p.payment_date)}
                              </span>
                              <span className="text-xs text-slate-500">
                                {p.payment_method || "Other"}
                              </span>
                            </td>
                            <td className="px-2 py-3 capitalize">
                              {p.payment_type || "Payment"}
                              <span className="block text-xs text-slate-500">
                                {p.status || "—"}
                              </span>
                            </td>
                            <td className="px-2 py-3 text-right font-semibold">
                              {p.payment_type === "refund" ? "−" : ""}
                              {currency(p.amount)}
                            </td>
                            <td className="px-2 py-3 text-right">
                              {r ? (
                                <Link
                                  href={`/receipts/${r.id}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1.5 text-xs text-blue-800"
                                >
                                  <ReceiptText size={13} />
                                  {r.receipt_no}
                                </Link>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Section>
            <Section
              title="Trip Expense Details"
              subtitle="Fuel, toll, parking and all expenses recorded for this booking"
            >
              {expenseError && (
                <p role="alert" className="mb-3 text-sm text-amber-700">
                  {expenseError}
                </p>
              )}
              {expenses === null ? (
                <p className="text-sm text-slate-500">
                  Expense records unavailable.
                </p>
              ) : expenses.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No recorded expenses.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[370px] text-left text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50 text-xs text-slate-500">
                        <th className="px-2 py-3 font-medium">
                          Category / Date
                        </th>
                        <th className="px-2 py-3 font-medium">Description</th>
                        <th className="px-2 py-3 text-right font-medium">
                          Amount
                        </th>
                        <th className="px-2 py-3 text-right font-medium">
                          Image
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((e) => (
                        <tr key={e.id} className="border-b border-slate-100">
                          <td className="px-2 py-3">
                            <span className="block font-medium">
                              {e.charge_name || "Expense"}
                            </span>
                            <span className="text-xs text-slate-500">
                              {dateText(e.expense_date)}
                              {e.driver_name ? ` · ${e.driver_name}` : ""}
                            </span>
                          </td>
                          <td className="max-w-40 break-words px-2 py-3 text-xs text-slate-600">
                            {e.description || "—"}
                          </td>
                          <td className="px-2 py-3 text-right font-semibold">
                            {currency(e.amount)}
                          </td>
                          <td className="px-2 py-3 text-right">
                            {e.expense_image_url ? (
                              <ExpenseImage path={e.expense_image_url} />
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {expenses && (
                <div className="mt-3 flex items-center justify-between rounded-xl bg-rose-50 px-4 py-3 text-sm">
                  <span>Total Expenses ({expenses.length})</span>
                  <strong className="text-rose-800">
                    {currency(figures.expense)}
                  </strong>
                </div>
              )}
            </Section>
          </div>

          <Section
            title="Driver Cash Settlement"
            subtitle="Driver ko Client / Agency se mila paisa, minus trip expenses"
          >
            {driverBalance ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <p className="text-xs text-blue-700">Client → Driver</p>
                    <p className="mt-2 text-xl font-semibold text-blue-950">
                      {currency(driverBalance.clientCash)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs text-slate-600">Agency → Driver</p>
                    <p className="mt-2 text-xl font-semibold">
                      {currency(driverBalance.agencyCash)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
                    <p className="text-xs text-rose-700">Total Trip Expenses</p>
                    <p className="mt-2 text-xl font-semibold text-rose-900">
                      −{currency(driverBalance.tripExpenses)}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-4 ${driverBalance.balance < 0 ? "border-red-200 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}
                  >
                    <p className="text-xs font-medium">Final Driver Balance</p>
                    <p
                      className={`mt-2 text-2xl font-semibold ${driverBalance.balance < 0 ? "text-red-700" : "text-emerald-700"}`}
                    >
                      {driverBalance.balance > 0 ? "+" : ""}
                      {currency(driverBalance.balance)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <span>
                    Total Received:{" "}
                    <strong>{currency(driverBalance.totalReceived)}</strong>
                  </span>
                  {driverBalance.returned > 0 && (
                    <span>
                      Returned to Agency:{" "}
                      <strong>−{currency(driverBalance.returned)}</strong>
                    </span>
                  )}
                  <span>
                    Balance = Received − Expenses
                    {driverBalance.returned > 0 ? " − Returns" : ""}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  All expenses for this booking are subtracted as requested.
                  This is a simple operational balance; it assumes those
                  expenses were paid by the driver.
                </p>
              </>
            ) : (
              <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Driver settlement cannot be calculated because{" "}
                {settlement ? "expense records" : "driver collection records"}{" "}
                are unavailable. No zero balance is assumed.
              </p>
            )}
          </Section>

          <section className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
            <div className="bg-[#0b234a] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-2">
                <Wallet size={19} className="text-[#e8c68c]" />
                <h2 className="text-lg font-semibold">
                  Final Client Payment Summary
                </h2>
              </div>
              <p className="mt-1 text-xs text-blue-100">
                Booking ke liye Client se abhi kitna paisa lena hai
              </p>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Total Booking Deal</p>
                <p className="mt-2 text-lg font-semibold">
                  {currency(figures.deal)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">
                  Recorded Customer Payments
                </p>
                <p className="mt-2 text-lg font-semibold">
                  {currency(clientFinancials?.official)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">Client → Driver</p>
                <p className="mt-2 text-lg font-semibold">
                  {clientFinancials?.driverClient == null
                    ? "—"
                    : currency(clientFinancials?.driverClient)}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">
                  Total Client Paid (Combined)
                </p>
                <p className="mt-2 text-lg font-semibold text-emerald-800">
                  {clientFinancials?.combined == null
                    ? "—"
                    : currency(clientFinancials?.combined)}
                </p>
              </div>
            </div>
            <div className="mx-4 mb-4 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:mx-6 sm:mb-6 sm:p-6">
              <p className="text-sm font-medium text-amber-800">
                CLIENT SE ABHI LENA BAAKI
              </p>
              <p className="mt-2 break-words text-3xl font-semibold tracking-tight text-[#0b234a] sm:text-4xl">
                {clientFinancials?.pending == null
                  ? "Not available"
                  : currency(clientFinancials?.pending)}
              </p>
              <p className="mt-2 text-xs leading-5 text-amber-900">
                Deal − (Client payments to Agency + Client payments to Driver) −
                Trip Expenses. Agency advances do not reduce Client Pending.
              </p>
            </div>
            {canEditBooking && (
              <form
                onSubmit={receivePendingPayment}
                className="mx-4 mb-5 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:mx-6 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-[#0b234a]">
                    Receive Client Pending Payment
                  </h3>
                  <span className="text-xs text-slate-500">
                    After the trip · Agency collection
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Amount Received (₹)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(e.target.value)}
                      disabled={
                        clientFinancials?.pending == null ||
                        clientFinancials.pending <= 0 ||
                        paymentSaving
                      }
                      placeholder="Enter received amount"
                      className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500"
                    />
                  </label>
                  <label className="block text-xs font-medium text-slate-600">
                    Payment Mode
                    <select
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                      disabled={paymentSaving}
                      className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                    >
                      <option value="cash">Cash</option>
                      <option value="upi">UPI</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </div>
                <label className="block text-xs font-medium text-slate-600">
                  Remarks (Optional)
                  <input
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    disabled={paymentSaving}
                    maxLength={255}
                    placeholder="Reference / notes"
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900"
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={markCompleted}
                      onChange={(e) => setMarkCompleted(e.target.checked)}
                      disabled={paymentSaving}
                      className="h-4 w-4 accent-blue-700"
                    />{" "}
                    Mark booking Completed after full payment
                  </label>
                  <span className="text-sm font-semibold text-[#0b234a]">
                    After receiving:{" "}
                    {clientFinancials?.pending == null
                      ? "—"
                      : currency(
                          Math.max(
                            0,
                            clientFinancials.pending -
                              (Number(paymentAmount) || 0),
                          ),
                        )}
                  </span>
                </div>
                {paymentError && (
                  <p role="alert" className="text-sm text-red-700">
                    {paymentError}
                  </p>
                )}
                {paymentMessage && (
                  <p role="status" className="text-sm text-emerald-700">
                    {paymentMessage}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={
                    paymentSaving ||
                    clientFinancials?.pending == null ||
                    clientFinancials.pending <= 0
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0b234a] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {paymentSaving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Wallet size={16} />
                  )}{" "}
                  {paymentSaving ? "Saving…" : "Record Received Payment"}
                </button>
                <p className="text-[11px] leading-5 text-slate-500">
                  Uses the existing Edit Booking update API. The backend must
                  save additional_payment as a separate tbl_payment record and
                  support booking_status for completion.
                </p>
              </form>
            )}
            <p className="px-5 pb-5 text-xs leading-5 text-slate-500 sm:px-6">
              Important: Reconcile duplicate payments and expenses before
              treating this balance as final. An expense already included in a
              recorded client payment must not be deducted twice.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
export default function BookingSummaryPage() {
  return (
    <AdminShell>
      <Suspense
        fallback={
          <div className="p-6 text-sm text-slate-500">
            Loading booking summary…
          </div>
        }
      >
        <BookingSummaryContent />
      </Suspense>
    </AdminShell>
  );
}
