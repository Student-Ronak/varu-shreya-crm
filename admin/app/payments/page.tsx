"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Plus,
  Search,
  RefreshCw,
  X,
  Wallet,
  Loader2,
  AlertCircle,
  ReceiptText,
} from "lucide-react";
import Link from "next/link";

type BookingBalance = {
  id: number;
  booking_code: string;
  customer_name: string;
  deal_amount: string | number;
  received_amount: string | number;
  pending_amount: number;
};
type Payment = {
  id: number;
  booking_id: number;
  booking_code: string;
  customer_name: string;
  amount: string | number;
  payment_type: string;
  payment_method: string;
  payment_date: string;
  status: string;
  transaction_reference?: string | null;
  notes?: string | null;
};
type Response = {
  success: boolean;
  message?: string;
  bookings: BookingBalance[];
  payments: Payment[];
};
const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";
const money = (v: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);
const dateText = (s: string) => {
  const d = new Date(s);
  return Number.isNaN(d.getTime())
    ? s
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

function PaymentsContent() {
  const { can } = useAuth();
  const canView = can("payments", "can_view");
  const canAdd = can("payments", "can_add");
  const [data, setData] = useState<Response>({
    success: true,
    bookings: [],
    payments: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [filterBooking, setFilterBooking] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    booking_id: "",
    amount: "",
    payment_type: "partial",
    payment_method: "cash",
    transaction_reference: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [receiptMap, setReceiptMap] = useState<Record<number, number>>({});

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError("");
      const result = await api<Response>("/api/payments", { signal });
      if (signal?.aborted) return;
      if (
        !result.success ||
        !Array.isArray(result.payments) ||
        !Array.isArray(result.bookings)
      )
        throw new Error(result.message || "Unable to load payments.");
      setData(result);
      // Identify which payment IDs already have generated receipts.
      try {
        const receiptResult = await api<{
          success: boolean;
          receipts: Array<{ id: number; payment_id: number }>;
        }>("/api/receipts", { signal });
        if (!signal?.aborted && receiptResult.success) {
          setReceiptMap(
            Object.fromEntries(
              receiptResult.receipts.map((r) => [r.payment_id, r.id]),
            ),
          );
        }
      } catch {
        /* Payments remain usable even if receipts endpoint is unavailable. */
      }
    } catch (e) {
      if (signal?.aborted) return;
      setError(e instanceof Error ? e.message : "Unable to load payments.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (!canView) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [canView, refresh, load]);
  const receiptLink = (p: Payment) =>
    receiptMap[p.id] ? (
      <Link
        href={`/receipts/${receiptMap[p.id]}`}
        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-blue-700"
      >
        <ReceiptText size={14} /> Receipt
      </Link>
    ) : null;
  const visible = useMemo(
    () =>
      data.payments.filter(
        (p) =>
          (!filterBooking || String(p.booking_id) === filterBooking) &&
          [
            p.booking_code,
            p.customer_name,
            p.transaction_reference,
            p.payment_method,
            p.payment_type,
            String(p.amount),
          ].some((x) =>
            String(x || "")
              .toLowerCase()
              .includes(search.toLowerCase().trim()),
          ),
      ),
    [data.payments, filterBooking, search],
  );
  const totals = useMemo(
    () =>
      data.bookings.reduce(
        (a, b) => ({
          deal: a.deal + Number(b.deal_amount),
          received: a.received + Number(b.received_amount),
          pending: a.pending + Number(b.pending_amount),
        }),
        { deal: 0, received: 0, pending: 0 },
      ),
    [data.bookings],
  );
  const selected = data.bookings.find((b) => String(b.id) === form.booking_id);
  const balanceLimit =
    form.payment_type === "refund"
      ? Number(selected?.received_amount || 0)
      : Number(selected?.pending_amount || 0);
  const setField = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  function openForm(bookingId = "") {
    setForm({
      booking_id: bookingId,
      amount: "",
      payment_type: "partial",
      payment_method: "cash",
      transaction_reference: "",
      notes: "",
    });
    setFormError("");
    setShowForm(true);
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");
    const amount = Number(form.amount);
    if (!selected) {
      setFormError("Select a booking.");
      return;
    }
    if (
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(form.amount)
    ) {
      setFormError("Enter a valid positive amount (up to two decimals).");
      return;
    }
    if (amount > balanceLimit) {
      setFormError(
        form.payment_type === "refund"
          ? "Refund exceeds amount received."
          : "Payment exceeds pending amount.",
      );
      return;
    }
    try {
      setSaving(true);
      const result = await api<{ success: boolean; message?: string }>(
        "/api/payments",
        {
          method: "POST",
          body: JSON.stringify({
            ...form,
            booking_id: Number(form.booking_id),
            amount,
          }),
        },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to save payment.");
      setShowForm(false);
      setNotice(result.message || "Payment saved.");
      setRefresh((n) => n + 1);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Unable to save payment.",
      );
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Booking receipts, refunds and outstanding balances.
          </p>
        </div>
        {canAdd && (
          <button
            onClick={() => openForm()}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} /> Add Payment
          </button>
        )}
      </div>
      {!canView ? (
        <div className="rounded-xl border bg-white p-6 text-red-600">
          You do not have permission to view payments.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Total Deal</p>
              <p className="mt-2 text-lg font-bold text-slate-900">
                {money(totals.deal)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Received</p>
              <p className="mt-2 text-lg font-bold text-emerald-700">
                {money(totals.received)}
              </p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 lg:col-span-1">
              <p className="text-xs text-slate-500">Customer Pending</p>
              <p className="mt-2 text-lg font-bold text-amber-700">
                {money(totals.pending)}
              </p>
            </div>
          </div>
          {notice && (
            <div
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
              role="status"
            >
              {notice}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              <AlertCircle size={18} />
              {error}
            </div>
          )}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold text-slate-900">
                Payment History{" "}
                <span className="ml-1 text-xs text-slate-500">
                  ({visible.length})
                </span>
              </h2>
              <div className="flex flex-wrap gap-2">
                <label className="relative min-w-40 flex-1">
                  <Search
                    size={16}
                    className="absolute left-3 top-3.5 text-slate-400"
                  />
                  <input
                    className={inputClass + " pl-9"}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search payments"
                  />
                </label>
                <select
                  aria-label="Filter booking"
                  className={inputClass + " max-w-44"}
                  value={filterBooking}
                  onChange={(e) => setFilterBooking(e.target.value)}
                >
                  <option value="">All bookings</option>
                  {data.bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_code}
                    </option>
                  ))}
                </select>
                <button
                  title="Refresh"
                  aria-label="Refresh"
                  onClick={() => setRefresh((n) => n + 1)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200"
                  disabled={loading}
                >
                  <RefreshCw size={17} />
                </button>
              </div>
            </div>
            {loading ? (
              <div className="flex items-center justify-center gap-2 p-16 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin" /> Loading
                payments...
              </div>
            ) : visible.length === 0 ? (
              <div className="p-14 text-center text-sm text-slate-500">
                No payments found.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-100 md:hidden">
                  {visible.map((p) => (
                    <article key={p.id} className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-all text-sm font-semibold text-slate-900">
                            {p.booking_code}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {p.customer_name} · {dateText(p.payment_date)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-bold ${p.payment_type === "refund" ? "text-red-600" : "text-emerald-700"}`}
                        >
                          {p.payment_type === "refund" ? "-" : "+"}
                          {money(p.amount)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 capitalize">
                          {p.payment_type}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 capitalize">
                          {p.payment_method.replaceAll("_", " ")}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 capitalize">
                          {p.status}
                        </span>
                      </div>
                      {p.transaction_reference && (
                        <p className="break-all text-xs text-slate-500">
                          Reference: {p.transaction_reference}
                        </p>
                      )}
                      {receiptLink(p)}
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        {[
                          "Booking",
                          "Customer",
                          "Date",
                          "Type",
                          "Method",
                          "Amount",
                          "Status",
                          "Reference",
                          "Receipt",
                        ].map((h) => (
                          <th key={h} className="whitespace-nowrap px-4 py-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visible.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-4 font-semibold">
                            {p.booking_code}
                          </td>
                          <td className="px-4 py-4">{p.customer_name}</td>
                          <td className="whitespace-nowrap px-4 py-4">
                            {dateText(p.payment_date)}
                          </td>
                          <td className="px-4 py-4 capitalize">
                            {p.payment_type}
                          </td>
                          <td className="px-4 py-4 capitalize">
                            {p.payment_method.replaceAll("_", " ")}
                          </td>
                          <td
                            className={`px-4 py-4 font-semibold ${p.payment_type === "refund" ? "text-red-600" : "text-emerald-700"}`}
                          >
                            {p.payment_type === "refund" ? "-" : "+"}
                            {money(p.amount)}
                          </td>
                          <td className="px-4 py-4 capitalize">{p.status}</td>
                          <td className="px-4 py-4">
                            {p.transaction_reference || "—"}
                          </td>
                          <td className="px-4 py-4">{receiptLink(p) || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <h2 className="mb-3 font-semibold text-slate-900">
              Booking Balances
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {data.bookings.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <p className="break-all text-sm font-semibold">
                    {b.booking_code}
                  </p>
                  <p className="text-xs text-slate-500">{b.customer_name}</p>
                  <div className="mt-3 flex justify-between text-sm">
                    <span>Received</span>
                    <span className="font-medium">
                      {money(b.received_amount)}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-sm">
                    <span>Pending</span>
                    <span className="font-semibold text-amber-700">
                      {money(b.pending_amount)}
                    </span>
                  </div>
                  {canAdd && (
                    <button
                      onClick={() => openForm(String(b.id))}
                      className="mt-3 h-10 w-full rounded-lg border border-blue-200 bg-blue-50 text-sm font-medium text-blue-700"
                    >
                      {Number(b.pending_amount) > 0
                        ? "Record Payment"
                        : "Manage / Refund"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setShowForm(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Record payment"
            className="max-h-[94dvh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:max-w-lg sm:rounded-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-4 py-4 sm:px-6">
              <div className="flex items-center gap-2 font-semibold">
                <Wallet size={19} className="text-blue-600" /> Record Payment
              </div>
              <button
                disabled={saving}
                onClick={() => setShowForm(false)}
                aria-label="Close"
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={save} className="space-y-4 p-4 sm:p-6">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Booking *
                </label>
                <select
                  required
                  className={inputClass}
                  value={form.booking_id}
                  onChange={(e) => setField("booking_id", e.target.value)}
                >
                  <option value="">Select Booking</option>
                  {data.bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.booking_code} · {b.customer_name}
                    </option>
                  ))}
                </select>
              </div>
              {selected && (
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-[11px] text-slate-500">Deal</p>
                    <p className="text-xs font-semibold">
                      {money(selected.deal_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Received</p>
                    <p className="text-xs font-semibold">
                      {money(selected.received_amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">Pending</p>
                    <p className="text-xs font-semibold text-amber-700">
                      {money(selected.pending_amount)}
                    </p>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Payment Type *
                  </label>
                  <select
                    className={inputClass}
                    value={form.payment_type}
                    onChange={(e) => setField("payment_type", e.target.value)}
                  >
                    <option value="advance">Advance</option>
                    <option value="partial">Partial</option>
                    <option value="final">Final</option>
                    <option value="refund">Refund</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Payment Method *
                  </label>
                  <select
                    className={inputClass}
                    value={form.payment_method}
                    onChange={(e) => setField("payment_method", e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="card">Card</option>
                    <option value="gateway">Gateway</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Amount (₹) *
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={selected ? Math.max(0, balanceLimit) : undefined}
                  className={inputClass}
                  value={form.amount}
                  onChange={(e) => setField("amount", e.target.value)}
                  placeholder="Enter amount"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Transaction Reference
                </label>
                <input
                  className={inputClass}
                  value={form.transaction_reference}
                  onChange={(e) =>
                    setField("transaction_reference", e.target.value)
                  }
                  placeholder="UPI ID / bank reference (optional)"
                  maxLength={150}
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Notes</label>
                <textarea
                  rows={2}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                  value={form.notes}
                  onChange={(e) => setField("notes", e.target.value)}
                  placeholder="Optional notes"
                />
              </div>
              {formError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {formError}
                </p>
              )}
              <button
                type="submit"
                disabled={saving || !selected || balanceLimit <= 0}
                className="h-11 w-full rounded-xl bg-blue-600 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : form.payment_type === "refund"
                    ? "Record Refund"
                    : "Save Payment"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default function PaymentsPage() {
  return (
    <AdminShell>
      <PaymentsContent />
    </AdminShell>
  );
}
