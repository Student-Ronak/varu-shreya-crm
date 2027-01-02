"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  Plane,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";

const MODULE = "general_enquiries";
const ENDPOINT = "/api/general-enquiries";
const SERVICES = [
  "Cabs & Transfers",
  "Hotels & Stays",
  "Tirth Yatra",
  "Holiday Packages",
  "Flight Enquiry",
  "Other Travel Enquiry",
];
const STATUSES = ["New", "Contacted", "Confirmed", "Closed"] as const;
type Status = (typeof STATUSES)[number];
type Enquiry = {
  id: number;
  name: string;
  mobile: string;
  email: string | null;
  service: string;
  enquiry_type: string;
  travel_date: string | null;
  travellers: string | null;
  message: string | null;
  enquiry_status: Status | null;
  created_at: string | null;
};
type Result = {
  success: boolean;
  message?: string;
  enquiries: Enquiry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
  stats: {
    total: number;
    flights: number;
    hotels: number;
    new_count: number | null;
  };
  features: { status: boolean; created_at: boolean };
};
type Filter = {
  search: string;
  service: string;
  status: string;
  date_from: string;
  date_to: string;
};
const EMPTY: Filter = {
  search: "",
  service: "",
  status: "",
  date_from: "",
  date_to: "",
};
const field =
  "h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-[#1d476b] focus:ring-2 focus:ring-blue-100";
function dateOnly(v: string | null) {
  if (!v) return "—";
  const d = new Date(v.slice(0, 10) + "T00:00:00");
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}
function dateTime(v: string | null) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      });
}
function StatusBadge({ status }: { status: Status | null }) {
  const map = {
    New: "bg-blue-50 text-blue-700",
    Contacted: "bg-amber-50 text-amber-800",
    Confirmed: "bg-emerald-50 text-emerald-700",
    Closed: "bg-slate-100 text-slate-600",
  };
  return status ? (
    <span
      className={
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold " +
        map[status]
      }
    >
      {status}
    </span>
  ) : (
    <span className="text-xs text-slate-400">—</span>
  );
}
function TypeBadge({ value }: { value: string }) {
  return (
    <span
      className={
        "inline-flex rounded-md px-2.5 py-1 text-xs font-semibold " +
        (value === "Flight Enquiry"
          ? "bg-sky-50 text-sky-800"
          : value === "Hotels & Stays"
            ? "bg-amber-50 text-amber-800"
            : "bg-slate-100 text-slate-700")
      }
    >
      {value}
    </span>
  );
}
function ContactLinks({ e }: { e: Enquiry }) {
  const valid = /^[6-9]\d{9}$/.test(e.mobile);
  return (
    <div className="flex shrink-0 flex-nowrap items-center gap-2">
      {valid && (
        <>
          <a
            href={"tel:+91" + e.mobile}
            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-[#163b60] hover:bg-slate-50"
            title="Call customer"
            aria-label="Call customer"
          >
            <Phone size={16} />
          </a>
          <a
            href={"https://wa.me/91" + e.mobile}
            target="_blank"
            rel="noopener noreferrer"
            className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700"
            title="WhatsApp customer"
            aria-label="WhatsApp customer"
          >
            <MessageCircle size={16} />
          </a>
        </>
      )}
      {e.email && (
        <a
          href={"mailto:" + e.email}
          className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-[#163b60]"
          title="Email customer"
          aria-label="Email customer"
        >
          <Mail size={16} />
        </a>
      )}
    </div>
  );
}

function Details({
  e,
  canEdit,
  onClose,
  onSaved,
}: {
  e: Enquiry;
  canEdit: boolean;
  onClose: () => void;
  onSaved: (id: number, status: Status) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [status, setStatus] = useState<Status | null>(e.enquiry_status);
  const [saving, setSaving] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    return () => {
      if (d.open) d.close();
    };
  }, []);
  async function save() {
    if (!status || !canEdit || lock.current) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        ENDPOINT + "/" + e.id + "/status",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to update status.");
      onSaved(e.id, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update status.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-label="Enquiry details"
      onCancel={(ev) => {
        ev.preventDefault();
        if (!saving) onClose();
      }}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget && !saving) onClose();
      }}
      className="fixed inset-0 m-auto w-[95%] max-w-[850px] max-h-[85dvh] overflow-hidden rounded-2xl border-0 bg-white p-0 text-[#102d4d] shadow-2xl backdrop:bg-slate-950/60"
    >
      <div className="flex max-h-[85dvh] flex-col">
        {/* Modal Header */}
        <header className="flex shrink-0 items-start justify-between gap-4 bg-[#102d4d] px-5 py-4 text-white sm:px-6">
          <div>
            <p className="text-[12px] text-slate-300">Enquiry #{e.id}</p>

            <h2 className="mt-1 text-[22px] font-bold leading-tight">
              {e.name}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <TypeBadge value={e.enquiry_type} />

              {e.enquiry_status && <StatusBadge status={e.enquiry_status} />}
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
          >
            <X size={19} />
          </button>
        </header>

        {/* Scrollable Modal Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Customer Details */}
          <section>
            <h3 className="mb-3 border-l-[3px] border-[#c69b47] pl-3 text-[15px] font-bold text-[#102d4d]">
              Customer & Travel Details
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Mobile number", e.mobile],
                ["Email", e.email || "—"],
                ["Service", e.enquiry_type],
                ["Travel date", dateOnly(e.travel_date)],
                ["Travellers", e.travellers || "—"],
                ...(e.created_at
                  ? [["Received at", dateTime(e.created_at)]]
                  : []),
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-lg border border-slate-200 bg-[#f8fafc] px-4 py-3"
                >
                  <p className="text-[11px] font-medium text-slate-500">
                    {label}
                  </p>

                  <p className="mt-1 break-words text-[13px] font-semibold leading-5 text-[#102d4d]">
                    {value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Enquiry Message */}
          <section>
            <h3 className="mb-3 border-l-[3px] border-[#c69b47] pl-3 text-[15px] font-bold text-[#102d4d]">
              Enquiry Message & Trip Details
            </h3>

            <div className="rounded-xl border border-slate-200 bg-[#f8fafc] px-4 py-3 sm:p-5">
              <p className="whitespace-pre-wrap break-words text-[13px] leading-7 text-slate-700">
                {e.message || "No message provided."}
              </p>
            </div>
          </section>

          {/* Status Management */}
          {e.enquiry_status && canEdit && (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="mb-3 border-l-[3px] border-[#c69b47] pl-3 text-[15px] font-bold">
                Enquiry Status
              </h3>

              <div className="flex flex-col items-end gap-3 sm:flex-row">
                <label className="block w-full flex-1 text-xs font-medium text-slate-600">
                  Update status
                  <select
                    value={status || ""}
                    onChange={(ev) => setStatus(ev.target.value as Status)}
                    className={field + " mt-2"}
                    disabled={saving}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={save}
                  disabled={saving || status === e.enquiry_status}
                  className="h-10 w-full shrink-0 rounded-lg bg-[#102d4d] px-5 text-[13px] font-semibold text-white transition hover:bg-[#21476a] disabled:opacity-50 sm:w-auto"
                >
                  {saving ? "Saving…" : "Save Status"}
                </button>
              </div>

              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-md bg-red-50 p-3 text-xs text-red-700"
                >
                  {error}
                </p>
              )}
            </section>
          )}
        </div>

        {/* Fixed Modal Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#f8fafc] px-4 py-3 sm:px-6">
          <ContactLinks e={e} />

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 bg-white px-5 text-[13px] font-semibold text-[#102d4d] transition hover:bg-slate-100 disabled:opacity-50"
          >
            Close
          </button>
        </footer>
      </div>
    </dialog>
  );
}
function Content() {
  const { can } = useAuth();
  const canView = can(MODULE, "can_view"),
    canEdit = can(MODULE, "can_edit");
  const [draft, setDraft] = useState<Filter>(EMPTY),
    [filters, setFilters] = useState<Filter>(EMPTY);
  const [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0),
    [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<Enquiry | null>(null);
  useEffect(() => {
    if (!canView) {
      setResult(null);
      setSelected(null);
      return;
    }
    let cancelled = false;
    setBusy(true);
    setError("");
    setResult(null);
    const qs = new URLSearchParams({
      page: String(page),
      limit: "10",
      ...filters,
    });
    api<Result>(ENDPOINT + "?" + qs.toString())
      .then((r) => {
        if (cancelled) return;
        if (!r.success) throw Error(r.message || "Unable to fetch enquiries.");
        if (page > Math.max(1, r.pagination.total_pages)) {
          setPage(Math.max(1, r.pagination.total_pages));
          return;
        }
        setResult(r);
      })
      .catch((e) => {
        if (!cancelled)
          setError(
            e instanceof Error ? e.message : "Unable to fetch enquiries.",
          );
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canView, page, filters, refresh]);
  function apply(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setFilters({ ...draft, search: draft.search.trim() });
  }
  function change<K extends keyof Filter>(k: K, v: Filter[K]) {
    setDraft((d) => ({ ...d, [k]: v }));
  }
  if (!canView)
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        You do not have permission to view general enquiries.
      </div>
    );
  const stats = [
    {
      label: "Total enquiries",
      n: result?.stats.total,
      Icon: MessageSquareText,
      color: "bg-blue-50 text-blue-700",
    },
    {
      label: "Flight enquiries",
      n: result?.stats.flights,
      Icon: Plane,
      color: "bg-sky-50 text-sky-700",
    },
    {
      label: "Hotel enquiries",
      n: result?.stats.hotels,
      Icon: Building2,
      color: "bg-amber-50 text-amber-800",
    },
    ...(result?.features.status
      ? [
          {
            label: "New enquiries",
            n: result.stats.new_count,
            Icon: Users,
            color: "bg-emerald-50 text-emerald-700",
          },
        ]
      : []),
  ];
  return (
    <div className="space-y-5 pb-8 text-[#102d4d]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            General Enquiries
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage website, flight and hotel enquiries in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefresh((v) => v + 1)}
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          <RefreshCw size={16} className={busy ? "animate-spin" : ""} /> Refresh
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, n, Icon, color }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div
              className={
                "grid h-12 w-12 shrink-0 place-items-center rounded-xl " + color
              }
            >
              <Icon size={23} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{n ?? "—"}</p>
            </div>
          </div>
        ))}
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <form
          onSubmit={apply}
          className="grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-6"
        >
          <label className="xl:col-span-2">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Search
            </span>
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-3 text-slate-400"
              />
              <input
                maxLength={150}
                className={field + " pl-9"}
                value={draft.search}
                onChange={(e) => change("search", e.target.value)}
                placeholder="Name, mobile, email or message"
              />
            </div>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Service
            </span>
            <select
              className={field}
              value={draft.service}
              onChange={(e) => change("service", e.target.value)}
            >
              <option value="">All services</option>
              {SERVICES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Travel date from
            </span>
            <input
              type="date"
              className={field}
              value={draft.date_from}
              onChange={(e) => change("date_from", e.target.value)}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Travel date to
            </span>
            <input
              type="date"
              className={field}
              min={draft.date_from || undefined}
              value={draft.date_to}
              onChange={(e) => change("date_to", e.target.value)}
            />
          </label>
          {result?.features.status && (
            <label>
              <span className="mb-1 block text-xs font-semibold text-slate-600">
                Status
              </span>
              <select
                className={field}
                value={draft.status}
                onChange={(e) => change("status", e.target.value)}
              >
                <option value="">All statuses</option>
                {STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 flex-1 rounded-lg bg-[#102d4d] px-3 text-sm font-semibold text-white"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft({ ...EMPTY });
                setFilters({ ...EMPTY });
                setPage(1);
              }}
              className="h-10 rounded-lg border border-slate-200 px-3 text-sm font-semibold"
            >
              Reset
            </button>
          </div>
        </form>
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </section>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <h2 className="font-bold">Enquiry list</h2>
            <p className="text-xs text-slate-500">
              {result?.pagination.total ?? 0} matching enquiries
            </p>
          </div>
          {busy && (
            <span role="status" className="text-xs text-slate-500">
              Loading…
            </span>
          )}
        </div>
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[880px] border-collapse border border-slate-200 text-left text-sm [&_th]:border [&_th]:border-slate-200 [&_td]:border [&_td]:border-slate-200">
            <thead className="bg-[#f1f5f9] text-xs font-semibold text-[#102d4d]">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Travel details</th>
                <th className="px-4 py-3">Message</th>
                {result?.features.created_at && (
                  <th className="px-4 py-3">Received</th>
                )}
                {result?.features.status && (
                  <th className="px-4 py-3">Status</th>
                )}
                <th className="min-w-[185px] whitespace-nowrap px-4 py-3">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result?.enquiries.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50/80">
                  <td className="px-4 py-4">
                    <p className="font-bold text-slate-900">{e.name}</p>
                    <p className="mt-1 text-xs text-slate-600">{e.mobile}</p>
                    {e.email && (
                      <p
                        className="max-w-[180px] truncate text-xs text-slate-500"
                        title={e.email}
                      >
                        {e.email}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <TypeBadge value={e.enquiry_type} />
                  </td>
                  <td className="px-4 py-4">
                    <p className="flex items-center gap-1 text-xs">
                      <CalendarDays size={13} />
                      {dateOnly(e.travel_date)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {e.travellers || "—"} travellers
                    </p>
                  </td>
                  <td className="px-4 py-4">
                    <p className="max-w-[230px] line-clamp-2 break-words text-xs leading-5 text-slate-600">
                      {e.message || "—"}
                    </p>
                  </td>
                  {result.features.created_at && (
                    <td className="px-4 py-4 text-xs">
                      {dateTime(e.created_at)}
                    </td>
                  )}
                  {result.features.status && (
                    <td className="px-4 py-4">
                      <StatusBadge status={e.enquiry_status} />
                    </td>
                  )}
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex flex-nowrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(e)}
                        title="View Enquiry"
                        aria-label="View Enquiry"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100"
                      >
                        <Eye size={16} />
                      </button>

                      <ContactLinks e={e} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="divide-y divide-slate-100 lg:hidden">
          {result?.enquiries.map((e) => (
            <article key={e.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{e.name}</p>
                  <p className="text-xs text-slate-500">{e.mobile}</p>
                </div>
                <TypeBadge value={e.enquiry_type} />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <CalendarDays size={14} />
                {dateOnly(e.travel_date)} · {e.travellers || "—"} travellers
                <StatusBadge status={e.enquiry_status} />
              </div>
              <p className="line-clamp-2 break-words text-sm text-slate-600">
                {e.message || "—"}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ContactLinks e={e} />
                <button
                  type="button"
                  onClick={() => setSelected(e)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold"
                >
                  <Eye size={15} /> View details
                </button>
              </div>
            </article>
          ))}
        </div>
        {!busy && !error && result?.enquiries.length === 0 && (
          <div className="p-12 text-center text-sm text-slate-500">
            No enquiries match these filters.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4">
          <span className="text-xs text-slate-500">
            Page {page} of {Math.max(1, result?.pagination.total_pages || 1)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft size={15} /> Previous
            </button>
            <button
              type="button"
              disabled={busy || page >= (result?.pagination.total_pages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>
      {selected && (
        <Details
          key={selected.id}
          e={selected}
          canEdit={canEdit}
          onClose={() => setSelected(null)}
          onSaved={(id, status) => {
            setSelected((s) =>
              s?.id === id ? { ...s, enquiry_status: status } : s,
            );
            setRefresh((r) => r + 1);
          }}
        />
      )}
    </div>
  );
}
export default function GeneralEnquiriesPage() {
  return (
    <AdminShell>
      <Content />
    </AdminShell>
  );
}
