"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
type BookingStatusOption = { id: number; name: string; code: string };
type Driver = { id: number; name: string; phone?: string | null };
type Vehicle = {
  id: number;
  vehicle_name: string;
  registration_number: string;
};

type BookingForm = {
  customer_name: string;
  customer_phone: string;
  trip_type: string;
  fare_type_id: string;
  rate_per_km: string;
  booking_status: string;
  pickup_location: string;
  drop_location: string;
  pickup_datetime: string;
  drop_datetime: string;
  driver_id: string;
  vehicle_id: string;
  deal_amount: string;
  advance_amount: string;
  notes: string;
};

const initialForm: BookingForm = {
  customer_name: "",
  customer_phone: "",
  trip_type: "",
  fare_type_id: "",
  rate_per_km: "",
  booking_status: "pending",
  pickup_location: "",
  drop_location: "",
  pickup_datetime: "",
  drop_datetime: "",
  driver_id: "",
  vehicle_id: "",
  deal_amount: "",
  advance_amount: "0",
  notes: "",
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

function AddBookingContent() {
  const router = useRouter();
  const { can } = useAuth();
  const allowed = can("bookings", "can_add");

  const [form, setForm] = useState<BookingForm>(initialForm);
  const [tripTypes, setTripTypes] = useState<TripType[]>([]);
  const [fareTypes, setFareTypes] = useState<FareType[]>([]);
  const [bookingStatuses, setBookingStatuses] = useState<BookingStatusOption[]>(
    [],
  );
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [lookupError, setLookupError] = useState("");

  useEffect(() => {
    if (!allowed) {
      setLoading(false);
      return;
    }

    let mounted = true;
    async function loadOptions() {
      setLoading(true);
      const results = await Promise.allSettled([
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
        api<{ success: boolean; statuses: BookingStatusOption[] }>(
          "/api/bookings/statuses",
        ),
      ]);
      if (!mounted) return;

      const messages: string[] = [];
      const [trips, fareResult, driverResult, vehicleResult, statusResult] =
        results;

      if (
        trips.status === "fulfilled" &&
        trips.value.success &&
        Array.isArray(trips.value.trip_types)
      ) {
        const options = trips.value.trip_types
          .map((item) => ({
            id: item.id,
            name: item.name || item.trip_type_name || "",
          }))
          .filter((item) => item.name);
        setTripTypes(options);
        if (!options.length) messages.push("Trip Type master is empty.");
      } else {
        messages.push("Unable to load Trip Types (/api/trip-types).");
      }

      if (
        fareResult.status === "fulfilled" &&
        fareResult.value.success &&
        Array.isArray(fareResult.value.fare_types)
      ) {
        setFareTypes(fareResult.value.fare_types);
      } else {
        messages.push("Fare Types could not load (/api/fare-types).");
      }

      if (
        driverResult.status === "fulfilled" &&
        driverResult.value.success &&
        Array.isArray(driverResult.value.drivers)
      ) {
        setDrivers(driverResult.value.drivers);
      } else {
        messages.push("Drivers could not load; check /api/drivers access.");
      }

      if (
        vehicleResult.status === "fulfilled" &&
        vehicleResult.value.success &&
        Array.isArray(vehicleResult.value.vehicles)
      ) {
        setVehicles(vehicleResult.value.vehicles);
      } else {
        messages.push("Vehicles could not load; check /api/vehicles access.");
      }

      if (
        statusResult.status === "fulfilled" &&
        statusResult.value.success &&
        Array.isArray(statusResult.value.statuses)
      ) {
        setBookingStatuses(
          statusResult.value.statuses.filter(
            (item) => item.code === "pending" || item.code === "confirmed",
          ),
        );
      } else {
        messages.push(
          "Booking statuses could not load; check /api/bookings/statuses.",
        );
      }
      setLookupError(messages.join(" "));
      setLoading(false);
    }
    void loadOptions();
    return () => {
      mounted = false;
    };
  }, [allowed]);

  function change(field: keyof BookingForm, value: string) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  const amounts = useMemo(() => {
    const deal = Number(form.deal_amount || 0);
    const advance = Number(form.advance_amount || 0);
    return {
      deal: Number.isFinite(deal) ? deal : 0,
      advance: Number.isFinite(advance) ? advance : 0,
      remaining: Number.isFinite(deal - advance) ? deal - advance : 0,
    };
  }, [form.deal_amount, form.advance_amount]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allowed || saving) return;
    setError("");

    const customerName = form.customer_name.trim();
    const customerPhone = form.customer_phone.trim();
    if (!customerName) return setError("Customer name is required.");
    if (!/^[6-9]\d{9}$/.test(customerPhone))
      return setError("Enter a valid 10-digit mobile number.");
    if (
      !form.trip_type ||
      !tripTypes.some((item) => item.name === form.trip_type)
    ) {
      return setError("Select a valid Trip Type.");
    }
    if (!form.pickup_location.trim() || !form.drop_location.trim()) {
      return setError("Pickup and drop locations are required.");
    }
    if (!form.pickup_datetime)
      return setError("Pickup date & time is required.");
    if (form.drop_datetime && form.drop_datetime < form.pickup_datetime) {
      return setError("Drop date & time must be after pickup date & time.");
    }
    if (
      !form.deal_amount.trim() ||
      !Number.isFinite(amounts.deal) ||
      amounts.deal <= 0
    ) {
      return setError("Deal amount must be greater than zero.");
    }
    if (!Number.isFinite(amounts.advance) || amounts.advance < 0) {
      return setError("Advance cannot be negative.");
    }
    if (amounts.advance > amounts.deal) {
      return setError("Advance cannot exceed the deal amount.");
    }
    if (amounts.deal > 9999999999.99)
      return setError("Deal amount is too large.");

    if (
      form.rate_per_km.trim() !== "" &&
      (!Number.isFinite(Number(form.rate_per_km)) ||
        Number(form.rate_per_km) < 0)
    ) {
      return setError("Enter a valid Rate per KM.");
    }
    const payload = {
      customer_name: customerName,
      customer_phone: customerPhone,
      trip_type: form.trip_type,
      fare_type_id: form.fare_type_id ? Number(form.fare_type_id) : null,
      rate_per_km: form.rate_per_km === "" ? null : Number(form.rate_per_km),
      pickup_location: form.pickup_location.trim(),
      drop_location: form.drop_location.trim(),
      pickup_datetime: form.pickup_datetime,
      drop_datetime: form.drop_datetime || null,
      start_date: form.pickup_datetime.slice(0, 10),
      end_date: form.drop_datetime ? form.drop_datetime.slice(0, 10) : null,
      passenger_count: 1,
      driver_id: form.driver_id ? Number(form.driver_id) : null,
      vehicle_id: form.vehicle_id ? Number(form.vehicle_id) : null,
      booking_type: "cab",
      source_type: "offline",
      booking_status: form.booking_status,
      base_amount: amounts.deal,
      total_amount: amounts.deal,
      // The backend must write this to tbl_payment, not tbl_booking.
      advance_amount: amounts.advance,
      notes: form.notes.trim() || null,
    };

    try {
      setSaving(true);
      const result = await api<{ success: boolean; message?: string }>(
        "/api/bookings",
        {
          method: "POST",
          body: JSON.stringify(payload),
        },
      );
      if (result.success === false)
        throw new Error(result.message || "Unable to save booking.");
      sessionStorage.setItem("varu:bookings:updated", String(Date.now()));
      setForm({ ...initialForm });
      router.replace("/bookings");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save booking.");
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
          <h1 className="text-2xl font-bold text-slate-900">Add Booking</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create a new offline trip booking.
          </p>
        </div>
      </div>

      {!allowed ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          You do not have permission to add bookings.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
          <Loader2 size={19} className="animate-spin text-blue-600" /> Loading
          booking form...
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
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error || lookupError}</span>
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
                  <label htmlFor="booking-customer" className={labelClass}>
                    Customer Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-customer"
                    required
                    maxLength={150}
                    className={fieldClass}
                    value={form.customer_name}
                    onChange={(e) => change("customer_name", e.target.value)}
                    placeholder="Enter customer name"
                  />
                </div>
                <div>
                  <label htmlFor="booking-phone" className={labelClass}>
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-phone"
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
                    placeholder="10-digit mobile number"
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
                  <label htmlFor="booking-trip" className={labelClass}>
                    Trip Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="booking-trip"
                    required
                    className={fieldClass}
                    value={form.trip_type}
                    onChange={(e) => change("trip_type", e.target.value)}
                  >
                    <option value="">Select Trip Type</option>
                    {tripTypes.map((trip) => (
                      <option key={trip.id} value={trip.name}>
                        {trip.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="booking-pickup" className={labelClass}>
                    Pickup Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-pickup"
                    required
                    maxLength={255}
                    className={fieldClass}
                    value={form.pickup_location}
                    onChange={(e) => change("pickup_location", e.target.value)}
                    placeholder="e.g. Agra"
                  />
                </div>
                <div>
                  <label htmlFor="booking-drop" className={labelClass}>
                    Drop Location <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-drop"
                    required
                    maxLength={255}
                    className={fieldClass}
                    value={form.drop_location}
                    onChange={(e) => change("drop_location", e.target.value)}
                    placeholder="e.g. Delhi"
                  />
                </div>
                <div>
                  <label htmlFor="booking-pickup-time" className={labelClass}>
                    Pickup Date & Time <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-pickup-time"
                    required
                    type="datetime-local"
                    className={fieldClass}
                    value={form.pickup_datetime}
                    onChange={(e) => change("pickup_datetime", e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="booking-drop-time" className={labelClass}>
                    Drop Date & Time
                  </label>
                  <input
                    id="booking-drop-time"
                    type="datetime-local"
                    min={form.pickup_datetime || undefined}
                    className={fieldClass}
                    value={form.drop_datetime}
                    onChange={(e) => change("drop_datetime", e.target.value)}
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
                  <label htmlFor="booking-driver" className={labelClass}>
                    Assign Driver (Optional)
                  </label>
                  <select
                    id="booking-driver"
                    className={fieldClass}
                    value={form.driver_id}
                    onChange={(e) => change("driver_id", e.target.value)}
                  >
                    <option value="">Assign Later</option>
                    {drivers.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name}
                        {driver.phone ? ` (${driver.phone})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="booking-vehicle" className={labelClass}>
                    Assign Vehicle (Optional)
                  </label>
                  <select
                    id="booking-vehicle"
                    className={fieldClass}
                    value={form.vehicle_id}
                    onChange={(e) => change("vehicle_id", e.target.value)}
                  >
                    <option value="">Assign Later</option>
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.vehicle_name} — {vehicle.registration_number}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Available drivers and vehicles must be checked against
                overlapping bookings by the backend before assignment.
              </p>
            </section>

            <section className="space-y-3">
              <label htmlFor="booking-status" className={labelClass}>
                Booking Status *
              </label>
              <select
                id="booking-status"
                required
                className={fieldClass}
                value={form.booking_status}
                onChange={(e) => change("booking_status", e.target.value)}
              >
                {bookingStatuses.map((item) => (
                  <option key={item.id} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">
                Select Confirmed only when customer has confirmed the trip.
              </p>
            </section>

            <section className="space-y-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Wallet size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">Deal & Advance</h2>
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
                  <label htmlFor="booking-deal" className={labelClass}>
                    Deal Amount (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="booking-deal"
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    className={fieldClass}
                    value={form.deal_amount}
                    onChange={(e) => change("deal_amount", e.target.value)}
                    placeholder="Enter agreed trip amount"
                  />
                </div>
                <div>
                  <label htmlFor="booking-advance" className={labelClass}>
                    Advance Received (₹)
                  </label>
                  <input
                    id="booking-advance"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldClass}
                    value={form.advance_amount}
                    onChange={(e) => change("advance_amount", e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-blue-100 bg-blue-50/60 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-slate-500">Deal Amount</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {currency(amounts.deal)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Advance</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {currency(amounts.advance)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Remaining Balance</p>
                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {currency(Math.max(0, amounts.remaining))}
                  </p>
                </div>
              </div>
            </section>

            <div>
              <label htmlFor="booking-notes" className={labelClass}>
                Notes (Optional)
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                maxLength={5000}
                value={form.notes}
                onChange={(e) => change("notes", e.target.value)}
                placeholder="Any special instructions..."
                className="w-full rounded-lg border border-slate-200 px-3.5 py-3 text-sm text-slate-800 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:px-7">
            <Link
              href="/bookings"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-600"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || tripTypes.length === 0}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}
              {saving ? "Saving Booking..." : "Save Booking"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AddBookingPage() {
  return (
    <AdminShell>
      <AddBookingContent />
    </AdminShell>
  );
}
