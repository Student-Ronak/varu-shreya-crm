"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle,
  LoaderCircle,
  MessageCircle,
} from "lucide-react";

const API =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000")
    .replace(/\/+$/, "")
    .replace(/\/api$/, "") + "/api/public/contact-enquiries";

type Props = {
  kind: "hotel" | "flight";
  summary: string;
  travelDate: string;
  travellers: number;
  whatsapp: string;
};

const field =
  "mt-1.5 block min-h-11 w-full rounded-lg border border-[#dce4ea] bg-white px-3 py-2.5 text-sm font-normal text-[#102941] outline-none focus:border-[#b78d40] focus:ring-2 focus:ring-[#b78d40]/20";

export default function TravelSearchEnquiry({
  kind,
  summary,
  travelDate,
  travellers,
  whatsapp,
}: Props) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const message = [
    summary,
    notes.trim() ? "Additional requirements: " + notes.trim() : "",
  ]
    .filter(Boolean)
    .join("\n");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (lock.current || success) return;
    setError("");
    if (!name.trim() || !/^[6-9]\d{9}$/.test(mobile)) {
      setError("Enter your name and a valid 10-digit Indian mobile number.");
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const response = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mobile,
          email: email.trim(),
          service: kind === "hotel" ? "Hotels & Stays" : "Other Travel Enquiry",
          travel_date: travelDate,
          travellers: travellers > 6 ? "7+" : String(travellers),
          message,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success !== true) {
        throw new Error(
          response.status === 400 && typeof data?.message === "string"
            ? data.message
            : "Unable to submit enquiry. Please try again.",
        );
      }
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error &&
          ![
            "Failed to fetch",
            "NetworkError when attempting to fetch resource.",
          ].includes(err.message)
          ? err.message
          : "Unable to submit enquiry. Please try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  if (success)
    return (
      <div
        role="status"
        className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
      >
        <CheckCircle size={24} className="mb-2 text-emerald-700" />
        <p className="font-bold">Enquiry submitted</p>
        <p className="mt-1 leading-6">
          Our travel team will contact you to confirm availability and the final
          price.
        </p>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div>
        <h3 className="text-lg font-bold tracking-tight text-[#102941]">
          Request a quote
        </h3>
        <p className="mt-1 text-xs leading-5 text-slate-600">
          Share your contact details. No payment is required.
        </p>
      </div>
      <label className="block text-xs font-semibold text-[#425568]">
        Full name <span className="text-red-600">*</span>
        <input
          className={field}
          autoComplete="name"
          required
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          disabled={busy}
        />
      </label>
      <label className="block text-xs font-semibold text-[#425568]">
        Mobile number <span className="text-red-600">*</span>
        <div className="mt-1.5 flex min-h-11 items-center rounded-lg border border-[#dce4ea] bg-white focus-within:border-[#b78d40] focus-within:ring-2 focus-within:ring-[#b78d40]/20">
          <span className="border-r border-[#dce4ea] px-3 text-sm font-medium text-slate-600">
            +91
          </span>
          <input
            className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm font-normal outline-none"
            autoComplete="tel-national"
            type="tel"
            inputMode="numeric"
            required
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            value={mobile}
            onChange={(e) =>
              setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="10-digit number"
            disabled={busy}
          />
        </div>
      </label>
      <label className="block text-xs font-semibold text-[#425568]">
        Email (optional)
        <input
          className={field}
          autoComplete="email"
          type="email"
          maxLength={150}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email address"
          disabled={busy}
        />
      </label>
      <label className="block text-xs font-semibold text-[#425568]">
        Special requirements (optional)
        <textarea
          rows={3}
          className={field + " resize-y"}
          maxLength={300}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            kind === "hotel"
              ? "Room preference, extra bed…"
              : "Baggage, preferred seating…"
          }
          disabled={busy}
        />
      </label>
      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#c69b47] px-3 py-3 text-sm font-bold text-[#102941] hover:bg-[#e0ba70] disabled:opacity-60"
        style={{ fontWeight: 700, fontSize: 14 }}
      >
        {busy ? (
          <>
            <LoaderCircle className="animate-spin" size={17} /> Submitting…
          </>
        ) : (
          <>
            Submit enquiry <ArrowRight size={17} />
          </>
        )}
      </button>
      {whatsapp && (
        <a
          href={
            "https://wa.me/" +
            whatsapp +
            "?text=" +
            encodeURIComponent(
              [
                message,
                name.trim() ? "Name: " + name.trim() : "",
                mobile ? "Mobile: +91 " + mobile : "",
                email.trim() ? "Email: " + email.trim() : "",
              ]
                .filter(Boolean)
                .join("\n"),
            )
          }
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#19834c]/35 bg-white px-3 py-2 text-xs font-semibold text-[#147844] hover:bg-emerald-50"
        >
          <MessageCircle size={16} /> Enquire via WhatsApp
        </a>
      )}
    </form>
  );
}
