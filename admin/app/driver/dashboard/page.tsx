"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Headset,
  MapPin,
  UserRound,
  CarFront,
  Sparkles,
  Clock3,
  Users,
} from "lucide-react";
import {
  DriverShell,
  DriverStatus,
  ActionLink,
  EmptyState,
} from "@/components/driver/DriverShell";
import {
  getDriverTrips,
  getTripCategory,
  readableDate,
  timeOfTrip,
  type DriverBooking,
} from "@/lib/driverTrips";

export default function DriverDashboard() {
  const [trips, setTrips] = useState<DriverBooking[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [tripError, setTripError] = useState("");

  useEffect(() => {
    let mounted = true;
    getDriverTrips()
      .then((response) => {
        if (mounted) setTrips(response.bookings || []);
      })
      .catch((err: unknown) => {
        if (mounted)
          setTripError(
            err instanceof Error ? err.message : "Unable to load trips",
          );
      })
      .finally(() => {
        if (mounted) setLoadingTrips(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const nextTrip = useMemo(() => {
    const ongoing = trips.find((t) => getTripCategory(t) === "Ongoing");
    if (ongoing) return ongoing;
    return (
      trips
        .filter((t) => getTripCategory(t) === "Upcoming")
        .sort((a, b) => timeOfTrip(a) - timeOfTrip(b))[0] || null
    );
  }, [trips]);

  return (
    <DriverShell>
      {(driver) => (
        <>
          <section className="vdp-hero">
            <span className="vdp-hero-kicker">
              <Sparkles size={14} /> DRIVER WORKSPACE
            </span>
            <h1>
              Hello, {driver.name.split(" ")[0]}{" "}
              <span aria-hidden="true">👋</span>
            </h1>
            <p>Welcome to Varu Shreya Driver Portal</p>
            <div className="vdp-hero-mountains" aria-hidden="true" />
          </section>

          <section className="vdp-availability">
            <div>
              <span className="vdp-subtle-label">YOUR CURRENT STATUS</span>
              <DriverStatus availability={driver.availability} />
            </div>
            <span className="vdp-status-hint">
              Managed by travel operations
            </span>
          </section>

          <section className="vdp-section">
            <div className="vdp-section-head">
              <h2>My Workspace</h2>
              <span className="vdp-section-caption">Quick access</span>
            </div>
            <div className="vdp-quick-grid">
              <ActionLink
                href="/driver/trips"
                icon={<CalendarDays size={22} />}
              >
                My Trips
              </ActionLink>

              <ActionLink href="/driver/profile" icon={<UserRound size={22} />}>
                My Profile
              </ActionLink>
              <ActionLink href="/driver/profile" icon={<Headset size={22} />}>
                Support Info
              </ActionLink>
            </div>
          </section>

          <section className="vdp-section">
            <div className="vdp-section-head">
              <h2>Next Assigned Trip</h2>
              <Link href="/driver/trips" className="vdp-see-all">
                View all <ArrowRight size={16} />
              </Link>
            </div>
            <div
              className="vdp-card"
              style={{ padding: 0, overflow: "hidden", borderRadius: 18 }}
            >
              {loadingTrips ? (
                <div style={{ padding: 20, fontSize: 13, color: "#718096" }}>
                  Loading assigned bookings…
                </div>
              ) : tripError ? (
                <div style={{ padding: 18 }}>
                  <p role="alert" className="vdp-error">
                    {tripError}
                  </p>
                </div>
              ) : nextTrip ? (
                <div>
                  <div style={{ padding: "18px 18px 15px" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        marginBottom: 17,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 500,
                          letterSpacing: 0.15,
                          color: "#697991",
                          overflowWrap: "anywhere",
                        }}
                      >
                        {nextTrip.booking_code || `Booking #${nextTrip.id}`}
                      </span>
                      <span
                        style={{
                          flexShrink: 0,
                          borderRadius: 99,
                          padding: "5px 11px",
                          background:
                            String(nextTrip.booking_status).toLowerCase() ===
                            "ongoing"
                              ? "#e5f4eb"
                              : "#fff3dc",
                          color:
                            String(nextTrip.booking_status).toLowerCase() ===
                            "ongoing"
                              ? "#247349"
                              : "#956017",
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "capitalize",
                        }}
                      >
                        {nextTrip.booking_status || "Assigned"}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "24px minmax(0,1fr)",
                        alignItems: "start",
                        gap: 10,
                        marginBottom: 17,
                      }}
                    >
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 9,
                          background: "#eef3fb",
                          display: "grid",
                          placeItems: "center",
                          color: "#2457ad",
                        }}
                      >
                        <MapPin size={15} />
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            color: "#738196",
                            fontSize: 11,
                            marginBottom: 4,
                          }}
                        >
                          Trip Route
                        </div>
                        <h3
                          style={{
                            color: "#0b234a",
                            fontWeight: 600,
                            fontSize: 17,
                            lineHeight: 1.4,
                            margin: 0,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {nextTrip.pickup_location || "Pickup not set"}
                          <span style={{ color: "#d4a764", padding: "0 7px" }}>
                            →
                          </span>
                          {nextTrip.drop_location || "Drop not set"}
                        </h3>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          background: "#f7f8fa",
                          padding: 12,
                          borderRadius: 12,
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            alignItems: "center",
                            color: "#7a8697",
                            fontSize: 11,
                            marginBottom: 7,
                          }}
                        >
                          <Clock3 size={14} /> Pickup
                        </div>
                        <div
                          style={{
                            color: "#253b59",
                            fontSize: 12,
                            fontWeight: 500,
                            lineHeight: 1.5,
                          }}
                        >
                          {readableDate(
                            nextTrip.pickup_datetime || nextTrip.start_date,
                          )}
                        </div>
                      </div>
                      <div
                        style={{
                          background: "#f7f8fa",
                          padding: 12,
                          borderRadius: 12,
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            gap: 6,
                            alignItems: "center",
                            color: "#7a8697",
                            fontSize: 11,
                            marginBottom: 7,
                          }}
                        >
                          <Users size={14} /> Passengers
                        </div>
                        <div
                          style={{
                            color: "#253b59",
                            fontSize: 12,
                            fontWeight: 500,
                          }}
                        >
                          {nextTrip.passenger_count ?? "—"} passengers
                        </div>
                      </div>
                    </div>
                    {nextTrip.vehicle_name && (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          marginTop: 12,
                          color: "#62718a",
                          fontSize: 12,
                          lineHeight: 1.5,
                          overflowWrap: "anywhere",
                        }}
                      >
                        <CarFront size={16} style={{ flexShrink: 0 }} />
                        <span>
                          {nextTrip.vehicle_name}
                          {nextTrip.registration_number
                            ? ` · ${nextTrip.registration_number}`
                            : ""}
                        </span>
                      </div>
                    )}
                  </div>
                  <div
                    style={{
                      borderTop: "1px solid #edf0f3",
                      padding: "12px 18px",
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Link
                      href={`/driver/trips/${nextTrip.id}`}
                      style={{
                        display: "inline-flex",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: 8,
                        background: "#0b234a",
                        color: "#fff",
                        padding: "11px 18px",
                        borderRadius: 11,
                        fontSize: 12,
                        fontWeight: 600,
                        minHeight: 42,
                      }}
                    >
                      View Trip <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              ) : (
                <div style={{ padding: 18 }}>
                  <EmptyState title="No upcoming trips assigned">
                    Your assigned trips will appear here.
                  </EmptyState>
                </div>
              )}
            </div>
          </section>

          <section className="vdp-section vdp-last">
            <div className="vdp-mini-row">
              <span className="vdp-mini-icon">
                <CarFront size={21} />
              </span>
              <div>
                <strong>Driver #{driver.id}</strong>
                <small>
                  {driver.driver_type
                    ? `Type: ${driver.driver_type}`
                    : "Verified driver account"}
                </small>
              </div>
              <Link href="/driver/profile" aria-label="View profile">
                <ArrowRight size={18} />
              </Link>
            </div>
          </section>
        </>
      )}
    </DriverShell>
  );
}
