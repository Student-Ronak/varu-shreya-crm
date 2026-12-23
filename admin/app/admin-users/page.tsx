"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Staff = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role_id: number;
  role_name: string;
  role_code: string;
  is_active: number;
  created_at: string;
  last_login: string | null;
};
type Role = {
  id: number;
  role_name: string;
  role_code: string;
  is_active: number;
};
type FormState = {
  name: string;
  email: string;
  phone: string;
  password: string;
  role_id: string;
  is_active: boolean;
};
const empty: FormState = {
  name: "",
  email: "",
  phone: "",
  password: "",
  role_id: "",
  is_active: true,
};
const field =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500";
function StaffContent() {
  const { admin } = useAuth();
  const [staff, setStaff] = useState<Staff[]>([]),
    [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false);
  const [error, setError] = useState(""),
    [query, setQuery] = useState("");
  const [editing, setEditing] = useState<number | null>(null),
    [form, setForm] = useState<FormState | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [a, b] = await Promise.all([
        api<{ success: boolean; staff: Staff[] }>(
          "/api/staff-management/staff",
        ),
        api<{ success: boolean; roles: Role[] }>("/api/staff-management/roles"),
      ]);
      if (!a.success || !b.success)
        throw new Error("Unable to load staff or roles");
      setStaff(a.staff);
      setRoles(
        b.roles.filter(
          (r) => r.role_code !== "super_admin" && Boolean(r.is_active),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load staff");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const filtered = useMemo(
    () =>
      staff.filter((s) =>
        [s.name, s.email, s.phone || "", s.role_name]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
      ),
    [staff, query],
  );
  function openNew() {
    setEditing(null);
    setForm({ ...empty });
    setError("");
  }
  function openEdit(s: Staff) {
    if (s.role_code === "super_admin") return;
    setEditing(s.id);
    setForm({
      name: s.name,
      email: s.email,
      phone: s.phone || "",
      password: "",
      role_id: String(s.role_id),
      is_active: Boolean(s.is_active),
    });
    setError("");
  }
  function change(key: keyof FormState, val: string | boolean) {
    setForm((f) => (f ? { ...f, [key]: val } : f));
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        role_id: Number(form.role_id),
        phone: form.phone.trim() || null,
        ...(editing && form.password === "" ? { password: undefined } : {}),
      };
      const response = await api<{ success: boolean; message?: string }>(
        editing
          ? `/api/staff-management/staff/${editing}`
          : "/api/staff-management/staff",
        { method: editing ? "PUT" : "POST", body: JSON.stringify(payload) },
      );
      if (!response.success)
        throw new Error(response.message || "Unable to save staff");
      setForm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save staff");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold capatalise tracking-wider text-blue-600">
            Team administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Staff Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage staff accounts and assign roles.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/roles"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold"
          >
            <ShieldCheck size={16} /> Roles & Permissions
          </Link>
          <button
            onClick={openNew}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white"
          >
            <Plus size={16} /> Add Staff
          </button>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Users size={17} className="text-blue-600" /> Staff Accounts{" "}
            <span className="rounded bg-slate-100 px-2 text-xs">
              {staff.length}
            </span>
          </div>
          <div className="flex gap-2">
            <div className="flex items-center gap-2 rounded-lg border px-3">
              <Search size={15} className="text-slate-400" />
              <input
                aria-label="Search staff"
                className="h-9 w-52 max-w-full text-sm outline-none"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search staff..."
              />
            </div>
            <button
              onClick={() => void load()}
              className="rounded-lg border px-3"
              aria-label="Refresh"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    Loading staff...
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-500">{s.email}</div>
                    </td>
                    <td className="px-4 py-3">{s.phone || "—"}</td>
                    <td className="px-4 py-3">{s.role_name}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-1 text-xs font-semibold ${s.is_active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                      >
                        {s.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {s.role_code === "super_admin" ? (
                        <span className="text-xs text-slate-400">
                          Protected
                        </span>
                      ) : (
                        <button
                          onClick={() => openEdit(s)}
                          className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold hover:bg-blue-50"
                        >
                          <Pencil size={13} /> Edit
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
              {!loading && !filtered.length && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No matching staff
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {form && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setForm(null);
          }}
        >
          <form
            onSubmit={save}
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">
                {editing ? "Edit Staff" : "Add Staff"}
              </h2>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold">
                Full Name *
                <input
                  required
                  maxLength={120}
                  className={`${field} mt-1`}
                  value={form.name}
                  onChange={(e) => change("name", e.target.value)}
                />
              </label>
              <label className="text-xs font-semibold">
                Email *
                <input
                  required
                  type="email"
                  className={`${field} mt-1`}
                  value={form.email}
                  onChange={(e) => change("email", e.target.value)}
                />
              </label>
              <label className="text-xs font-semibold">
                Phone
                <input
                  maxLength={20}
                  className={`${field} mt-1`}
                  value={form.phone}
                  onChange={(e) => change("phone", e.target.value)}
                />
              </label>
              <label className="text-xs font-semibold">
                Password {editing ? "(leave blank to keep)" : "*"}
                <input
                  type="password"
                  minLength={8}
                  required={!editing}
                  className={`${field} mt-1`}
                  value={form.password}
                  onChange={(e) => change("password", e.target.value)}
                />
              </label>
              <label className="text-xs font-semibold">
                Role *
                <select
                  required
                  className={`${field} mt-1`}
                  value={form.role_id}
                  onChange={(e) => change("role_id", e.target.value)}
                >
                  <option value="">Select role</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.role_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-2 self-end pb-3 text-sm">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => change("is_active", e.target.checked)}
                />{" "}
                Active account
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setForm(null)}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Staff"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
export default function StaffPage() {
  return (
    <AdminShell>
      <StaffContent />
    </AdminShell>
  );
}
