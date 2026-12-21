"use strict";

const db = require("../config/db");

// ==========================================
// HELPERS
// ==========================================

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

const toPaise = (value) => Math.round(Number(value || 0) * 100);

const rupees = (paise) => Math.round(paise) / 100;

function fail(res, err) {
  console.error("[Booking Driver Settlement]", {
    code: err.code,
    message: err.message,
  });

  return res.status(500).json({
    success: false,
    message: "Unable to load driver settlement.",
  });
}

// ==========================================
// GET BOOKING DRIVER SETTLEMENT
// GET /api/bookings/:id/driver-settlement
// ==========================================

exports.getDriverSettlement = async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const bookingId = Number(req.params.id);

  try {
    // ==========================================
    // BOOKING & DRIVER DETAILS
    // ==========================================

    const [[booking]] = await db.query(
      `
      SELECT
        b.id,
        b.driver_id,
        d.name AS driver_name
      FROM tbl_booking b
      LEFT JOIN tbl_driver d
        ON d.id = b.driver_id
      WHERE b.id = ?
      LIMIT 1
      `,
      [bookingId],
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found.",
      });
    }

    // ==========================================
    // NO DRIVER ASSIGNED
    // ==========================================

    if (!booking.driver_id) {
      return res.json({
        success: true,
        settlement: {
          booking_id: bookingId,
          driver_id: null,
          driver_name: null,

          from_client: 0,
          from_agency: 0,
          total_received: 0,

          returned_to_agency: 0,
          driver_paid_expenses: 0,
          trip_expenses_linked_to_driver: 0,

          cash_with_driver: 0,
          driver_to_agency: 0,
          agency_to_driver: 0,

          settlement_status: "not_assigned",
          settlement_label: "No Driver Assigned",
          calculation_verified: false,

          entries: [],
          note: "No driver is assigned to this booking.",
        },
      });
    }

    // ==========================================
    // DRIVER COLLECTION / ADVANCE / RETURN
    // ==========================================

    const [payments] = await db.query(
      `
      SELECT
        id,
        entry_type,
        received_from,
        amount,
        DATE_FORMAT(entry_date, '%Y-%m-%d') AS entry_date,
        remarks
      FROM tbl_driver_advances
      WHERE booking_id = ?
        AND driver_id = ?
      ORDER BY entry_date DESC, id DESC
      `,
      [bookingId, booking.driver_id],
    );

    // ==========================================
    // DRIVER LINKED TRIP EXPENSES
    // ==========================================

    const [expenses] = await db.query(
      `
      SELECT
        e.id,
        e.amount,
        DATE_FORMAT(e.expense_date, '%Y-%m-%d') AS expense_date,
        e.description,
        c.name AS charge_name
      FROM tbl_expense_details e
      LEFT JOIN tbl_charges c
        ON c.id = e.charge_id
      WHERE e.booking_id = ?
        AND e.driver_id = ?
      ORDER BY e.expense_date DESC, e.id DESC
      `,
      [bookingId, booking.driver_id],
    );

    // ==========================================
    // INITIAL TOTALS
    // ==========================================

    let client = 0;
    let agency = 0;
    let returned = 0;
    let linkedExpenses = 0;
    let unclassifiedCount = 0;

    const entries = [];

    // ==========================================
    // CALCULATE DRIVER PAYMENTS
    // ==========================================

    for (const payment of payments) {
      const amount = toPaise(payment.amount);

      const entryType = String(payment.entry_type || "")
        .toLowerCase()
        .trim();

      const source = String(payment.received_from || "")
        .toLowerCase()
        .trim();

      let kind = entryType;
      let label = "";

      // Client to Driver

      if (entryType === "collection" && source === "client") {
        client += amount;
        label = "Received From Client";
      }

      // Agency to Driver
      else if (entryType === "advance" && source === "agency") {
        agency += amount;
        label = "Received From Agency";
      }

      // Driver to Agency
      else if (entryType === "return") {
        returned += amount;
        label = "Returned To Agency";
      }

      // Unknown / Legacy Entry
      else {
        kind = "unclassified_payment";
        label = "Unclassified Payment";
        unclassifiedCount++;
      }

      entries.push({
        id: Number(payment.id),
        kind,
        label,
        source,
        amount: rupees(amount),
        date: payment.entry_date,
        remarks: payment.remarks || null,
      });
    }

    // ==========================================
    // CALCULATE TRIP EXPENSES
    // ==========================================

    for (const expense of expenses) {
      const amount = toPaise(expense.amount);

      linkedExpenses += amount;

      entries.push({
        id: Number(expense.id),
        kind: "trip_expense",
        label: expense.charge_name || "Trip Expense",
        source: expense.charge_name || "Expense",
        amount: rupees(amount),
        date: expense.expense_date,
        remarks: expense.description || null,
      });
    }

    // ==========================================
    // SORT TRANSACTION HISTORY
    // ==========================================

    entries.sort(
      (a, b) =>
        String(b.date || "").localeCompare(String(a.date || "")) || b.id - a.id,
    );

    // ==========================================
    // DRIVER CASH SETTLEMENT CALCULATION
    // ==========================================

    const totalReceived = client + agency;

    // Assumption: all driver-linked expenses
    // were paid by the assigned driver.

    const driverPaidExpenses = linkedExpenses;

    const cashWithDriver = totalReceived - driverPaidExpenses - returned;

    // Amount Driver needs to pay Agency

    const driverToAgency = Math.max(cashWithDriver, 0);

    // Amount Agency needs to pay Driver

    const agencyToDriver = Math.max(-cashWithDriver, 0);

    // ==========================================
    // SETTLEMENT STATUS
    // ==========================================

    let settlementStatus = "settled";
    let settlementLabel = "Fully Settled";

    if (cashWithDriver > 0) {
      settlementStatus = "driver_to_agency";
      settlementLabel = "Driver Has To Pay Agency";
    } else if (cashWithDriver < 0) {
      settlementStatus = "agency_to_driver";
      settlementLabel = "Agency Has To Pay Driver";
    }

    if (unclassifiedCount > 0) {
      settlementStatus = "needs_review";
      settlementLabel = "Unclassified Entries - Review Required";
    }

    // ==========================================
    // FINAL RESPONSE
    // ==========================================

    return res.status(200).json({
      success: true,

      settlement: {
        booking_id: bookingId,
        driver_id: Number(booking.driver_id),
        driver_name: booking.driver_name,

        // Received Amounts

        from_client: rupees(client),
        from_agency: rupees(agency),
        total_received: rupees(totalReceived),

        // Expenses & Returns

        returned_to_agency: rupees(returned),

        driver_paid_expenses: rupees(driverPaidExpenses),

        trip_expenses_linked_to_driver: rupees(linkedExpenses),

        // Final Cash Settlement

        cash_with_driver: rupees(cashWithDriver),

        driver_to_agency: rupees(driverToAgency),

        agency_to_driver: rupees(agencyToDriver),

        // Settlement Status

        settlement_status: settlementStatus,
        settlement_label: settlementLabel,

        // Transaction Summary

        payment_count: payments.length,
        expense_count: expenses.length,
        transaction_count: entries.length,
        unclassified_count: unclassifiedCount,

        calculation_verified: expenses.length === 0 && unclassifiedCount === 0,

        entries,

        note: "Estimated settlement assuming all driver-linked expenses were paid by the driver. Verify expense payer before final settlement.",
      },
    });
  } catch (err) {
    return fail(res, err);
  }
};
