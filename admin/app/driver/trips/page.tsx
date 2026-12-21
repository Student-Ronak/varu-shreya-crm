"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Clock3,
  Users,
  CarFront,
  Wallet,
  ReceiptText,
} from "lucide-react";
import { DriverShell, EmptyState } from "@/components/driver/DriverShell";
import {
  getDriverTrips,
  getTripCategory,
  readableDate,
  timeOfTrip,
  type DriverBooking,
} from "@/lib/driverTrips";

const views = ["Upcoming", "Ongoing", "History"] as const;
type TripView = (typeof views)[number];

const palette = {
  navy: "#0b234a",
  blue: "#2457ad",
  muted: "#738196",
  line: "#e9edf3",
  surface: "#f7f8fa",
  gold: "#d4a764",
};

const getStatusStyle = (status?: string) => {
  const value = (status || "").toLowerCase();
  if (value === "ongoing") return { background: "#e6f5eb", color: "#247349" };
  if (value === "completed") return { background: "#e7effd", color: "#29588f" };
  if (value === "cancelled" || value === "canceled")
    return { background: "#fbeceb", color: "#a54c4a" };
  return { background: "#fff3dc", color: "#956017" };
};

export default function DriverTrips() {
  const [view, setView] = useState<TripView>("Upcoming");
  const [trips, setTrips] = useState<DriverBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    getDriverTrips()
      .then((response) => {
        if (mounted) setTrips(response.bookings || []);
      })
      .catch((e: unknown) => {
        if (mounted) {
          setError(e instanceof Error ? e.message : "Unable to load trips");
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const matches = trips.filter((trip) => getTripCategory(trip) === view);
    matches.sort((a, b) => {
      const aTime = timeOfTrip(a);
      const bTime = timeOfTrip(b);
      return view === "Upcoming" ? aTime - bTime : bTime - aTime;
    });
    return matches;
  }, [trips, view]);

  return (
    <DriverShell title="My Trips">
      {() => (
        <>
          <div
            className="vdp-segment"
            role="group"
            aria-label="Trip categories"
          >
            {views.map((item) => (
              <button
                key={item}
                type="button"
                className={view === item ? "active" : ""}
                onClick={() => setView(item)}
                aria-pressed={view === item}
              >
                {item}
              </button>
            ))}
          </div>

          <section className="vdp-section" aria-label={`${view} trips`}>
            {loading ? (
              <div
                className="vdp-card"
                style={{ color: palette.muted, fontSize: 13 }}
              >
                Loading assigned trips…
              </div>
            ) : error ? (
              <div role="alert" className="vdp-error">
                {error}
              </div>
            ) : filtered.length === 0 ? (
              <div className="vdp-card">
                <EmptyState title={`No ${view.toLowerCase()} trips`}>
                  No bookings in this category are assigned to your driver
                  account.
                </EmptyState>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 15 }}>
                {filtered.map((trip) => (
                  <article
                    key={trip.id}
                    className="vdp-card vdp-booking-card"
                    style={{ padding: 0, overflow: "hidden", borderRadius: 18 }}
                  >
                    <div style={{ padding: "18px 18px 15px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          justifyContent: "space-between",
                          gap: 10,
                          marginBottom: 17,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 500,
                            color: palette.muted,
                            lineHeight: 1.5,
                            minWidth: 0,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {trip.booking_code || `Booking #${trip.id}`}
                        </span>
                        <span
                          style={{
                            ...getStatusStyle(trip.booking_status),
                            flexShrink: 0,
                            borderRadius: 99,
                            padding: "5px 11px",
                            fontSize: 11,
                            fontWeight: 600,
                            textTransform: "capitalize",
                          }}
                        >
                          {trip.booking_status || view}
                        </span>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "26px minmax(0,1fr)",
                          alignItems: "start",
                          gap: 11,
                          marginBottom: 17,
                        }}
                      >
                        <span
                          style={{
                            width: 27,
                            height: 27,
                            borderRadius: 9,
                            background: "#eef3fb",
                            color: palette.blue,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <MapPin size={16} aria-hidden="true" />
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 11,
                              color: palette.muted,
                              marginBottom: 4,
                            }}
                          >
                            Trip Route
                          </div>
                          <h2
                            style={{
                              margin: 0,
                              color: palette.navy,
                              fontSize: 17,
                              fontWeight: 600,
                              lineHeight: 1.45,
                              overflowWrap: "anywhere",
                            }}
                          >
                            {trip.pickup_location || "Pickup not set"}
                            <span
                              style={{ padding: "0 7px", color: palette.gold }}
                            >
                              →
                            </span>
                            {trip.drop_location || "Drop not set"}
                          </h2>
                        </div>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            background: palette.surface,
                            padding: 12,
                            borderRadius: 12,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              color: palette.muted,
                              fontSize: 11,
                              marginBottom: 7,
                            }}
                          >
                            <Clock3 size={14} aria-hidden="true" /> Pickup
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              lineHeight: 1.5,
                              color: "#253b59",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {readableDate(
                              trip.pickup_datetime || trip.start_date,
                            )}
                          </div>
                        </div>
                        <div
                          style={{
                            background: palette.surface,
                            padding: 12,
                            borderRadius: 12,
                            minWidth: 0,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                              color: palette.muted,
                              fontSize: 11,
                              marginBottom: 7,
                            }}
                          >
                            <Users size={14} aria-hidden="true" /> Passengers
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              lineHeight: 1.5,
                              color: "#253b59",
                            }}
                          >
                            {trip.passenger_count ?? "—"} passengers
                          </div>
                        </div>
                      </div>

                      {trip.drop_datetime && (
                        <div
                          style={{
                            marginTop: 12,
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 9,
                            color: "#62718a",
                            fontSize: 12,
                            lineHeight: 1.5,
                          }}
                        >
                          <CalendarDays
                            size={16}
                            style={{ flexShrink: 0, marginTop: 1 }}
                            aria-hidden="true"
                          />
                          <span>Drop: {readableDate(trip.drop_datetime)}</span>
                        </div>
                      )}
                      {trip.vehicle_name && (
                        <div
                          style={{
                            marginTop: 10,
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 9,
                            color: "#62718a",
                            fontSize: 12,
                            lineHeight: 1.5,
                          }}
                        >
                          <CarFront
                            size={16}
                            style={{ flexShrink: 0, marginTop: 1 }}
                            aria-hidden="true"
                          />
                          <span style={{ overflowWrap: "anywhere" }}>
                            {trip.vehicle_name}
                            {trip.registration_number
                              ? ` · ${trip.registration_number}`
                              : ""}
                          </span>
                        </div>
                      )}
                      {trip.notes && (
                        <p
                          style={{
                            margin: "12px 0 0",
                            color: "#65748c",
                            fontSize: 12,
                            lineHeight: 1.55,
                            overflowWrap: "anywhere",
                          }}
                        >
                          <span style={{ fontWeight: 600, color: "#41526b" }}>
                            Trip notes:
                          </span>{" "}
                          {trip.notes}
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        borderTop: `1px solid ${palette.line}`,
                        padding: "12px 18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          fontSize: 11,
                          color: "#718096",
                          fontWeight: 500,
                        }}
                      >
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <Wallet size={15} aria-hidden="true" /> Payments
                        </span>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <ReceiptText size={15} aria-hidden="true" /> Expenses
                        </span>
                      </div>
                      <Link
                        href={`/driver/trips/${trip.id}`}
                        aria-label={`Manage booking ${trip.booking_code || trip.id}`}
                        style={{
                          display: "inline-flex",
                          justifyContent: "center",
                          alignItems: "center",
                          gap: 8,
                          background: palette.navy,
                          color: "#fff",
                          padding: "11px 16px",
                          borderRadius: 11,
                          fontSize: 12,
                          fontWeight: 600,
                          minHeight: 42,
                          textDecoration: "none",
                        }}
                      >
                        Manage Trip <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </DriverShell>
  );
}
