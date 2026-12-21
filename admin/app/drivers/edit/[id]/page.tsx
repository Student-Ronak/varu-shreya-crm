"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  Camera,
  Save,
  UserRound,
  X,
  AlertCircle,
  Loader2,
} from "lucide-react";

import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

// ============================================
// TYPES
// ============================================

type Driver = {
  id: number;
  name: string;
  phone: string;
  alternate_phone: string | null;
  email: string | null;
  licence_number: string;
  photo: string | null;
  is_active: number | boolean;
};

type DriverResponse = {
  success: boolean;
  message?: string;
  driver: Driver;
};

type DriverForm = {
  name: string;
  phone: string;
  alternate_phone: string;
  email: string;
  licence_number: string;
  password: string;
  is_active: string;
};

const initialForm: DriverForm = {
  name: "",
  phone: "",
  alternate_phone: "",
  email: "",
  licence_number: "",
  password: "",
  is_active: "1",
};

// ============================================
// PHOTO URL
// ============================================

function getPhotoUrl(photo: string | null) {
  if (!photo) return null;

  if (/^https?:\/\//i.test(photo)) {
    return photo;
  }

  const cleanPath = photo
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^uploads\//, "");

  const imagePath = cleanPath.startsWith("drivers/")
    ? cleanPath
    : `drivers/${cleanPath}`;

  return `${API_URL}/uploads/${imagePath}`;
}

// ============================================
// EDIT DRIVER CONTENT
// ============================================

function EditDriverContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const router = useRouter();
  const { can } = useAuth();

  const allowed = can("drivers", "can_edit");

  const [form, setForm] = useState<DriverForm>(initialForm);

  const [photo, setPhoto] = useState<File | null>(null);
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // ============================================
  // LOAD DRIVER
  // ============================================

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }

    if (!/^\d+$/.test(id || "")) {
      setError("Invalid driver ID.");
      setLoading(false);
      return;
    }

    let active = true;

    async function loadDriver() {
      try {
        setLoading(true);
        setError("");

        const response = await api<DriverResponse>(`/api/drivers/${id}`);

        if (!active) return;

        if (!response.success || !response.driver) {
          throw new Error(response.message || "Driver not found.");
        }

        const driver = response.driver;

        setForm({
          name: driver.name || "",
          phone: driver.phone || "",
          alternate_phone: driver.alternate_phone || "",
          email: driver.email || "",
          licence_number: driver.licence_number || "",
          password: "",
          is_active: Number(driver.is_active) === 1 ? "1" : "0",
        });

        setExistingPhoto(driver.photo || null);
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error ? err.message : "Unable to load driver details.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDriver();

    return () => {
      active = false;
    };
  }, [id, allowed]);

  // ============================================
  // PHOTO PREVIEW
  // ============================================

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }

    const objectUrl = URL.createObjectURL(photo);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  // ============================================
  // INPUT CHANGE
  // ============================================

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // ============================================
  // PHOTO CHANGE
  // ============================================

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP photos are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Photo size must be less than 2 MB.");
      event.target.value = "";
      return;
    }

    setPhoto(file);
    setError("");
  }

  // ============================================
  // UPDATE DRIVER
  // ============================================

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!allowed || loading || saving) return;

    setError("");

    const name = form.name.trim();
    const phone = form.phone.trim();
    const alternatePhone = form.alternate_phone.trim();
    const email = form.email.trim();
    const licenceNumber = form.licence_number.trim();
    if (
      form.password &&
      (new TextEncoder().encode(form.password).length < 8 ||
        new TextEncoder().encode(form.password).length > 72)
    ) {
      setError("New password must be 8–72 bytes long.");
      return;
    }

    if (!name) {
      setError("Driver name is required.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    if (alternatePhone && !/^[6-9]\d{9}$/.test(alternatePhone)) {
      setError("Enter a valid alternate mobile number.");
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!licenceNumber) {
      setError("Driving licence number is required.");
      return;
    }

    const formData = new FormData();

    formData.append("name", name);
    formData.append("phone", phone);
    formData.append("alternate_phone", alternatePhone);
    formData.append("email", email);
    formData.append("licence_number", licenceNumber);
    if (form.password) formData.append("password", form.password);
    formData.append("is_active", form.is_active);

    if (photo) {
      formData.append("photo", photo);
    } else if (existingPhoto) {
      formData.append("existing_image", existingPhoto);
    }

    try {
      setSaving(true);

      const response = await api<{
        success: boolean;
        message?: string;
      }>(`/api/drivers/${id}`, {
        method: "PUT",
        body: formData,
      });

      if (response.success === false) {
        throw new Error(response.message || "Unable to update driver.");
      }

      router.replace("/drivers");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update driver. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  const shownPhoto = preview || getPhotoUrl(existingPhoto);

  // ============================================
  // UI
  // ============================================

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/drivers"
            aria-label="Back to drivers"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
          >
            <ArrowLeft size={19} />
          </Link>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Edit Driver
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Update driver information and photo.
            </p>
          </div>
        </div>
      </div>

      {/* NO PERMISSION */}

      {!allowed ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          You do not have permission to edit drivers.
        </div>
      ) : loading ? (
        <div className="flex min-h-64 items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
          <Loader2 size={20} className="animate-spin text-blue-600" />
          Loading driver information...
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
        >
          {/* FORM HEADER */}

          <div className="border-b border-slate-100 px-5 py-4 sm:px-7">
            <h2 className="text-base font-semibold text-slate-900">
              Driver Details
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Update the required information below.
            </p>
          </div>

          <div className="space-y-7 p-5 sm:p-7">
            {/* ERROR */}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />

                <span className="flex-1">{error}</span>

                <button
                  type="button"
                  aria-label="Dismiss error"
                  onClick={() => setError("")}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* PHOTO SECTION */}

            <div>
              <label className="mb-3 block text-sm font-semibold text-slate-700">
                Driver Photo
                <span className="ml-2 text-xs font-normal text-slate-400">
                  (Optional)
                </span>
              </label>

              <div className="flex flex-wrap items-center gap-5">
                {/* PHOTO PREVIEW */}

                <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-50">
                  {shownPhoto ? (
                    <Image
                      src={shownPhoto}
                      alt="Driver photo"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <UserRound
                      size={39}
                      strokeWidth={1.4}
                      className="text-slate-400"
                    />
                  )}
                </div>

                {/* UPLOAD */}

                <div className="space-y-2">
                  <label
                    htmlFor="driverPhoto"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Camera size={17} />
                    Change Photo
                  </label>

                  <input
                    id="driverPhoto"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />

                  <p className="text-xs text-slate-400">
                    JPG, PNG or WEBP. Max size 2 MB.
                  </p>

                  {photo && (
                    <button
                      type="button"
                      onClick={() => setPhoto(null)}
                      className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                    >
                      <X size={13} />
                      Cancel New Photo
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100" />

            {/* FORM INPUTS */}

            <div className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              {/* DRIVER NAME */}

              <div className="space-y-2">
                <label
                  htmlFor="driverName"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Driver Name
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="driverName"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter driver name"
                  autoComplete="name"
                  required
                  maxLength={150}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {/* PHONE */}

              <div className="space-y-2">
                <label
                  htmlFor="driverPhone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Phone Number
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="driverPhone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter 10-digit mobile number"
                  required
                  maxLength={10}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {/* ALTERNATE PHONE */}

              <div className="space-y-2">
                <label
                  htmlFor="alternatePhone"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Alternate Number
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <input
                  id="alternatePhone"
                  name="alternate_phone"
                  type="tel"
                  inputMode="numeric"
                  value={form.alternate_phone}
                  onChange={handleChange}
                  placeholder="Enter alternate number"
                  maxLength={10}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {/* EMAIL */}

              <div className="space-y-2">
                <label
                  htmlFor="driverEmail"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Email Address
                  <span className="ml-2 text-xs font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>

                <input
                  id="driverEmail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter email address"
                  maxLength={190}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>

              {/* LICENCE */}

              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="licenceNumber"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Driving Licence Number
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="licenceNumber"
                  name="licence_number"
                  value={form.licence_number}
                  onChange={handleChange}
                  placeholder="Enter driving licence number"
                  required
                  maxLength={100}
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="driverPassword"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Reset Login Password{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (Optional)
                  </span>
                </label>
                <input
                  id="driverPassword"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Leave blank to keep existing password"
                  className="h-11 w-full rounded-lg border border-slate-200 px-3.5 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="driverStatus"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Driver Status
                </label>
                <select
                  id="driverStatus"
                  value={form.is_active}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, is_active: e.target.value }))
                  }
                  className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm outline-none focus:border-blue-500"
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* FORM FOOTER */}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
            <Link
              href="/drivers"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 min-w-40 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}

              {saving ? "Updating Driver..." : "Update Driver"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ============================================
// MAIN PAGE
// ============================================

export default function EditDriverPage() {
  return (
    <AdminShell>
      <EditDriverContent />
    </AdminShell>
  );
}
