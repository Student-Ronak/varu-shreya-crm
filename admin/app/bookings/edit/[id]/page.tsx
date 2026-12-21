"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  UserRound,
  MapPin,
  CarFront,
  Wallet,
} from "lucide-react";
import AdminShell from "@/components/AdminShell";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type TripType = { id: number; name: string };
type FareType = { id: number; name: string };
type Driver = { id: number; name: string; phone?: string | null };
type Vehicle = {
  id: number;
  vehicle_name: string;
  registration_number: string;
};

type BookingRecord = {
  id: number;
  booking_code: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_phone_snapshot?: string | null;
  trip_type?: string | null;
  fare_type_id?: number | null;
  rate_per_km?: string | number | null;
  pickup_location?: string | null;
  drop_location?: string | null;
  pickup_datetime?: string | null;
  drop_datetime?: string | null;
  driver_id?: number | null;
  vehicle_id?: number | null;
  total_amount?: string | number | null;
  booking_status?: string | null;
  opening_reading?: string | number | null;
  opening_reading_datetime?: string | null;
  closing_reading?: string | number | null;
  closing_reading_datetime?: string | null;
  notes?: string | null;
  // Optional read-only totals: backend should calculate these from tbl_payment.
  received_amount?: string | number | null;
  total_received?: string | number | null;
  paid_amount?: string | number | null;
};

type BookingForm = {
  customer_name: string;
  customer_phone: string;
  trip_type: string;
  fare_type_id: string;
  rate_per_km: string;
  pickup_location: string;
  drop_location: string;
  pickup_datetime: string;
  drop_datetime: string;
  driver_id: string;
  vehicle_id: string;
  deal_amount: string;
  additional_payment: string;
  notes: string;
  booking_status: string;
  opening_reading: string;
  opening_reading_datetime: string;
  closing_reading: string;
  closing_reading_datetime: string;
};

const emptyForm: BookingForm = {
  customer_name: "",
  customer_phone: "",
  trip_type: "",
  fare_type_id: "",
  rate_per_km: "",
  pickup_location: "",
  drop_location: "",
  pickup_datetime: "",
  drop_datetime: "",
  driver_id: "",
  vehicle_id: "",
  deal_amount: "",
  additional_payment: "0",
  notes: "",
  booking_status: "pending",
  opening_reading: "",
  opening_reading_datetime: "",
  closing_reading: "",
  closing_reading_datetime: "",
};

const fieldClass =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10";
const labelClass = "mb-2 block text-sm font-medium text-slate-700";
const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);

function toLocalDatetime(value: string | null | undefined) {
  if (!value) return "";
  // Backend should send local MySQL DATETIME (YYYY-MM-DD HH:mm:ss).
  const normalized = value.replace(" ", "T");
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(normalized)
    ? normalized.slice(0, 16)
    : "";
}

function EditBookingContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useAuth();
  const allowed = can("bookings", "can_edit");

  const [form, setForm] = useState<BookingForm>(emptyForm);
  const [bookingCode, setBookingCode] = useState("");
  const [tripTypes, setTripTypes] = useState<TripType[]>([]);
  const [fareTypes, setFareTypes] = useState<FareType[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [received, setReceived] = useState<number | null>(null);
  const [expenseTotal, setExpenseTotal] = useState<number | null>(null);
  const [driverReceived, setDriverReceived] = useState<number | null>(null);
  const [closeoutLoadError, setCloseoutLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [lookupError, setLookupError] = useState("");

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }
    if (!/^[1-9]\d*$/.test(id || "")) {
      setLoadError("Invalid booking ID.");
      setLoading(false);
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      const results = await Promise.allSettled([
        api<{ success: boolean; booking: BookingRecord; message?: string }>(
          `/api/bookings/${id}`,
        ),
        api<{
          success: boolean;
          trip_types: Array<{
            id: number;
            name?: string;
            trip_type_name?: string;
          }>;
        }>("/api/trip-types"),
        api<{ success: boolean; fare_types: FareType[] }>("/api/fare-types"),
        api<{ success: boolean; drivers: Driver[] }>("/api/drivers"),
        api<{ success: boolean; vehicles: Vehicle[] }>("/api/vehicles"),
        api<{ success: boolean; expenses: Array<{ amount: number | string }> }>(
          `/api/expenses?booking_id=${id}`,
        ),
        api<{ success: boolean; settlement: { from_client: number | string } }>(
          `/api/bookings/${id}/driver-settlement`,
        ),
      ]);
      if (!active) return;

      const [
        bookingResult,
        tripsResult,
        fareResult,
        driversResult,
        vehiclesResult,
        expenseResult,
        settlementResult,
      ] = results;
      if (
        bookingResult.status !== "fulfilled" ||
        !bookingResult.value.success ||
        !bookingResult.value.booking
      ) {
        setLoadError(
          bookingResult.status === "rejected"
            ? String(
                bookingResult.reason instanceof Error
                  ? bookingResult.reason.message
                  : bookingResult.reason,
              )
            : "Unable to load booking details.",
        );
        setLoading(false);
        return;
      }

      const b = bookingResult.value.booking;
      setBookingCode(b.booking_code || `#${id}`);
      setForm({
        customer_name: String(b.customer_name ?? ""),
        customer_phone: String(
          b.customer_phone ?? b.customer_phone_snapshot ?? "",
        ),
        trip_type: String(b.trip_type ?? ""),
        fare_type_id: b.fare_type_id == null ? "" : String(b.fare_type_id),
        rate_per_km: b.rate_per_km == null ? "" : String(b.rate_per_km),
        pickup_location: String(b.pickup_location ?? ""),
        drop_location: String(b.drop_location ?? ""),
        pickup_datetime: toLocalDatetime(b.pickup_datetime),
        drop_datetime: toLocalDatetime(b.drop_datetime),
        driver_id: b.driver_id == null ? "" : String(b.driver_id),
        vehicle_id: b.vehicle_id == null ? "" : String(b.vehicle_id),
        deal_amount: b.total_amount == null ? "" : String(b.total_amount),
        additional_payment: "0",
        notes: String(b.notes ?? ""),
        booking_status: String(b.booking_status ?? "pending"),
        opening_reading:
          b.opening_reading == null ? "" : String(b.opening_reading),
        opening_reading_datetime: toLocalDatetime(b.opening_reading_datetime),
        closing_reading:
          b.closing_reading == null ? "" : String(b.closing_reading),
        closing_reading_datetime: toLocalDatetime(b.closing_reading_datetime),
      });

      const receivedRaw =
        b.received_amount ?? b.total_received ?? b.paid_amount;
      const receivedNumber = receivedRaw == null ? NaN : Number(receivedRaw);
      setReceived(Number.isFinite(receivedNumber) ? receivedNumber : null);
      if (
        expenseResult.status === "fulfilled" &&
        expenseResult.value.success &&
        Array.isArray(expenseResult.value.expenses)
      ) {
        setExpenseTotal(
          expenseResult.value.expenses.reduce(
            (sum, row) => sum + (Number(row.amount) || 0),
            0,
          ),
        );
      } else setExpenseTotal(null);
      if (
        settlementResult.status === "fulfilled" &&
        settlementResult.value.success &&
        settlementResult.value.settlement
      ) {
        setDriverReceived(
          Number(settlementResult.value.settlement.from_client) || 0,
        );
      } else setDriverReceived(null);
      setCloseoutLoadError(
        expenseResult.status !== "fulfilled" ||
          settlementResult.status !== "fulfilled"
          ? "Expense / Driver collection data unavailable. Pending amount cannot be confirmed."
          : "",
      );

      const messages: string[] = [];
      if (
        tripsResult.status === "fulfilled" &&
        tripsResult.value.success &&
        Array.isArray(tripsResult.value.trip_types)
      ) {
        setTripTypes(
          tripsResult.value.trip_types
            .map((t) => ({
              id: t.id,
              name: t.name || t.trip_type_name || "",
            }))
            .filter((t) => t.name),
        );
      } else messages.push("Trip Types could not be loaded.");

      if (
        fareResult.status === "fulfilled" &&
        fareResult.value.success &&
        Array.isArray(fareResult.value.fare_types)
      ) {
        setFareTypes(fareResult.value.fare_types);
      } else messages.push("Fare Types could not load (/api/fare-types).");

      if (
        driversResult.status === "fulfilled" &&
        driversResult.value.success &&
        Array.isArray(driversResult.value.drivers)
      ) {
        setDrivers(driversResult.value.drivers);
      } else messages.push("Drivers could not be loaded.");

      if (
        vehiclesResult.status === "fulfilled" &&
        vehiclesResult.value.success &&
        Array.isArray(vehiclesResult.value.vehicles)
      ) {
        setVehicles(vehiclesResult.value.vehicles);
      } else messages.push("Vehicles could not be loaded.");

      setLookupError(messages.join(" "));
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [id, allowed]);

  function change(key: keyof BookingForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const totals = useMemo(() => {
    const deal = Number(form.deal_amount || 0);
    const extra = Number(form.additional_payment || 0);
    return {
      deal: Number.isFinite(deal) ? deal : 0,
      extra: Number.isFinite(extra) ? extra : 0,
      remaining:
        received === null || expenseTotal === null || driverReceived === null
          ? null
          : Math.max(
              0,
              deal - received - driverReceived - expenseTotal - extra,
            ),
    };
  }, [
    form.deal_amount,
    form.additional_payment,
    received,
    driverReceived,
    expenseTotal,
  ]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || loading || saving || loadError) return;
    setError("");

    if (!form.customer_name.trim())
      return setError("Customer name is required.");
    if (!/^[6-9]\d{9}$/.test(form.customer_phone))
      return setError("Enter a valid 10-digit mobile number.");
    if (!form.trip_type.trim()) return setError("Select a Trip Type.");
    if (!form.pickup_location.trim() || !form.drop_location.trim())
      return setError("Pickup and drop locations are required.");
    if (!form.pickup_datetime)
      return setError("Pickup date and time is required.");
    if (form.drop_datetime && form.drop_datetime < form.pickup_datetime)
      return setError("Drop date/time must be after pickup.");
    if (
      !Number.isFinite(totals.deal) ||
      totals.deal <= 0 ||
      totals.deal > 9999999999.99
    )
      return setError("Enter a valid deal amount.");
    if (!Number.isFinite(totals.extra) || totals.extra < 0)
      return setError("Additional payment cannot be negative.");
    if (
      totals.remaining !== null &&
      totals.extra >
        Math.max(
          0,
          totals.deal -
            (received || 0) -
            (driverReceived || 0) -
            (expenseTotal || 0),
        )
    ) {
      return setError("Additional payment exceeds the outstanding balance.");
    }
    if (totals.remaining === null && totals.extra > 0) {
      return setError(
        "Payment or expense totals are unavailable. Record payment from Payments page until the summary can be verified.",
      );
    }

    if (
      form.rate_per_km.trim() !== "" &&
      (!Number.isFinite(Number(form.rate_per_km)) ||
        Number(form.rate_per_km) < 0)
    ) {
      return setError("Enter a valid Rate per KM.");
    }
    const payload = {
      customer_name: form.customer_name.trim(),
      customer_phone: form.customer_phone.trim(),
      trip_type: form.trip_type,
      fare_type_id: form.fare_type_id ? Number(form.fare_type_id) : null,
      rate_per_km: form.rate_per_km === "" ? null : Number(form.rate_per_km),
      pickup_location: form.pickup_location.trim(),
      drop_location: form.drop_location.trim(),
      pickup_datetime: form.pickup_datetime,
      drop_datetime: form.drop_datetime || null,
      start_date: form.pickup_datetime.slice(0, 10),
      end_date: form.drop_datetime ? form.drop_datetime.slice(0, 10) : null,
      driver_id: form.driver_id ? Number(form.driver_id) : null,
      vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : null,
      base_amount: totals.deal,
      total_amount: totals.deal,
      // This is NEW money received, not the original advance.
      // The backend must insert a tbl_payment entry transactionally.
      additional_payment: totals.extra,
      booking_status: form.booking_status,
      opening_reading:
        form.opening_reading.trim() === ""
          ? null
          : Number(form.opening_reading),
      opening_reading_datetime: form.opening_reading_datetime || null,
      closing_reading:
        form.closing_reading.trim() === ""
          ? null
          : Number(form.closing_reading),
      closing_reading_datetime: form.closing_reading_datetime || null,
      notes: form.notes.trim() || null,
    };

    try {
      setSaving(true);
      const result = await api<{ success: boolean; message?: string }>(
        `/api/bookings/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(payload),
        },
      );
      if (result.success === false)
        throw new Error(result.message || "Unable to update booking.");
      router.replace("/bookings");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update booking.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/bookings"
          aria-label="Back to bookings"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft size={19} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Booking</h1>
          <p className="mt-1 text-sm text-slate-500">
            {bookingCode || `Booking #${id}`}
          </p>
        </div>
      </div>

      {!allowed ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          You do not have permission to edit bookings.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
          <Loader2 size={19} className="animate-spin" /> Loading booking...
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
          <div className="space-y-7 p-5 sm:p-7">
            {(error || lookupError) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" />{" "}
                {error || lookupError}
              </div>
            )}

            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <UserRound size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Customer Details
                </h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="edit-customer" className={labelClass}>
                    Customer Name *
                  </label>
                  <input
                    id="edit-customer"
                    required
                    maxLength={150}
                    className={fieldClass}
                    value={form.customer_name}
                    onChange={(e) => change("customer_name", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-phone" className={labelClass}>
                    Mobile Number *
                  </label>
                  <input
                    id="edit-phone"
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className={fieldClass}
                    value={form.customer_phone}
                    onChange={(e) =>
                      change(
                        "customer_phone",
                        e.target.value.replace(/\D/g, ""),
                      )
                    }
                  />
                </div>
              </div>
            </section>

            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">Trip Details</h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="edit-trip" className={labelClass}>
                    Trip Type *
                  </label>
                  <select
                    id="edit-trip"
                    required
                    className={fieldClass}
                    value={form.trip_type}
                    onChange={(e) => change("trip_type", e.target.value)}
                  >
                    <option value="">Select Trip Type</option>
                    {form.trip_type &&
                      !tripTypes.some((t) => t.name === form.trip_type) && (
                        <option value={form.trip_type}>
                          {form.trip_type} (saved)
                        </option>
                      )}
                    {tripTypes.map((trip) => (
                      <option key={trip.id} value={trip.name}>
                        {trip.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-pickup" className={labelClass}>
                    Pickup Location *
                  </label>
                  <input
                    id="edit-pickup"
                    required
                    className={fieldClass}
                    maxLength={255}
                    value={form.pickup_location}
                    onChange={(e) => change("pickup_location", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-drop" className={labelClass}>
                    Drop Location *
                  </label>
                  <input
                    id="edit-drop"
                    required
                    className={fieldClass}
                    maxLength={255}
                    value={form.drop_location}
                    onChange={(e) => change("drop_location", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-pickup-time" className={labelClass}>
                    Pickup Date & Time *
                  </label>
                  <input
                    id="edit-pickup-time"
                    required
                    type="datetime-local"
                    className={fieldClass}
                    value={form.pickup_datetime}
                    onChange={(e) => change("pickup_datetime", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-drop-time" className={labelClass}>
                    Drop Date & Time
                  </label>
                  <input
                    id="edit-drop-time"
                    type="datetime-local"
                    min={form.pickup_datetime || undefined}
                    className={fieldClass}
                    value={form.drop_datetime}
                    onChange={(e) => change("drop_datetime", e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Optional odometer readings — stored on tbl_booking only. */}
            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <CarFront size={19} className="text-blue-600" />
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Vehicle Meter Readings
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Optional details. Enter readings and dates whenever
                    available.
                  </p>
                </div>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="opening-reading" className={labelClass}>
                    Opening Reading (km)
                  </label>
                  <input
                    id="opening-reading"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldClass}
                    placeholder="e.g. 12500"
                    value={form.opening_reading}
                    onChange={(e) => change("opening_reading", e.target.value)}
                  />
                </div>
                <div>
                  <label
                    htmlFor="opening-reading-datetime"
                    className={labelClass}
                  >
                    Opening Date & Time
                  </label>
                  <input
                    id="opening-reading-datetime"
                    type="datetime-local"
                    className={fieldClass}
                    value={form.opening_reading_datetime}
                    onChange={(e) =>
                      change("opening_reading_datetime", e.target.value)
                    }
                  />
                </div>
                <div>
                  <label htmlFor="closing-reading" className={labelClass}>
                    Closing Reading (km)
                  </label>
                  <input
                    id="closing-reading"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldClass}
                    placeholder="e.g. 12800"
                    value={form.closing_reading}
                    onChange={(e) => change("closing_reading", e.target.value)}
                  />
                </div>
                <div>
                  <label
                    htmlFor="closing-reading-datetime"
                    className={labelClass}
                  >
                    Closing Date & Time
                  </label>
                  <input
                    id="closing-reading-datetime"
                    type="datetime-local"
                    className={fieldClass}
                    value={form.closing_reading_datetime}
                    onChange={(e) =>
                      change("closing_reading_datetime", e.target.value)
                    }
                  />
                </div>
              </div>
            </section>

            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <CarFront size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Driver & Vehicle Assignment
                </h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="edit-driver" className={labelClass}>
                    Assign Driver (Optional)
                  </label>
                  <select
                    id="edit-driver"
                    className={fieldClass}
                    value={form.driver_id}
                    onChange={(e) => change("driver_id", e.target.value)}
                  >
                    <option value="">Assign Later</option>
                    {form.driver_id &&
                      !drivers.some((d) => String(d.id) === form.driver_id) && (
                        <option value={form.driver_id}>
                          Previously assigned driver #{form.driver_id}
                        </option>
                      )}
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                        {d.phone ? ` (${d.phone})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-vehicle" className={labelClass}>
                    Assign Vehicle (Optional)
                  </label>
                  <select
                    id="edit-vehicle"
                    className={fieldClass}
                    value={form.vehicle_id}
                    onChange={(e) => change("vehicle_id", e.target.value)}
                  >
                    <option value="">Assign Later</option>
                    {form.vehicle_id &&
                      !vehicles.some(
                        (v) => String(v.id) === form.vehicle_id,
                      ) && (
                        <option value={form.vehicle_id}>
                          Previously assigned vehicle #{form.vehicle_id}
                        </option>
                      )}
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.vehicle_name} — {v.registration_number}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Backend must prevent overlapping assignments on
                confirmed/ongoing trips.
              </p>
            </section>

            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Wallet size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Deal & Payments
                </h2>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="fare-type" className={labelClass}>
                    Fare Type (Optional)
                  </label>
                  <select
                    id="fare-type"
                    className={fieldClass}
                    value={form.fare_type_id}
                    onChange={(e) => change("fare_type_id", e.target.value)}
                  >
                    <option value="">Select Fare Type</option>
                    {fareTypes.map((fare) => (
                      <option key={fare.id} value={fare.id}>
                        {fare.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rate-per-km" className={labelClass}>
                    Rate per KM (₹, Optional)
                  </label>
                  <input
                    id="rate-per-km"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldClass}
                    placeholder="e.g. 15.00"
                    value={form.rate_per_km}
                    onChange={(e) => change("rate_per_km", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-deal" className={labelClass}>
                    Deal Amount (₹) *
                  </label>
                  <input
                    id="edit-deal"
                    required
                    min="0.01"
                    step="0.01"
                    type="number"
                    className={fieldClass}
                    value={form.deal_amount}
                    onChange={(e) => change("deal_amount", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="edit-additional" className={labelClass}>
                    Record Additional Payment (₹)
                  </label>
                  <input
                    id="edit-additional"
                    min="0"
                    step="0.01"
                    type="number"
                    disabled={
                      received === null ||
                      driverReceived === null ||
                      expenseTotal === null
                    }
                    className={`${fieldClass} disabled:bg-slate-50 disabled:text-slate-400`}
                    value={form.additional_payment}
                    onChange={(e) =>
                      change("additional_payment", e.target.value)
                    }
                  />
                </div>
              </div>
              <div className="grid gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Deal Amount</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {currency(totals.deal)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Already Received</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {received === null ? "Not available" : currency(received)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    Remaining After Update
                  </p>
                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {totals.remaining === null
                      ? "Not available"
                      : currency(totals.remaining)}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Client → Driver</p>
                  <p className="mt-1 font-semibold">
                    {driverReceived === null
                      ? "Unavailable"
                      : currency(driverReceived)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Trip Expenses</p>
                  <p className="mt-1 font-semibold">
                    {expenseTotal === null
                      ? "Unavailable"
                      : currency(expenseTotal)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">
                    Current Client Due (before new payment)
                  </p>
                  <p className="mt-1 font-semibold">
                    {received === null ||
                    driverReceived === null ||
                    expenseTotal === null
                      ? "Unavailable"
                      : currency(
                          Math.max(
                            0,
                            totals.deal -
                              received -
                              driverReceived -
                              expenseTotal,
                          ),
                        )}
                  </p>
                </div>
              </div>
              {closeoutLoadError && (
                <p role="alert" className="text-xs text-amber-700">
                  {closeoutLoadError}
                </p>
              )}
              <div>
                <label htmlFor="edit-booking-status" className={labelClass}>
                  Booking Status
                </label>
                <select
                  id="edit-booking-status"
                  className={fieldClass}
                  value={form.booking_status}
                  onChange={(e) => change("booking_status", e.target.value)}
                >
                  {Array.from(
                    new Set([
                      form.booking_status,
                      "pending",
                      "confirmed",
                      "ongoing",
                      "completed",
                      "cancelled",
                    ]),
                  )
                    .filter(Boolean)
                    .map((status) => (
                      <option key={status} value={status}>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </option>
                    ))}
                </select>
                {form.booking_status === "completed" &&
                  totals.remaining !== null &&
                  totals.remaining > 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Client balance remains {currency(totals.remaining)}.
                      Confirm dues before closing.
                    </p>
                  )}
              </div>
              <p className="text-xs text-slate-500">
                Previous payments are retained in tbl_payment. A positive
                additional payment must create a new payment entry; never
                overwrite the original advance.
              </p>
            </section>

            <div>
              <label htmlFor="edit-notes" className={labelClass}>
                Notes (Optional)
              </label>
              <textarea
                id="edit-notes"
                rows={3}
                maxLength={5000}
                className="w-full rounded-lg border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-blue-500"
                value={form.notes}
                onChange={(e) => change("notes", e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:px-7">
            <Link
              href="/bookings"
              className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </Link>
            <button
              disabled={saving || !!loadError}
              type="submit"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Updating..." : "Update Booking"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function EditBookingPage() {
  return (
    <AdminShell>
      <EditBookingContent />
    </AdminShell>
  );
}
