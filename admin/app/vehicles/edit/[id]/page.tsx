"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  CarFront,
  Save,
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type VehicleForm = {
  registration_number: string;
  vehicle_name: string;
  vehicle_type: string;
  seating_capacity: string;
  owner_type: string;
  owner_name: string;
  owner_phone: string;
  model_year: string;
  registration_expiry: string;
  insurance_expiry: string;
  permit_expiry: string;
};

type Vehicle = VehicleForm & {
  id: number;
  image: string | null;
  is_active: number;
};

type VehicleResponse = {
  success: boolean;
  vehicle: Vehicle;
  message?: string;
};

const initialForm: VehicleForm = {
  registration_number: "",
  vehicle_name: "",
  vehicle_type: "other",
  seating_capacity: "",
  owner_type: "attached",
  owner_name: "",
  owner_phone: "",
  model_year: "",
  registration_expiry: "",
  insurance_expiry: "",
  permit_expiry: "",
};

const inputClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

function dateValue(value: unknown): string {
  if (!value) return "";
  const text = String(value);
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : "";
}

function imageUrl(value: string | null) {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  const path = value
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "");
  return `${API_URL}/uploads/${path.startsWith("vehicles/") ? path : `vehicles/${path}`}`;
}

function EditVehicleContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { can } = useAuth();
  const allowed = can("vehicles", "can_edit");

  const [form, setForm] = useState<VehicleForm>(initialForm);
  const [image, setImage] = useState<File | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }

    if (!/^\d+$/.test(id || "")) {
      setLoadError("Invalid vehicle ID.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    async function loadVehicle() {
      try {
        setLoading(true);
        setLoadError("");

        const response = await api<VehicleResponse>(`/api/vehicles/${id}`, {
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        if (!response.success || !response.vehicle) {
          throw new Error(response.message || "Vehicle not found.");
        }

        const v = response.vehicle;

        setForm({
          registration_number: v.registration_number || "",
          vehicle_name: v.vehicle_name || "",
          vehicle_type: v.vehicle_type || "other",
          seating_capacity:
            v.seating_capacity == null ? "" : String(v.seating_capacity),
          owner_type: v.owner_type || "attached",
          owner_name: v.owner_name || "",
          owner_phone: v.owner_phone || "",
          model_year: v.model_year == null ? "" : String(v.model_year),
          registration_expiry: dateValue(v.registration_expiry),
          insurance_expiry: dateValue(v.insurance_expiry),
          permit_expiry: dateValue(v.permit_expiry),
        });

        setExistingImage(v.image || null);
      } catch (err) {
        if (!controller.signal.aborted) {
          setLoadError(
            err instanceof Error ? err.message : "Unable to load vehicle.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadVehicle();
    return () => controller.abort();
  }, [id, allowed]);

  useEffect(() => {
    if (!image) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setError("Image must be JPG, PNG or WEBP, maximum 2 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || saving || loading || loadError) return;

    setError("");

    if (!form.registration_number.trim() || !form.vehicle_name.trim()) {
      setError("Registration number and vehicle name are required.");
      return;
    }

    if (
      form.owner_phone.trim() &&
      !/^[6-9]\d{9}$/.test(form.owner_phone.trim())
    ) {
      setError("Enter a valid 10-digit owner phone number.");
      return;
    }

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      data.append(key, value.trim());
    });

    if (image) {
      data.append("image", image);
    } else if (existingImage) {
      data.append("existing_image", existingImage);
    }

    try {
      setSaving(true);

      const response = await api<{ success: boolean; message?: string }>(
        `/api/vehicles/${id}`,
        { method: "PUT", body: data },
      );

      if (response.success === false) {
        throw new Error(response.message || "Unable to update vehicle.");
      }

      router.replace("/vehicles");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update vehicle.",
      );
    } finally {
      setSaving(false);
    }
  }

  const shownImage = preview || imageUrl(existingImage);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/vehicles"
          aria-label="Back to vehicles"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft size={19} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Vehicle</h1>
          <p className="mt-1 text-sm text-slate-500">
            Update vehicle information and documents.
          </p>
        </div>
      </div>

      {!allowed ? (
        <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700">
          You do not have permission to edit vehicles.
        </div>
      ) : loading ? (
        <div className="flex min-h-60 items-center justify-center gap-3 rounded-2xl bg-white text-sm text-slate-500">
          <Loader2 className="animate-spin text-blue-600" size={20} />
          Loading vehicle...
        </div>
      ) : loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {loadError}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 px-5 py-4 sm:px-7">
            <h2 className="font-semibold text-slate-900">
              Vehicle Information
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Update the required details below.
            </p>
          </div>

          <div className="space-y-7 p-5 sm:p-7">
            {error && (
              <div
                role="alert"
                className="flex gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className={labelClass}>Vehicle Image (Optional)</label>
              <div className="flex flex-wrap items-center gap-5">
                <div className="relative flex h-24 w-28 items-center justify-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
                  {shownImage ? (
                    <Image
                      src={shownImage}
                      alt="Vehicle"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <CarFront size={36} className="text-slate-400" />
                  )}
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="vehicle-image"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Camera size={17} /> Change Image
                  </label>
                  <input
                    id="vehicle-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImage}
                    className="hidden"
                  />
                  <p className="text-xs text-slate-400">
                    JPG, PNG, WEBP · Max 2 MB
                  </p>
                  {image && (
                    <button
                      type="button"
                      onClick={() => setImage(null)}
                      className="flex items-center gap-1 text-xs text-red-600"
                    >
                      <X size={13} /> Cancel New Image
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Registration Number <span className="text-red-500">*</span>
                </label>
                <input
                  name="registration_number"
                  required
                  maxLength={30}
                  value={form.registration_number}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Vehicle Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="vehicle_name"
                  required
                  maxLength={150}
                  value={form.vehicle_name}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Vehicle Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="vehicle_type"
                  value={form.vehicle_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="sedan">Sedan</option>
                  <option value="suv">SUV</option>
                  <option value="tempo_traveller">Tempo Traveller</option>
                  <option value="bus">Bus</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Seating Capacity</label>
                <input
                  name="seating_capacity"
                  type="number"
                  min={1}
                  max={999}
                  value={form.seating_capacity}
                  onChange={handleChange}
                  placeholder="e.g. 7"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Ownership Type <span className="text-red-500">*</span>
                </label>
                <select
                  name="owner_type"
                  value={form.owner_type}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="own">Own</option>
                  <option value="attached">Attached</option>
                  <option value="vendor">Vendor</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Model Year</label>
                <input
                  name="model_year"
                  type="number"
                  min={1900}
                  max={2100}
                  value={form.model_year}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Owner Name</label>
                <input
                  name="owner_name"
                  maxLength={150}
                  value={form.owner_name}
                  onChange={handleChange}
                  placeholder="Owner name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Owner Phone</label>
                <input
                  name="owner_phone"
                  type="tel"
                  maxLength={10}
                  value={form.owner_phone}
                  onChange={handleChange}
                  placeholder="Owner mobile number"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="font-semibold text-slate-900">
                Document Expiry Dates
              </h3>
              <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
                {[
                  ["registration_expiry", "Registration Expiry"],
                  ["insurance_expiry", "Insurance Expiry"],
                  ["permit_expiry", "Permit Expiry"],
                ].map(([key, title]) => (
                  <div key={key}>
                    <label className={labelClass}>{title}</label>
                    <input
                      type="date"
                      name={key}
                      value={form[key as keyof VehicleForm]}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
            <Link
              href="/vehicles"
              className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Updating..." : "Update Vehicle"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function EditVehiclePage() {
  return (
    <AdminShell>
      <EditVehicleContent />
    </AdminShell>
  );
}
