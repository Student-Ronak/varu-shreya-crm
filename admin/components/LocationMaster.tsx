"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit,
  MapPin,
  Plus,
  Power,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";

type Kind = "state" | "city";
type StateOption = { id: number; name: string; is_active: number };
type Entry = {
  id: number;
  name: string;
  is_active: number;
  state_id?: number;
  state_name?: string | null;
  state_active?: number | null;
};
type Response = {
  success: boolean;
  message?: string;
  rows: Entry[];
  stats: { total: number; active: number; inactive: number };
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
};
type Filter = { search: string; status: string; state_id: string };
const empty: Filter = { search: "", status: "", state_id: "" };
const field =
  "mt-1.5 h-10 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 text-sm text-[#102d4d] outline-none focus:border-[#1d476b] focus:ring-2 focus:ring-blue-100";
const active = (v: number | null | undefined) => Number(v) === 1;
function Badge({ value }: { value: number }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold " +
        (active(value)
          ? "bg-emerald-50 text-emerald-700"
          : "bg-slate-100 text-slate-600")
      }
    >
      <span
        className={
          "h-1.5 w-1.5 rounded-full " +
          (active(value) ? "bg-emerald-500" : "bg-slate-400")
        }
      />
      {active(value) ? "Active" : "Inactive"}
    </span>
  );
}
function Editor({
  kind,
  entry,
  states,
  endpoint,
  action,
  onClose,
  onSaved,
}: {
  kind: Kind;
  entry: Entry | null;
  states: StateOption[];
  endpoint: string;
  action: "add" | "edit" | "status";
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    lock = useRef(false);
  const [name, setName] = useState(entry?.name || "");
  const [stateId, setStateId] = useState(
    entry?.state_id ? String(entry.state_id) : "",
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const isCity = kind === "city",
    isStatus = action === "status",
    editing = action === "edit";
  const title = isCity ? "City" : "State";
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    return () => {
      if (d.open) d.close();
    };
  }, []);
  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (lock.current) return;
    setError("");
    if (!isStatus && (!name.trim() || name.trim().length > 100)) {
      setError("Enter a valid name.");
      return;
    }
    if (
      isCity &&
      action === "add" &&
      !states.some((s) => String(s.id) === stateId && active(s.is_active))
    ) {
      setError("Choose an active state.");
      return;
    }
    lock.current = true;
    setBusy(true);
    try {
      const path = isStatus
        ? endpoint + "/" + entry!.id + "/status"
        : editing
          ? endpoint + "/" + entry!.id
          : endpoint;
      const body = isStatus
        ? { is_active: active(entry!.is_active) ? 0 : 1 }
        : isCity && action === "add"
          ? { name: name.trim(), state_id: Number(stateId) }
          : { name: name.trim() };
      const result = await api<{ success: boolean; message?: string }>(path, {
        method: isStatus ? "PATCH" : editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!result.success)
        throw Error(result.message || "Unable to save record.");
      onSaved(result.message || title + " saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save record.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-label={
        isStatus ? "Change status" : (editing ? "Edit " : "Add ") + title
      }
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className="fixed inset-0 m-auto w-[94%] max-w-[500px] max-h-[85dvh] overflow-hidden rounded-xl border-0 bg-white p-0 text-[#102d4d] shadow-2xl backdrop:bg-slate-950/60"
    >
      <form onSubmit={submit} className="flex max-h-[85dvh] flex-col">
        <header className="flex shrink-0 items-center justify-between gap-3 bg-[#102d4d] px-5 py-4 text-white">
          <h2 className="text-lg font-bold">
            {isStatus
              ? (active(entry?.is_active) ? "Deactivate " : "Activate ") + title
              : (editing ? "Edit " : "Add ") + title}
          </h2>
          <button
            type="button"
            title="Close"
            aria-label="Close"
            disabled={busy}
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/20 bg-white/10"
          >
            <X size={18} />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {isStatus ? (
            <div className="space-y-3">
              <p className="text-sm leading-6">
                Are you sure you want to{" "}
                {active(entry?.is_active) ? "deactivate" : "activate"}{" "}
                <strong>{entry?.name}</strong>?
              </p>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                Existing records will not be deleted.{" "}
                {kind === "state" && active(entry?.is_active)
                  ? "Active cities must be deactivated first."
                  : isCity && !active(entry?.is_active)
                    ? "The parent state must be active."
                    : "Availability in existing active-only dropdowns may change."}
              </div>
            </div>
          ) : (
            <>
              {isCity && (
                <label className="block text-xs font-semibold text-slate-600">
                  State <span className="text-red-600">*</span>
                  {editing ? (
                    <>
                      <input
                        className={field + " bg-slate-50"}
                        value={entry?.state_name || "State #" + entry?.state_id}
                        readOnly
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        State cannot be changed for an existing city.
                      </p>
                    </>
                  ) : (
                    <select
                      className={field}
                      value={stateId}
                      required
                      onChange={(e) => setStateId(e.target.value)}
                      disabled={busy}
                    >
                      <option value="">Select state</option>
                      {states
                        .filter((s) => active(s.is_active))
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  )}
                </label>
              )}
              <label className="block text-xs font-semibold text-slate-600">
                {title} name <span className="text-red-600">*</span>
                <input
                  autoFocus
                  className={field}
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={"Enter " + kind + " name"}
                  disabled={busy}
                />
              </label>
            </>
          )}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </p>
          )}
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-slate-200 bg-slate-50 p-4">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[#102d4d] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy
              ? "Saving…"
              : isStatus
                ? "Confirm"
                : editing
                  ? "Update " + title
                  : "Save " + title}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

function Content({ kind }: { kind: Kind }) {
  const isCity = kind === "city",
    title = isCity ? "City" : "State",
    module = isCity ? "cities" : "states",
    endpoint = isCity ? "/api/city-master" : "/api/state-master";
  const { can } = useAuth();
  const canView = can(module, "can_view"),
    canAdd = can(module, "can_add"),
    canEdit = can(module, "can_edit"),
    canStatus = can(module, "can_status");
  const [draft, setDraft] = useState<Filter>(empty),
    [filter, setFilter] = useState<Filter>(empty),
    [page, setPage] = useState(1),
    [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<Response | null>(null),
    [states, setStates] = useState<StateOption[]>([]);
  const [busy, setBusy] = useState(false),
    [statesBusy, setStatesBusy] = useState(isCity),
    [statesError, setStatesError] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [modal, setModal] = useState<{
    action: "add" | "edit" | "status";
    entry: Entry | null;
  } | null>(null);
  useEffect(() => {
    if (!canView || !isCity) return;
    let cancelled = false;
    setStatesBusy(true);
    setStatesError("");
    api<{ success: boolean; states: StateOption[]; message?: string }>(
      endpoint + "/states",
    )
      .then((r) => {
        if (!r.success) throw Error(r.message || "Unable to load states.");
        if (!cancelled) setStates(r.states);
      })
      .catch((e) => {
        if (!cancelled) {
          setStates([]);
          setStatesError(
            e instanceof Error ? e.message : "Unable to load states.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setStatesBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canView, isCity, endpoint, refresh]);
  useEffect(() => {
    if (!canView) {
      setData(null);
      setModal(null);
      return;
    }
    let cancelled = false;
    setBusy(true);
    setError("");
    setData(null);
    const qs = new URLSearchParams({
      page: String(page),
      limit: "15",
      ...filter,
    });
    api<Response>(endpoint + "?" + qs)
      .then((r) => {
        if (cancelled) return;
        if (!r.success) throw Error(r.message || "Unable to load records.");
        if (page > Math.max(1, r.pagination.total_pages)) {
          setPage(Math.max(1, r.pagination.total_pages));
          return;
        }
        setData(r);
      })
      .catch((e) => {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Unable to load records.");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canView, endpoint, page, filter, refresh]);
  function apply(e: FormEvent) {
    e.preventDefault();
    setPage(1);
    setFilter({ ...draft, search: draft.search.trim() });
  }
  function change(key: keyof Filter, value: string) {
    setDraft((d) => ({ ...d, [key]: value }));
  }
  if (!canView)
    return (
      <p className="rounded-xl border bg-white p-6 text-sm text-slate-600">
        You do not have permission to view this module.
      </p>
    );
  return (
    <div className="w-full min-w-0 space-y-5 pb-8 text-[#102d4d]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title} Master</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage{" "}
            {isCity
              ? "cities and their associated states"
              : "states and their availability"}
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setRefresh((r) => r + 1)}
            disabled={busy}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw size={16} className={busy ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          {canAdd && (
            <button
              type="button"
              disabled={
                isCity &&
                (statesBusy ||
                  Boolean(statesError) ||
                  !states.some((s) => active(s.is_active)))
              }
              onClick={() => {
                setNotice("");
                setModal({ action: "add", entry: null });
              }}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#102d4d] px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Plus size={17} /> Add {title}
            </button>
          )}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Total " + (isCity ? "cities" : "states"),
            n: data?.stats.total,
            Icon: isCity ? Building2 : MapPin,
            color: "bg-blue-50 text-blue-700",
          },
          {
            label: "Active",
            n: data?.stats.active,
            Icon: CheckCircle2,
            color: "bg-emerald-50 text-emerald-700",
          },
          {
            label: "Inactive",
            n: data?.stats.inactive,
            Icon: XCircle,
            color: "bg-slate-100 text-slate-600",
          },
        ].map(({ label, n, Icon, color }) => (
          <div
            key={label}
            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div
              className={
                "grid h-12 w-12 shrink-0 place-items-center rounded-lg " + color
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
          className={
            "grid items-end gap-3 sm:grid-cols-2 " +
            (isCity
              ? "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,.8fr)_auto]"
              : "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]")
          }
        >
          <label className="text-xs font-semibold text-slate-600">
            Search
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-[18px] text-slate-400"
              />
              <input
                className={field + " pl-9"}
                maxLength={100}
                placeholder={isCity ? "City or state name" : "State name"}
                value={draft.search}
                onChange={(e) => change("search", e.target.value)}
              />
            </div>
          </label>
          {isCity && (
            <label className="text-xs font-semibold text-slate-600">
              State
              <select
                className={field}
                value={draft.state_id}
                onChange={(e) => change("state_id", e.target.value)}
                disabled={statesBusy}
              >
                <option value="">All states</option>
                {states.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {active(s.is_active) ? "" : " (Inactive)"}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-xs font-semibold text-slate-600">
            Status
            <select
              className={field}
              value={draft.status}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="1">Active</option>
              <option value="0">Inactive</option>
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              className="h-10 flex-1 rounded-lg bg-[#102d4d] px-5 text-sm font-semibold text-white"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft({ ...empty });
                setFilter({ ...empty });
                setPage(1);
                setNotice("");
              }}
              className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold"
            >
              Reset
            </button>
          </div>
        </form>
        {statesError && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {statesError}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            {notice}
          </p>
        )}
      </section>
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 p-4">
          <div>
            <h2 className="font-bold">{title} list</h2>
            <p className="text-xs text-slate-500">
              {data?.pagination.total ?? 0} matching records
            </p>
          </div>
          {busy && (
            <span role="status" className="text-xs text-slate-500">
              Loading…
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse border border-slate-200 text-left text-sm [&_th]:border [&_th]:border-slate-200 [&_td]:border [&_td]:border-slate-200">
            <thead className="bg-[#f1f5f9] text-xs font-semibold text-[#102d4d]">
              <tr>
                <th className="w-16 px-4 py-3">S.No.</th>
                <th className="px-4 py-3">{title} Name</th>
                {isCity && <th className="px-4 py-3">State Name</th>}
                <th className="w-32 px-4 py-3">Status</th>
                <th className="w-28 whitespace-nowrap px-4 py-3 text-center">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {data?.rows.map((row, i) => (
                <tr key={row.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {(page - 1) * 15 + i + 1}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {row.name}
                  </td>
                  {isCity && (
                    <td className="px-4 py-3 text-sm text-slate-600">
                      {row.state_name || "—"}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <Badge value={row.is_active} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-nowrap items-center justify-center gap-2">
                      {canEdit && (
                        <button
                          type="button"
                          title={"Edit " + title}
                          aria-label={"Edit " + row.name}
                          onClick={() =>
                            setModal({ action: "edit", entry: row })
                          }
                          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700"
                        >
                          <Edit size={16} />
                        </button>
                      )}
                      {canStatus && (
                        <button
                          type="button"
                          title={
                            active(row.is_active) ? "Deactivate" : "Activate"
                          }
                          aria-label={
                            (active(row.is_active)
                              ? "Deactivate "
                              : "Activate ") + row.name
                          }
                          onClick={() =>
                            setModal({ action: "status", entry: row })
                          }
                          className={
                            "grid h-9 w-9 shrink-0 place-items-center rounded-lg border " +
                            (active(row.is_active)
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700")
                          }
                        >
                          <Power size={16} />
                        </button>
                      )}
                      {!canEdit && !canStatus && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!busy && !error && data?.rows.length === 0 && (
          <p className="p-10 text-center text-sm text-slate-500">
            No {isCity ? "cities" : "states"} found.
          </p>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
          <span className="text-xs text-slate-500">
            Page {page} of {Math.max(1, data?.pagination.total_pages || 1)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy || page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              <ChevronLeft size={15} /> Previous
            </button>
            <button
              type="button"
              disabled={busy || page >= (data?.pagination.total_pages || 1)}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40"
            >
              Next <ChevronRight size={15} />
            </button>
          </div>
        </footer>
      </section>
      {modal && (
        <Editor
          key={modal.action + ":" + (modal.entry?.id || "new")}
          kind={kind}
          entry={modal.entry}
          states={states}
          endpoint={endpoint}
          action={modal.action}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setModal(null);
            setNotice(message);
            setRefresh((r) => r + 1);
          }}
        />
      )}
    </div>
  );
}

export default function LocationMaster({ kind }: { kind: Kind }) {
  return (
    <AdminShell>
      <Content kind={kind} />
    </AdminShell>
  );
}
