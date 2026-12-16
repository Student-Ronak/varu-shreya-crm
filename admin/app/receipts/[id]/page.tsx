"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, Loader2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Receipt = {
  id: number;
  receipt_no: string;
  booking_code: string;
  customer_name: string | null;
  customer_phone: string | null;
  pickup_location: string | null;
  drop_location: string | null;
  receipt_date: string;
  amount_snapshot: string | number;
  deal_amount_snapshot: string | number;
  received_amount_snapshot: string | number;
  pending_amount_snapshot: string | number;
  payment_type: string;
  payment_method: string;
  transaction_reference: string | null;
  notes: string | null;
};
const money = (v: number | string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);
function ReceiptContent() {
  const { can } = useAuth();
  const allowed = can("payments", "can_view");
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    (async () => {
      try {
        setError("");
        setLoading(true);
        const result = await api<{
          success: boolean;
          receipt: Receipt;
          message?: string;
        }>(`/api/receipts/${params.id}`, { signal: ctrl.signal });
        if (!result.success)
          throw new Error(result.message || "Receipt unavailable");
        if (!ctrl.signal.aborted) setReceipt(result.receipt);
      } catch (e) {
        if (!ctrl.signal.aborted)
          setError(e instanceof Error ? e.message : "Could not load receipt");
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [allowed, params.id]);
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href="/receipts"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft size={16} /> All Receipts
        </Link>
        <button
          onClick={() => window.print()}
          disabled={!receipt}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Printer size={17} /> Print / Save as PDF
        </button>
      </div>
      {!allowed ? (
        <p className="text-red-600">Permission denied.</p>
      ) : loading ? (
        <p className="flex items-center gap-2 p-6 text-sm">
          <Loader2 size={18} className="animate-spin" /> Loading receipt...
        </p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>
      ) : receipt ? (
        <article className="rounded-xl border border-slate-200 bg-white p-5 text-slate-900 shadow-sm sm:p-9 print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <header className="border-b-2 border-slate-800 pb-5 text-center">
            <h1 className="text-2xl font-extrabold tracking-wide">
              VARU SHREYA
            </h1>
            <p className="mt-1 text-sm font-semibold">TOUR & TRAVELS PVT LTD</p>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.2em]">
              Payment Receipt
            </p>
          </header>
          <div className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Receipt No.</p>
              <p className="font-bold">{receipt.receipt_no}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Payment Date</p>
              <p className="font-semibold">{receipt.receipt_date}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Booking No.</p>
              <p className="font-medium break-all">{receipt.booking_code}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Payment Type</p>
              <p className="font-medium capitalize">{receipt.payment_type}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Customer</p>
              <p className="font-semibold">{receipt.customer_name || "—"}</p>
              <p>{receipt.customer_phone || ""}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Trip</p>
              <p>
                {receipt.pickup_location || "—"} →{" "}
                {receipt.drop_location || "—"}
              </p>
            </div>
          </div>
          <div className="my-6 rounded-lg bg-slate-50 p-5 text-center print:border print:border-slate-300">
            <p className="text-sm text-slate-500">Amount Received</p>
            <p className="mt-1 text-3xl font-extrabold">
              {money(receipt.amount_snapshot)}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 border-b border-slate-200 pb-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Deal Amount</p>
              <p className="font-semibold">
                {money(receipt.deal_amount_snapshot)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Received at Issue</p>
              <p className="font-semibold">
                {money(receipt.received_amount_snapshot)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pending at Issue</p>
              <p className="font-semibold">
                {money(receipt.pending_amount_snapshot)}
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Payment Mode</p>
              <p className="font-medium capitalize">
                {receipt.payment_method.replaceAll("_", " ")}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Transaction Reference</p>
              <p className="break-all font-medium">
                {receipt.transaction_reference || "—"}
              </p>
            </div>
          </div>
          {receipt.notes && (
            <p className="mt-4 text-sm">
              <span className="font-semibold">Notes:</span> {receipt.notes}
            </p>
          )}
          <div className="mt-16 flex items-end justify-between gap-6 text-center text-xs">
            <div className="w-40 border-t border-slate-400 pt-2">
              Customer Signature
            </div>
            <div className="w-40 border-t border-slate-400 pt-2">
              Authorized Signature
            </div>
          </div>
          <p className="mt-8 border-t border-slate-200 pt-3 text-center text-xs text-slate-500">
            Thank you for choosing Varu Shreya Tour & Travels.
          </p>
        </article>
      ) : null}
    </div>
  );
}
export default function ReceiptPrintPage() {
  return (
    <AdminShell>
      <ReceiptContent />
    </AdminShell>
  );
}
