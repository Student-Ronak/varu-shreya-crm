"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, Loader2 } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type MoneyValue = number | string | null | undefined;
type Receipt = {
  id: number;
  receipt_no: string;
  booking_code: string;
  customer_name: string | null;
  customer_phone: string | null;
  customer_address?: string | null;
  pickup_location: string | null;
  drop_location: string | null;
  receipt_date: string;
  amount_snapshot: MoneyValue;
  deal_amount_snapshot: MoneyValue;
  received_amount_snapshot: MoneyValue;
  pending_amount_snapshot: MoneyValue;
  current_deal_amount?: MoneyValue;
  current_received_amount?: MoneyValue;
  trip_expense_total?: MoneyValue;
  client_to_driver_amount?: MoneyValue;
  client_pending_current?: MoneyValue;
  payment_type: string;
  payment_method: string;
  transaction_reference: string | null;
  notes: string | null;
  // These optional fields are printed only if the receipt API actually provides them.
  driver_name?: string | null;
  driver_phone?: string | null;
  registration_number?: string | null;
  vehicle_name?: string | null;
  vehicle_type?: string | null;
  opening_reading?: MoneyValue;
  closing_reading?: MoneyValue;
  opening_reading_datetime?: string | null;
  closing_reading_datetime?: string | null;
  booking_date?: string | null;
  rate_per_km?: MoneyValue;
  fare_type_id?: number | null;
  fare_type_name?: string | null;
};

const money = (value: MoneyValue) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(Number(value ?? 0));

const display = (value?: string | number | null) =>
  value === undefined || value === null || value === "" ? "—" : String(value);

function datePart(value?: string | null) {
  if (!value) return "—";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : display(value);
}
function timePart(value?: string | null) {
  if (!value) return "—";
  const match = value.match(/(?:T|\s)(\d{2}:\d{2})/);
  return match?.[1] || "—";
}

function SlipField({
  label,
  value,
  className = "",
}: {
  label: string;
  value?: string | number | null;
  className?: string;
}) {
  return (
    <div className={`flex min-w-0 items-end gap-1.5 ${className}`}>
      <span className="shrink-0 font-semibold">{label}</span>
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere] border-b border-dotted border-slate-500 px-1 pb-0.5 font-medium leading-tight break-words">
        {display(value)}
      </span>
    </div>
  );
}

const conditions = [
  "300 Km. per day running.",
  "Toll Tax, State Tax and Parking charges will be extra.",
  "Advance payment will be 75% at the time of booking.",
  "Advance is non-refundable on cancellation, subject to the agreed booking terms.",
  "Inflammable articles, arms, fireworks, petrol, LPG cylinders, illegal or banned goods will not be carried.",
  "Passengers are responsible for their goods and applicable toll, bridge and parking charges.",
  "Taxi will not run on unmetalled (KACCHA) roads.",
  "Travel risk and insurance obligations are subject to the booking agreement and applicable law.",
  "Balance payment is payable immediately at the end of the journey.",
  "Any disputes shall be subject to applicable law and competent jurisdiction.",
  "Driver allowance and hill charges, if applicable, will be charged as agreed.",
  "GST will be extra where applicable.",
];

function ReceiptContent() {
  const { can } = useAuth();
  const allowed = can("payments", "can_view");
  const params = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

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
        if (!result.success || !result.receipt)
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

  const opening =
    receipt?.opening_reading == null ? null : Number(receipt.opening_reading);
  const closing =
    receipt?.closing_reading == null ? null : Number(receipt.closing_reading);
  const distance =
    opening !== null &&
    closing !== null &&
    Number.isFinite(opening) &&
    Number.isFinite(closing) &&
    closing >= opening
      ? closing - opening
      : null;

  // One shared markup for screen and the isolated print portal.
  const slipMarkup = receipt ? (
    <article className="duty-slip rounded-sm border-2 border-slate-700 bg-[#fffdf5] px-6 py-7 text-[12px] leading-[1.4] text-slate-900 shadow-sm sm:px-10 print:bg-white">
      <header className="border-b-2 border-slate-800 pb-3 text-center">
        <div className="text-[12px] font-bold tracking-[0.22em]">
          Duty Slip / Payment Receipt
        </div>
        <div className="mt-3 flex items-center justify-center gap-3 sm:gap-5">
          <div className="hidden w-[100px] shrink-0 border-r border-slate-400 pr-3 text-left text-[10px] font-black leading-tight sm:block">
            VARU SHREYA
            <br />
            <span className="font-normal">TOUR & TRAVELS</span>
          </div>
          <h1 className="text-[18px] font-bold capatalise tracking-tight sm:text-[25px]">
            VARU SHREYA TOUR & TRAVELS PVT. LTD.
          </h1>
        </div>
        <p className="mt-1 text-[11px]">
          Plot No. 224, Sector C-II, Shastripuram, Sikandra, Agra - 282007
        </p>
        <p className="text-[11px]">aditi.chaudhary@vsgroupofcompanies.com</p>
        <p className="mt-1 text-[11px] font-semibold">
          +91 9927776077 · +91 0562-4602473
        </p>
      </header>

      <section className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <SlipField label="S.No." value={receipt.receipt_no} />
          <SlipField
            label="Booking Date"
            value={datePart(receipt.booking_date || receipt.receipt_date)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SlipField label="Driver Name" value={receipt.driver_name} />
          <SlipField label="Mob. No." value={receipt.driver_phone} />
          <SlipField label="Vehicle No." value={receipt.registration_number} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <SlipField label="Opening Reading" value={receipt.opening_reading} />
          <SlipField
            label="Date"
            value={datePart(receipt.opening_reading_datetime)}
          />
          <SlipField
            label="Time"
            value={timePart(receipt.opening_reading_datetime)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <SlipField label="Closing Reading" value={receipt.closing_reading} />
          <SlipField
            label="Date"
            value={datePart(receipt.closing_reading_datetime)}
          />
          <SlipField
            label="Time"
            value={timePart(receipt.closing_reading_datetime)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SlipField
            label="Type of Vehicle"
            value={receipt.vehicle_type || receipt.vehicle_name}
          />
          <SlipField
            label="Total Running"
            value={distance === null ? null : `${distance.toFixed(2)} km`}
          />
          <SlipField
            label="Total Km"
            value={distance === null ? null : distance.toFixed(2)}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SlipField label="Fare Type" value={receipt.fare_type_name} />
          <SlipField
            label="Rate of Km"
            value={
              receipt.rate_per_km == null ? null : money(receipt.rate_per_km)
            }
          />
          <SlipField
            label="Advance / Received"
            value={money(receipt.received_amount_snapshot)}
          />
          <SlipField
            label="Client Balance (after expenses)"
            value={
              receipt.client_pending_current == null
                ? "—"
                : money(receipt.client_pending_current)
            }
          />
        </div>
        <SlipField
          label="Destination"
          value={`${receipt.pickup_location || "—"} → ${receipt.drop_location || "—"}`}
        />
        <SlipField
          label="Party's Name, Address & Telephone"
          value={[
            receipt.customer_name,
            receipt.customer_address,
            receipt.customer_phone,
          ]
            .filter(Boolean)
            .join(" · ")}
        />
        <SlipField label="Booking No." value={receipt.booking_code} />
      </section>

      <section className="mt-5 border-y-2 border-slate-800 py-3">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
          <div>
            <div className="text-[10px] text-slate-600">
              Payment Received (This Receipt)
            </div>
            <div className="text-lg font-black">
              {money(receipt.amount_snapshot)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-600">Total Deal Amount</div>
            <div className="font-bold">
              {money(receipt.deal_amount_snapshot)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-600">
              Total Received at Issue
            </div>
            <div className="font-bold">
              {money(receipt.received_amount_snapshot)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-600">
              Current Client Balance (after expenses)
            </div>
            <div className="font-bold">
              {receipt.client_pending_current == null
                ? "—"
                : money(receipt.client_pending_current)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-600">
              Payment Type / Mode
            </div>
            <div className="font-semibold capitalize">
              {display(receipt.payment_type)} ·{" "}
              {display(receipt.payment_method).replaceAll("_", " ")}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-600">
              Transaction Reference
            </div>
            <div className="break-words">
              {display(receipt.transaction_reference)}
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-dotted border-slate-400 pt-3 text-[11px] sm:grid-cols-4">
          <div>
            <span className="text-slate-600">Agency Payments (current)</span>
            <div className="font-semibold">
              {receipt.current_received_amount == null
                ? "—"
                : money(receipt.current_received_amount)}
            </div>
          </div>
          <div>
            <span className="text-slate-600">Client Paid Driver</span>
            <div className="font-semibold">
              {receipt.client_to_driver_amount == null
                ? "—"
                : money(receipt.client_to_driver_amount)}
            </div>
          </div>
          <div>
            <span className="text-slate-600">Trip Expenses Deducted</span>
            <div className="font-semibold">
              {receipt.trip_expense_total == null
                ? "—"
                : money(receipt.trip_expense_total)}
            </div>
          </div>
          <div>
            <span className="text-slate-600">Original Pending at Issue</span>
            <div className="font-semibold">
              {money(receipt.pending_amount_snapshot)}
            </div>
          </div>
        </div>
        <p className="mt-2 text-[10px] text-slate-600">
          Current balance is calculated from the latest booking payments,
          client-to-driver collections and recorded trip expenses. The original
          receipt snapshots are unchanged. Expenses are assumed to be paid by
          the client and are deducted only once when not separately recorded as
          a payment.
        </p>
        {receipt.notes && (
          <p className="mt-2 text-[11px]">
            <strong>Notes:</strong> {receipt.notes}
          </p>
        )}
      </section>

      <section className="mt-5">
        <div className="mx-auto mb-3 w-fit rounded-md border border-slate-800 bg-slate-100 px-4 py-1 text-[16px] font-bold tracking-wide">
          CONDITIONS
        </div>
        <ol className="duty-conditions list-decimal space-y-[3px] pl-5 text-[11px] font-medium leading-snug">
          {conditions.map((condition, i) => (
            <li key={i}>{condition}</li>
          ))}
        </ol>
      </section>
      <footer className="mt-5">
        <p className="text-[11px] font-semibold">
          I/We agree with the conditions.
        </p>
        <div className="mt-12 flex items-end justify-between gap-6 text-center text-[11px] font-semibold">
          <div className="w-[45%] border-t border-slate-800 pt-2">
            Signature of the person hiring Taxi
          </div>
          <div className="w-[45%] border-t border-slate-800 pt-2">
            Signature Manager/Proprietor
          </div>
        </div>
      </footer>
    </article>
  ) : null;

  return (
    <div className="mx-auto w-full max-w-[860px] space-y-4 pb-8 print:mx-0 print:max-w-none print:p-0">
      <style>{`
        @page { size: A4 portrait; margin: 6mm; }
        #varu-receipt-print-portal { display: none; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; width: 100% !important; height: auto !important; overflow: visible !important; background: white !important; }
          /* Hide the entire Next.js shell so its sidebar/header do not consume pages. */
          body > *:not(#varu-receipt-print-portal) { display: none !important; }
          #varu-receipt-print-portal {
            display: block !important;
            position: static !important;
            width: 198mm !important;
            max-width: 198mm !important;
            zoom: 0.88;
            margin: 0 auto !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
          }
          #varu-receipt-print-portal .duty-slip {
            display: block !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 4mm 5mm !important;
            box-sizing: border-box !important;
            box-shadow: none !important;
            border: 1px solid #333 !important;
            border-radius: 0 !important;
            background: white !important;
            color: #111 !important;
            font-size: 9px !important;
            line-height: 1.17 !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          #varu-receipt-print-portal .duty-slip * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          #varu-receipt-print-portal .duty-slip .mt-16 { margin-top: 14px !important; }
          #varu-receipt-print-portal .duty-slip .mt-12 { margin-top: 16px !important; }
          #varu-receipt-print-portal .duty-slip .mt-5 { margin-top: 9px !important; }
          #varu-receipt-print-portal .duty-slip .mt-4 { margin-top: 8px !important; }
          #varu-receipt-print-portal .duty-slip .mt-3 { margin-top: 6px !important; }
          #varu-receipt-print-portal .duty-slip .space-y-3 > :not([hidden]) ~ :not([hidden]) { margin-top: 6px !important; }
          #varu-receipt-print-portal .duty-slip .gap-3 { gap: 6px !important; }
          #varu-receipt-print-portal .duty-slip .gap-4 { gap: 8px !important; }
          #varu-receipt-print-portal .duty-slip .gap-y-2 { row-gap: 4px !important; }
          #varu-receipt-print-portal .duty-slip .py-3 { padding-top: 6px !important; padding-bottom: 6px !important; }
          #varu-receipt-print-portal .duty-slip .pb-3 { padding-bottom: 6px !important; }
          #varu-receipt-print-portal .duty-slip .mb-3 { margin-bottom: 6px !important; }
          #varu-receipt-print-portal .duty-conditions { font-size: 8.5px !important; line-height: 1.12 !important; }
          #varu-receipt-print-portal .duty-conditions li { margin-top: 1.8px !important; }
          #varu-receipt-print-portal .duty-slip header,
          #varu-receipt-print-portal .duty-slip section,
          #varu-receipt-print-portal .duty-slip footer { break-inside: avoid !important; }
        }
      `}</style>
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          href="/receipts"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
        >
          <ArrowLeft size={16} /> All Receipts
        </Link>
        <button
          type="button"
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
        <div className="duty-print-root">{slipMarkup}</div>
      ) : null}
      {portalReady &&
        receipt &&
        createPortal(
          <div id="varu-receipt-print-portal" className="duty-print-root">
            {slipMarkup}
          </div>,
          document.body,
        )}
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
