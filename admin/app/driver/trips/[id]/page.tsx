"use client";

import { useParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  CarFront,
  CircleAlert,
  Clock3,
  IndianRupee,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
  ChevronDown,
} from "lucide-react";
import { DriverShell } from "@/components/driver/DriverShell";
import { api } from "@/lib/api";
import {
  getDriverTrips,
  readableDate,
  type DriverBooking,
} from "@/lib/driverTrips";

type PaymentSource = "client" | "agency";
type PaymentMode = "cash" | "upi" | "bank_transfer" | "other";
type Charge = { id: number; name: string };
type ChargeResponse = { success: boolean; charges: Charge[] };
type PaymentRow = {
  id: number;
  amount: number | string;
  received_from: PaymentSource;
  entry_date: string;
  payment_mode: string;
  remarks?: string | null;
};
type ExpenseRow = {
  id: number;
  amount: number | string;
  category?: string | null;
  charge_name?: string | null;
  expense_image?: string | null;
  image_url?: string | null;
  expense_date: string;
  description?: string | null;
};

type PaymentResponse = { success: boolean; payments: PaymentRow[] };
type ExpenseResponse = { success: boolean; expenses: ExpenseRow[] };

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");
const fieldStyle: React.CSSProperties = {
  height: 46,
  width: "100%",
  border: "1px solid #dce3ec",
  borderRadius: 11,
  background: "#fff",
  color: "#172b49",
  padding: "0 12px",
  fontSize: 14,
  fontWeight: 400,
  outlineColor: "#1e4f8f",
};
const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: 6,
  fontSize: 12,
  fontWeight: 500,
  color: "#41526b",
};
const panelStyle: React.CSSProperties = {
  background: "#fff",
  border: "1px solid #e8e7e2",
  borderRadius: 18,
  padding: 18,
  boxShadow: "0 4px 20px rgba(11,35,74,.035)",
};
const buttonStyle: React.CSSProperties = {
  minHeight: 46,
  background: "#0b234a",
  color: "#fff",
  border: 0,
  borderRadius: 11,
  padding: "11px 16px",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
};
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
const sumAmounts = (rows: Array<{ amount: string | number }>) =>
  rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);
const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Request failed";

function DriverTripDetailsContent() {
  const params = useParams<{ id: string }>();
  const bookingId = Number(params.id);
  const validId = Number.isSafeInteger(bookingId) && bookingId > 0;
  const [trip, setTrip] = useState<DriverBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeForm, setActiveForm] = useState<"payment" | "expense" | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [payments, setPayments] = useState<PaymentRow[] | null>(null);
  const [expenses, setExpenses] = useState<ExpenseRow[] | null>(null);
  const [paymentLoadError, setPaymentLoadError] = useState("");
  const [expenseLoadError, setExpenseLoadError] = useState("");
  const [paymentSource, setPaymentSource] = useState<PaymentSource>("client");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [paymentDate, setPaymentDate] = useState(() =>
    new Date().toLocaleDateString("en-CA"),
  );
  const [reference, setReference] = useState("");
  const [paymentRemarks, setPaymentRemarks] = useState("");
  const [chargeId, setChargeId] = useState("");
  const [charges, setCharges] = useState<Charge[]>([]);
  const [chargeError, setChargeError] = useState("");
  const [chargeLoading, setChargeLoading] = useState(false);
  const [expenseImage, setExpenseImage] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [imageError, setImageError] = useState("");
  useEffect(() => {
    if (!expenseImage) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(expenseImage);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [expenseImage]);
  async function loadCharges() {
    setChargeLoading(true);
    setChargeError("");
    try {
      const result = await api<ChargeResponse>("/api/driver-trips/charges");
      if (!result.success) throw new Error("Unable to load expense types");
      setCharges(result.charges || []);
      setChargeId((old) =>
        (result.charges || []).some((c) => String(c.id) === old) ? old : "",
      );
    } catch (err) {
      setChargeError(errorMessage(err));
      setCharges([]);
    } finally {
      setChargeLoading(false);
    }
  }
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(() =>
    new Date().toLocaleDateString("en-CA"),
  );
  const [expenseDescription, setExpenseDescription] = useState("");

  async function loadFinancials(id: number) {
    const [payResult, expenseResult] = await Promise.allSettled([
      api<PaymentResponse>(`/api/driver-trips/${id}/payments`),
      api<ExpenseResponse>(`/api/driver-trips/${id}/expenses`),
    ]);
    if (payResult.status === "fulfilled") {
      setPayments(payResult.value.payments || []);
      setPaymentLoadError("");
    } else {
      setPayments(null);
      setPaymentLoadError(errorMessage(payResult.reason));
    }
    if (expenseResult.status === "fulfilled") {
      setExpenses(expenseResult.value.expenses || []);
      setExpenseLoadError("");
    } else {
      setExpenses(null);
      setExpenseLoadError(errorMessage(expenseResult.reason));
    }
  }

  useEffect(() => {
    let cancelled = false;
    if (!validId) {
      setLoading(false);
      setError("Invalid booking ID");
      return;
    }
    setLoading(true);
    getDriverTrips()
      .then(async (result) => {
        if (cancelled) return;
        const found = (result.bookings || []).find(
          (b) => Number(b.id) === bookingId,
        );
        if (!found) {
          setError("Booking not found in your assigned trips.");
          return;
        }
        setTrip(found);
        await loadFinancials(bookingId);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, validId]);

  const financials = useMemo(() => {
    if (!payments || !expenses) return null;
    const fromClient = sumAmounts(
      payments.filter((p) => p.received_from === "client"),
    );
    const fromAgency = sumAmounts(
      payments.filter((p) => p.received_from === "agency"),
    );
    const totalExpenses = sumAmounts(expenses);
    return {
      fromClient,
      fromAgency,
      totalExpenses,
      cashBeforeReturns: fromClient + fromAgency - totalExpenses,
    };
  }, [payments, expenses]);

  async function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(paymentAmount);
    if (!validId || !trip || !Number.isFinite(amount) || amount <= 0) {
      setFormMessage("Enter a valid amount greater than zero.");
      return;
    }
    setSaving(true);
    setFormMessage("");
    try {
      await api(`/api/driver-trips/${bookingId}/payments`, {
        method: "POST",
        body: JSON.stringify({
          received_from: paymentSource,
          amount,
          payment_mode: paymentMode,
          entry_date: paymentDate,
          reference_no: reference.trim() || null,
          remarks: paymentRemarks.trim() || null,
        }),
      });
      setFormMessage("Payment entry saved successfully.");
      setPaymentAmount("");
      setReference("");
      setPaymentRemarks("");
      await loadFinancials(bookingId);
      setActiveForm(null);
    } catch (err) {
      setFormMessage(`Payment not saved: ${errorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  }

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(expenseAmount);
    if (!validId || !trip || !Number.isFinite(amount) || amount <= 0) {
      setFormMessage("Enter a valid amount greater than zero.");
      return;
    }
    if (!charges.some((c) => String(c.id) === chargeId) || imageError) {
      setFormMessage(
        "Expense not saved: select a valid expense type and image.",
      );
      return;
    }
    setSaving(true);
    setFormMessage("");
    try {
      const data = new FormData();
      data.append("charge_id", chargeId);
      data.append("amount", String(amount));
      data.append("expense_date", expenseDate);
      data.append("description", expenseDescription.trim());
      if (expenseImage) data.append("expense_image", expenseImage);
      await api(`/api/driver-trips/${bookingId}/expenses`, {
        method: "POST",
        body: data,
      });
      setFormMessage("Expense saved successfully.");
      setExpenseAmount("");
      setExpenseDescription("");
      setExpenseImage(null);
      setChargeId("");
      await loadFinancials(bookingId);
      setActiveForm(null);
    } catch (err) {
      setFormMessage(`Expense not saved: ${errorMessage(err)}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DriverShell title="Trip Details">
      {() => (
        <div style={{ display: "grid", gap: 15, paddingBottom: 12 }}>
          {loading ? (
            <section style={panelStyle}>Loading your booking…</section>
          ) : error || !trip ? (
            <section style={panelStyle} role="alert">
              <CircleAlert size={22} color="#bd4e42" />
              <p>{error || "Booking not found."}</p>
            </section>
          ) : (
            <>
              <section
                style={{
                  ...panelStyle,
                  background: "linear-gradient(115deg,#0b234a,#1e4f8f)",
                  border: "none",
                  color: "#fff",
                  padding: 21,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    alignItems: "center",
                    marginBottom: 14,
                  }}
                >
                  <span
                    style={{ fontSize: 12, color: "#e2cdad", fontWeight: 500 }}
                  >
                    {trip.booking_code || `Booking #${trip.id}`}
                  </span>
                  <span
                    style={{
                      borderRadius: 999,
                      background: "#ffffff25",
                      padding: "5px 11px",
                      fontSize: 12,
                      fontWeight: 500,
                    }}
                  >
                    {trip.booking_status || "Assigned"}
                  </span>
                </div>
                <h1
                  style={{
                    fontSize: 22,
                    lineHeight: 1.4,
                    fontWeight: 600,
                    margin: "0 0 12px",
                  }}
                >
                  {trip.pickup_location || "Pickup not set"} →{" "}
                  {trip.drop_location || "Drop not set"}
                </h1>
                <div
                  style={{
                    display: "grid",
                    gap: 9,
                    fontSize: 12,
                    color: "#e3edf7",
                  }}
                >
                  <span
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <Clock3 size={16} /> Pickup:{" "}
                    {readableDate(trip.pickup_datetime || trip.start_date)}
                  </span>
                  {trip.drop_datetime && (
                    <span
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <CalendarDays size={16} /> Drop:{" "}
                      {readableDate(trip.drop_datetime)}
                    </span>
                  )}
                  <span
                    style={{ display: "flex", gap: 8, alignItems: "center" }}
                  >
                    <Users size={16} /> {trip.passenger_count ?? "—"} passengers
                  </span>
                  {trip.vehicle_name && (
                    <span
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <CarFront size={16} /> {trip.vehicle_name}
                      {trip.registration_number
                        ? ` · ${trip.registration_number}`
                        : ""}
                    </span>
                  )}
                </div>
              </section>

              {trip.notes && (
                <section style={panelStyle}>
                  <div
                    style={{ color: "#6d7990", fontSize: 12, marginBottom: 6 }}
                  >
                    Trip Notes
                  </div>
                  <p style={{ fontSize: 13, lineHeight: 1.65, margin: 0 }}>
                    {trip.notes}
                  </p>
                </section>
              )}

              <section style={panelStyle}>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: 16,
                      fontWeight: 600,
                      color: "#0b234a",
                    }}
                  >
                    Trip Cashbook
                  </h2>
                  <ShieldCheck size={18} color="#1e4f8f" />
                </div>
                <p
                  style={{
                    color: "#768396",
                    fontSize: 12,
                    lineHeight: 1.6,
                    margin: "8px 0 15px",
                  }}
                >
                  Booking-wise payments and expenses. Client collections and
                  agency advances are tracked separately.
                </p>
                {financials ? (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                      gap: 10,
                    }}
                  >
                    {[
                      ["From Client", money(financials.fromClient)],
                      ["From Agency", money(financials.fromAgency)],
                      ["Trip Expenses", money(financials.totalExpenses)],
                      [
                        "Cash Before Returns",
                        money(financials.cashBeforeReturns),
                      ],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        style={{
                          border: "1px solid #ecedf0",
                          borderRadius: 12,
                          padding: "13px 10px",
                          background: "#f9f8f5",
                          minWidth: 0,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            color: "#718096",
                            display: "block",
                          }}
                        >
                          {label}
                        </span>
                        <strong
                          style={{
                            fontSize: 17,
                            fontWeight: 600,
                            color: "#0b234a",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {value}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 11,
                      background: "#fff8eb",
                      color: "#80613a",
                      fontSize: 12,
                      lineHeight: 1.6,
                    }}
                    role="status"
                  >
                    Unable to load cashbook details.
                    {paymentLoadError && (
                      <div>Payments: {paymentLoadError}</div>
                    )}
                    {expenseLoadError && (
                      <div>Expenses: {expenseLoadError}</div>
                    )}
                  </div>
                )}
                <button
                  onClick={() => void loadFinancials(bookingId)}
                  type="button"
                  style={{
                    ...buttonStyle,
                    background: "#f0f4fa",
                    color: "#174478",
                    marginTop: 14,
                    minHeight: 39,
                  }}
                >
                  <RefreshCw size={15} /> Refresh Cashbook
                </button>
              </section>

              <section style={panelStyle}>
                <h2
                  style={{
                    margin: "0 0 14px",
                    fontSize: 16,
                    fontWeight: 600,
                    color: "#0b234a",
                  }}
                >
                  Add Trip Entry
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                    gap: 10,
                  }}
                >
                  <button
                    type="button"
                    style={{
                      ...buttonStyle,
                      background:
                        activeForm === "payment" ? "#1e4f8f" : "#0b234a",
                    }}
                    onClick={() => {
                      setFormMessage("");
                      setActiveForm(
                        activeForm === "payment" ? null : "payment",
                      );
                    }}
                  >
                    <Wallet size={17} /> Receive Payment{" "}
                    <ChevronDown size={14} />
                  </button>
                  <button
                    type="button"
                    style={{
                      ...buttonStyle,
                      background:
                        activeForm === "expense" ? "#1e4f8f" : "#0b234a",
                    }}
                    onClick={() => {
                      setFormMessage("");
                      setActiveForm(
                        activeForm === "expense" ? null : "expense",
                      );
                      if (activeForm !== "expense") void loadCharges();
                    }}
                  >
                    <ReceiptText size={17} /> Add Expense{" "}
                    <ChevronDown size={14} />
                  </button>
                </div>
                {activeForm === "payment" && (
                  <form
                    onSubmit={submitPayment}
                    style={{
                      display: "grid",
                      gap: 13,
                      marginTop: 16,
                      paddingTop: 15,
                      borderTop: "1px solid #edf0f4",
                    }}
                  >
                    <label style={labelStyle}>
                      Received From
                      <select
                        style={fieldStyle}
                        value={paymentSource}
                        onChange={(e) =>
                          setPaymentSource(e.target.value as PaymentSource)
                        }
                      >
                        <option value="client">Client</option>
                        <option value="agency">Agency</option>
                      </select>
                    </label>
                    <label style={labelStyle}>
                      Amount (₹)
                      <input
                        style={fieldStyle}
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        placeholder="Enter amount"
                      />
                    </label>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                        gap: 11,
                      }}
                    >
                      <label style={labelStyle}>
                        Mode
                        <select
                          style={fieldStyle}
                          value={paymentMode}
                          onChange={(e) =>
                            setPaymentMode(e.target.value as PaymentMode)
                          }
                        >
                          <option value="cash">Cash</option>
                          <option value="upi">UPI</option>
                          <option value="bank_transfer">Bank Transfer</option>
                          <option value="other">Other</option>
                        </select>
                      </label>
                      <label style={labelStyle}>
                        Date
                        <input
                          style={fieldStyle}
                          type="date"
                          required
                          value={paymentDate}
                          onChange={(e) => setPaymentDate(e.target.value)}
                        />
                      </label>
                    </div>
                    <label style={labelStyle}>
                      Reference No. (Optional)
                      <input
                        style={fieldStyle}
                        value={reference}
                        onChange={(e) => setReference(e.target.value)}
                        maxLength={120}
                      />
                    </label>
                    <label style={labelStyle}>
                      Remarks (Optional)
                      <textarea
                        style={{
                          ...fieldStyle,
                          height: 75,
                          paddingTop: 10,
                          resize: "vertical",
                        }}
                        value={paymentRemarks}
                        onChange={(e) => setPaymentRemarks(e.target.value)}
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={saving}
                      style={{ ...buttonStyle, opacity: saving ? 0.6 : 1 }}
                    >
                      <IndianRupee size={16} />{" "}
                      {saving ? "Saving..." : "Save Payment"}
                    </button>
                  </form>
                )}
                {activeForm === "expense" && (
                  <form
                    onSubmit={submitExpense}
                    style={{
                      display: "grid",
                      gap: 13,
                      marginTop: 16,
                      paddingTop: 15,
                      borderTop: "1px solid #edf0f4",
                    }}
                  >
                    <label style={labelStyle}>
                      Expense Type
                      <select
                        style={fieldStyle}
                        value={chargeId}
                        required
                        disabled={chargeLoading || saving}
                        onChange={(e) => setChargeId(e.target.value)}
                      >
                        <option value="">
                          {chargeLoading ? "Loading..." : "Select expense type"}
                        </option>
                        {charges.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {chargeError && (
                      <div role="alert">
                        {chargeError}{" "}
                        <button
                          type="button"
                          onClick={() => void loadCharges()}
                        >
                          Retry
                        </button>
                      </div>
                    )}
                    {!chargeLoading && !chargeError && !charges.length && (
                      <span>No active expense types configured.</span>
                    )}
                    <label style={labelStyle}>
                      Amount (₹)
                      <input
                        style={fieldStyle}
                        type="number"
                        min="0.01"
                        step="0.01"
                        required
                        value={expenseAmount}
                        onChange={(e) => setExpenseAmount(e.target.value)}
                        placeholder="Enter expense amount"
                      />
                    </label>
                    <label style={labelStyle}>
                      Expense Date
                      <input
                        style={fieldStyle}
                        type="date"
                        required
                        value={expenseDate}
                        onChange={(e) => setExpenseDate(e.target.value)}
                      />
                    </label>
                    <label style={labelStyle}>
                      Description (Optional)
                      <textarea
                        style={{
                          ...fieldStyle,
                          height: 75,
                          paddingTop: 10,
                          resize: "vertical",
                        }}
                        value={expenseDescription}
                        onChange={(e) => setExpenseDescription(e.target.value)}
                      />
                    </label>

                    <label style={labelStyle} className="expense-upload">
                      Bill / Receipt Image (Optional)
                      <input
                        className="expense-file-input"
                        key={expenseImage ? "selected" : "empty"}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={saving}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          if (
                            !["image/jpeg", "image/png", "image/webp"].includes(
                              file.type,
                            ) ||
                            file.size > 5 * 1024 * 1024
                          ) {
                            setImageError(
                              "Choose JPG, PNG or WEBP up to 5 MB.",
                            );
                            setExpenseImage(null);
                            e.target.value = "";
                            return;
                          }

                          setImageError("");
                          setExpenseImage(file);
                        }}
                      />
                      <span className="expense-upload-hint">
                        JPG, PNG, WEBP · Maximum 5 MB
                      </span>
                    </label>

                    {imageError && (
                      <div role="alert">
                        {imageError}{" "}
                        <button type="button" onClick={() => setImageError("")}>
                          Clear
                        </button>
                      </div>
                    )}
                    {preview && (
                      <div style={{ display: "grid", gap: 8 }}>
                        <img
                          src={preview}
                          alt="Receipt preview"
                          style={{
                            maxWidth: "100%",
                            maxHeight: 200,
                            objectFit: "contain",
                          }}
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            setExpenseImage(null);
                            setImageError("");
                          }}
                        >
                          Remove image
                        </button>
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={
                        saving || chargeLoading || !chargeId || !!imageError
                      }
                      style={{ ...buttonStyle, opacity: saving ? 0.6 : 1 }}
                    >
                      <ReceiptText size={16} />{" "}
                      {saving ? "Saving..." : "Save Expense"}
                    </button>
                  </form>
                )}
                {formMessage && (
                  <div
                    role="status"
                    style={{
                      marginTop: 12,
                      borderRadius: 10,
                      padding: 12,
                      background: formMessage.includes("not saved")
                        ? "#fff2ee"
                        : "#edf8ee",
                      color: formMessage.includes("not saved")
                        ? "#933e35"
                        : "#27663a",
                      fontSize: 12,
                      lineHeight: 1.5,
                    }}
                  >
                    {formMessage}
                  </div>
                )}
              </section>

              {(payments || expenses) && (
                <section style={panelStyle}>
                  <h2
                    style={{
                      margin: "0 0 12px",
                      fontSize: 16,
                      fontWeight: 600,
                      color: "#0b234a",
                    }}
                  >
                    Recent Entries
                  </h2>
                  {payments && (
                    <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
                      <strong style={{ fontSize: 12, fontWeight: 600 }}>
                        Received Payments
                      </strong>
                      {payments.length === 0 ? (
                        <span style={{ fontSize: 12, color: "#77859b" }}>
                          No payments recorded
                        </span>
                      ) : (
                        payments.slice(0, 5).map((p) => (
                          <div
                            key={`p-${p.id}`}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: 10,
                              borderBottom: "1px solid #eef0f4",
                              padding: "8px 0",
                              fontSize: 12,
                            }}
                          >
                            <span>
                              {p.received_from === "agency"
                                ? "Agency"
                                : "Client"}{" "}
                              · {p.entry_date}
                            </span>
                            <strong style={{ fontWeight: 600 }}>
                              {money(Number(p.amount))}
                            </strong>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                  {expenses && (
                    <div style={{ display: "grid", gap: 8 }}>
                      <strong style={{ fontSize: 12, fontWeight: 600 }}>
                        Trip Expenses
                      </strong>
                      {expenses.length === 0 ? (
                        <span style={{ fontSize: 12, color: "#77859b" }}>
                          No expenses recorded
                        </span>
                      ) : (
                        expenses.slice(0, 5).map((e) => (
                          <div
                            key={`e-${e.id}`}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: 10,
                              borderBottom: "1px solid #eef0f4",
                              padding: "8px 0",
                              fontSize: 12,
                            }}
                          >
                            <span>
                              {e.charge_name ||
                                e.category ||
                                e.description ||
                                "Expense"}{" "}
                              · {e.expense_date}
                              {(e.expense_image || e.image_url) && (
                                <div>
                                  <a
                                    href={`${API_BASE_URL}/uploads/expenses/${encodeURIComponent(
                                      e.expense_image
                                        ?.replace(/\\/g, "/")
                                        .split("/")
                                        .pop() || "",
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                  >
                                    View receipt
                                  </a>
                                </div>
                              )}
                            </span>
                            <strong style={{ fontWeight: 600 }}>
                              {money(Number(e.amount))}
                            </strong>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      )}
    </DriverShell>
  );
}

export default function DriverTripDetails() {
  return (
    <Suspense
      fallback={
        <div className="vdp-loading" role="status">
          Loading trip details…
        </div>
      }
    >
      <DriverTripDetailsContent />
    </Suspense>
  );
}
