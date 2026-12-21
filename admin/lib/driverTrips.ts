import { api } from "@/lib/api";

export type DriverBooking = {
  id: number;
  booking_code: string | null;
  booking_status: string;
  pickup_location: string | null;
  drop_location: string | null;
  pickup_datetime: string | null;
  drop_datetime: string | null;
  start_date: string | null;
  end_date: string | null;
  passenger_count: number | null;
  notes: string | null;
  vehicle_name: string | null;
  registration_number: string | null;
};

type DriverTripsResponse = { success: boolean; bookings: DriverBooking[] };

export function getDriverTrips() {
  return api<DriverTripsResponse>("/api/driver-trips");
}

export function timeOfTrip(trip: DriverBooking): number {
  const date = trip.pickup_datetime || trip.start_date;
  if (!date) return 0;
  const time = new Date(date.replace(" ", "T")).getTime();
  return Number.isFinite(time) ? time : 0;
}

export function readableDate(value: string | null): string {
  if (!value) return "Not scheduled";
  const d = new Date(value.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    ...(value.includes(":") ? { hour: "numeric", minute: "2-digit", hour12: true } : {}),
  }).format(d);
}

export function getTripCategory(trip: DriverBooking): "Ongoing" | "Upcoming" | "History" {
  const status = String(trip.booking_status || "").toLowerCase();
  if (status === "ongoing") return "Ongoing";
  if (["completed", "cancelled"].includes(status)) return "History";
  if (timeOfTrip(trip) && timeOfTrip(trip) < Date.now()) return "History";
  return "Upcoming";
}
