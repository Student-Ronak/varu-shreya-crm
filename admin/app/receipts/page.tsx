"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ReceiptText, Search, RefreshCw, Loader2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Receipt = {
  id: number;
  receipt_no: string;
  booking_code: string;
  customer_name: string;
  receipt_date: string;
  amount_snapshot: string | number;
  payment_type: string;
  payment_method: string;
  pending_amount_snapshot: string | number;
};
type Result = { success: boolean; receipts: Receipt[]; message?: string };
const money = (v: string | number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);
function ListContent() {
  const { can } = useAuth();
  const allowed = can("payments", "can_view");
  const [rows, setRows] = useState<Receipt[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    (async () => {
      try {
        setLoading(true);
        setError("");
        const res = await api<Result>("/api/receipts", { signal: ctrl.signal });
        if (!res.success)
          throw new Error(res.message || "Unable to load receipts");
        if (!ctrl.signal.aborted) setRows(res.receipts || []);
      } catch (e) {
        if (!ctrl.signal.aborted)
          setError(e instanceof Error ? e.message : "Unable to load receipts");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [allowed, tick]);
  const filtered = useMemo(
    () =>
      rows.filter((r) =>
        [r.receipt_no, r.booking_code, r.customer_name, r.payment_type].some(
          (x) =>
            String(x || "")
              .toLowerCase()
              .includes(search.toLowerCase().trim()),
        ),
      ),
    [rows, search],
  );
  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Payment Receipts
          </h1>
          <p className="text-sm text-slate-500">
            Auto-created after successful received payments.
          </p>
        </div>
        <Link
          href="/payments"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
        >
          Payments
        </Link>
      </div>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <h2 className="font-semibold">Receipt Register</h2>
            <p className="text-xs text-slate-500">{rows.length} receipts</p>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <div className="relative max-w-80 flex-1">
              <Search
                size={16}
                className="absolute left-3 top-3 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Receipt / booking / customer"
                className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm"
              />
            </div>
            <button
              onClick={() => setTick((v) => v + 1)}
              disabled={loading}
              aria-label="Refresh receipts"
              className="flex h-10 w-10 items-center justify-center rounded-lg border"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>
        {!allowed ? (
          <p className="p-8 text-red-600">
            You do not have permission to view receipts.
          </p>
        ) : loading ? (
          <p className="flex items-center gap-2 p-8 text-sm">
            <Loader2 className="animate-spin" size={18} /> Loading...
          </p>
        ) : error ? (
          <p className="p-8 text-red-600">{error}</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-sm text-slate-500">No receipts found.</p>
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {filtered.map((r) => (
                <div key={r.id} className="space-y-3 p-4">
                  <div className="flex justify-between gap-3">
                    <div>
                      <p className="font-semibold">{r.receipt_no}</p>
                      <p className="text-xs text-slate-500">
                        {r.booking_code} · {r.customer_name}
                      </p>
                    </div>
                    <p className="font-bold text-emerald-700">
                      {money(r.amount_snapshot)}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {r.receipt_date?.slice(0, 10)} · {r.payment_type} · Pending{" "}
                    {money(r.pending_amount_snapshot)}
                  </p>
                  <Link
                    href={`/receipts/${r.id}`}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-700"
                  >
                    <ReceiptText size={16} /> View / Print Receipt
                  </Link>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    {[
                      "Receipt",
                      "Booking",
                      "Customer",
                      "Date",
                      "Type",
                      "Received",
                      "Pending",
                      "Action",
                    ].map((h) => (
                      <th key={h} className="px-4 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-semibold">
                        {r.receipt_no}
                      </td>
                      <td className="px-4 py-3">{r.booking_code}</td>
                      <td className="px-4 py-3">{r.customer_name}</td>
                      <td className="px-4 py-3">
                        {r.receipt_date?.slice(0, 10)}
                      </td>
                      <td className="px-4 py-3 capitalize">{r.payment_type}</td>
                      <td className="px-4 py-3 font-semibold">
                        {money(r.amount_snapshot)}
                      </td>
                      <td className="px-4 py-3">
                        {money(r.pending_amount_snapshot)}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/receipts/${r.id}`}
                          className="font-medium text-blue-600"
                        >
                          View / Print
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
export default function ReceiptsPage() {
  return (
    <AdminShell>
      <ListContent />
    </AdminShell>
  );
}
