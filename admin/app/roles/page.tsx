"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, RefreshCw, Save, ShieldCheck } from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { api } from "@/lib/api";
type Role = {
  id: number;
  role_name: string;
  role_code: string;
  description: string | null;
  is_active: number;
  staff_count: number;
};
type ModuleRow = {
  id: number;
  module_name: string;
  module_key: string;
  route: string | null;
  can_view: number;
  can_add: number;
  can_edit: number;
  can_delete: number;
  can_status: number;
};
const flags = [
  "can_view",
  "can_add",
  "can_edit",
  "can_delete",
  "can_status",
] as const;
function RolesContent() {
  const [roles, setRoles] = useState<Role[]>([]),
    [role, setRole] = useState<Role | null>(null),
    [rows, setRows] = useState<ModuleRow[]>([]);
  const [newRole, setNewRole] = useState(false),
    [editRole, setEditRole] = useState(false),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [description, setDescription] = useState("");
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [saving, setSaving] = useState(false),
    [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<{ success: boolean; roles: Role[] }>(
        "/api/staff-management/roles",
      );
      if (!result.success) throw new Error("Unable to load roles");
      setRoles(result.roles);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load roles");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function selectRole(next: Role) {
    setRole(next);
    setError("");
    setMessage("");
    setNewRole(false);
    setEditRole(false);
    try {
      const result = await api<{ success: boolean; modules: ModuleRow[] }>(
        `/api/staff-management/roles/${next.id}/permissions`,
      );
      if (!result.success) throw new Error("Unable to load permissions");
      setRows(result.modules);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load permissions");
    }
  }
  function toggle(id: number, key: (typeof flags)[number], checked: boolean) {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [key]: checked ? 1 : 0 } : r)),
    );
  }
  async function save() {
    if (!role || role.role_code === "super_admin" || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        `/api/staff-management/roles/${role.id}/permissions`,
        {
          method: "PUT",
          body: JSON.stringify({
            permissions: rows.map((r) => ({
              module_id: r.id,
              ...Object.fromEntries(flags.map((f) => [f, Boolean(r[f])])),
            })),
          }),
        },
      );
      if (!result.success) throw new Error(result.message || "Unable to save");
      setMessage(result.message || "Permissions saved");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to save");
    } finally {
      setSaving(false);
    }
  }
  function startEditRole() {
    if (!role || role.role_code === "super_admin") return;
    setName(role.role_name);
    setDescription(role.description || "");
    setEditRole(true);
    setNewRole(false);
    setError("");
  }
  async function saveRoleDetails(e: FormEvent) {
    e.preventDefault();
    if (!role || saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        `/api/staff-management/roles/${role.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            role_name: name,
            description,
            is_active: Boolean(role.is_active),
          }),
        },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to save role");
      setRole({ ...role, role_name: name, description });
      setEditRole(false);
      await load();
      setMessage("Role updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save role");
    } finally {
      setSaving(false);
    }
  }
  async function create(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await api<{ success: boolean; message?: string }>(
        "/api/staff-management/roles",
        {
          method: "POST",
          body: JSON.stringify({
            role_name: name,
            role_code: code,
            description,
          }),
        },
      );
      if (!result.success)
        throw new Error(result.message || "Unable to create role");
      setNewRole(false);
      setName("");
      setCode("");
      setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create role");
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
            Access Management
          </p>
          <h1 className="text-2xl font-bold">Roles & Permissions</h1>
          <p className="mt-1 text-sm text-slate-500">
            Module access for each staff role.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin-users"
            className="inline-flex h-9 items-center gap-2 rounded-lg border bg-white px-3 text-sm"
          >
            <ArrowLeft size={15} /> Staff
          </Link>
          <button
            onClick={() => setNewRole((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white"
          >
            <Plus size={15} /> New Role
          </button>
        </div>
      </div>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </p>
      )}
      {editRole && role && (
        <form
          onSubmit={saveRoleDetails}
          className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-4"
        >
          <input
            required
            maxLength={100}
            className="h-10 min-w-[180px] flex-1 rounded-lg border px-3 text-sm"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Role name"
          />
          <input
            maxLength={255}
            className="h-10 min-w-[180px] flex-1 rounded-lg border px-3 text-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
          />
          <button
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Save Role
          </button>
          <button
            type="button"
            onClick={() => setEditRole(false)}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Cancel
          </button>
        </form>
      )}
      {newRole && (
        <form
          onSubmit={create}
          className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <input
            required
            maxLength={100}
            className="h-10 rounded-lg border px-3 text-sm"
            placeholder="Role name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            required
            pattern="[a-z][a-z0-9_]+"
            className="h-10 rounded-lg border px-3 text-sm"
            placeholder="role_code"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
            }
          />
          <input
            maxLength={255}
            className="h-10 rounded-lg border px-3 text-sm"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <button
            disabled={saving}
            className="h-10 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white"
          >
            Create
          </button>
        </form>
      )}
      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-xl border bg-white">
          <div className="flex items-center justify-between border-b px-4 py-3 text-sm font-bold">
            Roles{" "}
            <button onClick={() => void load()} aria-label="Refresh roles">
              <RefreshCw size={15} />
            </button>
          </div>
          <div className="p-2">
            {loading ? (
              <p className="p-3 text-sm">Loading...</p>
            ) : (
              roles.map((r) => (
                <button
                  key={r.id}
                  onClick={() => void selectRole(r)}
                  className={`mb-1 flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm ${role?.id === r.id ? "bg-blue-50 text-blue-700" : "hover:bg-slate-50"}`}
                >
                  <span>
                    <span className="block font-semibold">{r.role_name}</span>
                    <span className="text-xs text-slate-400">
                      {r.staff_count} accounts
                    </span>
                  </span>
                  {r.role_code === "super_admin" && <ShieldCheck size={17} />}
                </button>
              ))
            )}
          </div>
        </aside>
        <section className="min-w-0 overflow-hidden rounded-xl border bg-white">
          <div className="flex items-center justify-between gap-3 border-b p-4">
            <div>
              <h2 className="font-bold">
                {role ? `${role.role_name} Permissions` : "Select a role"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Super Admin is protected. Checkboxes save access for selected
                role.
              </p>
            </div>
            {role && role.role_code !== "super_admin" && (
              <div className="flex gap-2">
                <button
                  onClick={startEditRole}
                  className="rounded-lg border px-3 py-2 text-xs font-semibold"
                >
                  Edit Role
                </button>
                <button
                  onClick={() => void save()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Save size={14} />
                  {saving ? "Saving..." : "Save Permissions"}
                </button>
              </div>
            )}
          </div>
          {role ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Module</th>
                    {["View", "Add", "Edit", "Delete", "Status"].map((k) => (
                      <th key={k} className="px-3 py-3 text-center">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <span className="font-semibold">{row.module_name}</span>
                        {/* <span className="block text-[11px] text-slate-400">
                          {row.route || row.module_key}
                        </span> */}
                      </td>
                      {flags.map((flag) => (
                        <td key={flag} className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${row.module_name} ${flag}`}
                            checked={
                              role.role_code === "super_admin"
                                ? true
                                : Boolean(row[flag])
                            }
                            disabled={role.role_code === "super_admin"}
                            onChange={(e) =>
                              toggle(row.id, flag, e.target.checked)
                            }
                            className="h-4 w-4 accent-blue-600"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-14 text-center text-sm text-slate-500">
              Choose a role to configure access.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
export default function RolesPage() {
  return (
    <AdminShell>
      <RolesContent />
    </AdminShell>
  );
}
