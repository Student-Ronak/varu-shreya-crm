"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Hotel, Plus, Search, Pencil, Trash2, RefreshCcw } from "lucide-react";
const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");
const url = (f: string) =>
  /^https?:\/\//i.test(f)
    ? f
    : `${API_BASE}/uploads/hotels/${encodeURIComponent(f.replace(/\\/g, "/").split("/").pop() || "")}`;
type Item = {
  id: number;
  hotel_code: string;
  hotel_name: string;
  hotel_category: string;
  star_rating: number | null;
  state_id: number;
  city_id: number;
  state_name: string | null;
  city_name: string | null;
  cover_image: string | null;
  is_featured: number;
  is_active: number;
  image_count: number;
  room_type_count: number;
  starting_price: number | null;
};
type Opt = { id: number; name: string };
function List() {
  const { can } = useAuth(),
    canView = can("hotels", "can_view"),
    canAdd = can("hotels", "can_add"),
    canEdit = can("hotels", "can_edit"),
    canDelete = can("hotels", "can_delete");
  const [items, setItems] = useState<Item[]>([]),
    [states, setStates] = useState<Opt[]>([]),
    [cities, setCities] = useState<Opt[]>([]),
    [q, setQ] = useState(""),
    [state, setState] = useState(""),
    [city, setCity] = useState(""),
    [status, setStatus] = useState("all"),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [deleting, setDeleting] = useState<number | null>(null),
    [revision, setRevision] = useState(0);
  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!canView) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const r = await api<{
          success: boolean;
          hotels: Item[];
          message?: string;
        }>("/api/hotels", { signal });
        if (!r.success) throw Error(r.message || "Unable to load hotels");
        if (!signal?.aborted) setItems(r.hotels || []);
      } catch (e) {
        if (!signal?.aborted)
          setError(e instanceof Error ? e.message : "Unable to load hotels");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [canView],
  );
  useEffect(() => {
    const c = new AbortController();
    void load(c.signal);
    return () => c.abort();
  }, [load, revision]);
  useEffect(() => {
    if (canView)
      api<{ states: Opt[] }>("/api/hotels/lookups")
        .then((x) => setStates(x.states || []))
        .catch(() => {});
  }, [canView]);
  useEffect(() => {
    if (!state) {
      setCities([]);
      return;
    }
    api<{ cities: Opt[] }>(`/api/hotels/cities?state_id=${state}`)
      .then((r) => setCities(r.cities || []))
      .catch(() => {});
  }, [state]);
  const filtered = useMemo(
    () =>
      items.filter(
        (h) =>
          (!q ||
            [h.hotel_name, h.hotel_code, h.city_name || ""].some((v) =>
              v.toLowerCase().includes(q.toLowerCase()),
            )) &&
          (!state || String(h.state_id) === state) &&
          (!city || String(h.city_id) === city) &&
          (status === "all" ||
            Boolean(Number(h.is_active)) === (status === "active")),
      ),
    [items, q, state, city, status],
  );
  const remove = async (h: Item) => {
    if (
      !canDelete ||
      !window.confirm(
        `Delete ${h.hotel_name}? All room types, photos and amenities linked to this hotel will be deleted.`,
      )
    )
      return;
    setDeleting(h.id);
    setError("");
    try {
      const r = await api<{ success: boolean; message?: string }>(
        `/api/hotels/${h.id}`,
        { method: "DELETE" },
      );
      if (!r.success) throw Error(r.message || "Unable to delete");
      setRevision((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeleting(null);
    }
  };
  if (!canView)
    return (
      <div className="rounded-xl bg-white p-6 text-red-600">
        Access denied: hotels view permission missing.
      </div>
    );
  return (
    <div className="w-full min-w-0 space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Hotel size={25} /> Hotel Master
          </h1>
          <p className="text-sm text-slate-500">
            Manage hotel listings, rooms, photos, amenities and pricing
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="rounded-lg border bg-white px-3 py-2"
            onClick={() => setRevision((v) => v + 1)}
            title="Refresh"
          >
            <RefreshCcw size={18} />
          </button>
          {canAdd && (
            <Link
              href="/hotels/add"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus size={17} /> Add Hotel
            </Link>
          )}
        </div>
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}
      <div className="grid gap-3 rounded-xl border bg-white p-4 md:grid-cols-4">
        <label className="relative">
          <Search
            className="absolute left-3 top-2.5 text-slate-400"
            size={17}
          />
          <input
            className="w-full rounded-lg border p-2 pl-9 text-sm"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search hotel / code / city"
          />
        </label>
        <select
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setCity("");
          }}
          className="rounded-lg border p-2 text-sm"
        >
          <option value="">All States</option>
          {states.map((s) => (
            <option value={s.id} key={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border p-2 text-sm"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          disabled={!state}
        >
          <option value="">All Cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          className="rounded-lg border p-2 text-sm"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="min-w-[900px] w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {[
                "Hotel",
                "Location",
                "Category",
                "Rooms",
                "Starting Price",
                "Gallery",
                "Status",
                "Actions",
              ].map((x) => (
                <th key={x} className="px-4 py-3 font-semibold">
                  {x}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {!loading &&
              filtered.map((h) => (
                <tr key={h.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {h.cover_image ? (
                        <img
                          src={url(h.cover_image)}
                          alt={h.hotel_name}
                          className="h-12 w-16 rounded object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-16 items-center justify-center rounded bg-slate-100 text-slate-400">
                          <Hotel />
                        </div>
                      )}
                      <div>
                        <b>{h.hotel_name}</b>
                        <p className="text-xs text-slate-500">
                          {h.hotel_code}
                          {Number(h.is_featured) === 1 ? " · Featured" : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {[h.city_name, h.state_name].filter(Boolean).join(", ")}
                  </td>
                  <td className="px-4 py-3 capitalize">
                    {h.hotel_category}
                    {h.star_rating ? ` · ${h.star_rating}★` : ""}
                  </td>
                  <td className="px-4 py-3">{h.room_type_count}</td>
                  <td className="px-4 py-3">
                    {h.starting_price == null
                      ? "—"
                      : `₹${Number(h.starting_price).toLocaleString("en-IN")}`}
                  </td>
                  <td className="px-4 py-3">{h.image_count}/5</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${Number(h.is_active) === 1 ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-600"}`}
                    >
                      {Number(h.is_active) === 1 ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      {canEdit && (
                        <Link
                          href={`/hotels/edit/${h.id}`}
                          className="text-blue-600"
                          title="Edit hotel"
                        >
                          <Pencil size={17} />
                        </Link>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => remove(h)}
                          disabled={deleting === h.id}
                          className="text-red-600 disabled:opacity-40"
                          title="Delete hotel"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            {loading ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  Loading hotels...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-slate-500">
                  No hotels found
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate-500">
        Showing {filtered.length} of {items.length} hotels
      </p>
    </div>
  );
}
export default function HotelsPage() {
  return (
    <AdminShell>
      <List />
    </AdminShell>
  );
}
