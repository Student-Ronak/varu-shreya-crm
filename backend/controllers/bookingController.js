const db = require("../config/db");
const crypto = require("crypto");
const { issueReceipt } = require("../services/receiptService");

// API matches the current Add/Edit booking forms. Requires driver_id and vehicle_id
// columns already added to tbl_booking. tbl_payment schema is detected safely.
const CUSTOMER_NAMES = ["name", "customer_name", "full_name"];
const CUSTOMER_PHONES = [
  "phone",
  "mobile",
  "phone_number",
  "mobile_number",
  "contact_number",
];
const MASTER_NAMES = ["name", "trip_type_name", "trip_type", "title"];
const PAYMENT_AMOUNTS = [
  "amount",
  "payment_amount",
  "paid_amount",
  "received_amount",
];
const PAYMENT_BOOKING_IDS = ["booking_id"];
const PAYMENT_DATES = [
  "payment_date",
  "paid_at",
  "received_at",
  "transaction_date",
];
const PAYMENT_MODES = ["payment_mode", "payment_method", "mode", "method"];
const PAYMENT_TYPES = ["payment_type", "transaction_type", "type"];
const PAYMENT_STATUSES = ["status", "payment_status"];
const PAYMENT_REFERENCES = [
  "reference_number",
  "transaction_id",
  "reference_no",
];
const PAYOUT_TYPES = ["refund", "refunded", "outflow", "debit"];
const INACTIVE_PAYMENTS = [
  "failed",
  "cancelled",
  "canceled",
  "pending",
  "void",
];
const money = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const quote = (name) => `\`${String(name).replace(/`/g, "")}\``;
const selectField = (cols, names) =>
  names.find((c) => cols.some((x) => x.Field === c)) || null;
const fail = (message, status = 400) => {
  const e = new Error(message);
  e.status = status;
  throw e;
};
const positiveId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : null;
async function cols(conn, table) {
  const [r] = await conn.query(`SHOW COLUMNS FROM ${quote(table)}`);
  return r;
}

function report(res, err, where) {
  console.error(`${where}:`, err);
  const status = err.status || (err.code === "ER_DUP_ENTRY" ? 409 : 500);
  return res.status(status).json({
    success: false,
    message:
      status !== 500 || process.env.NODE_ENV === "development"
        ? err.message
        : `Unable to ${where.toLowerCase()}`,
  });
}

async function customerSchema(conn) {
  const c = await cols(conn, "tbl_customer");
  const name = selectField(c, CUSTOMER_NAMES),
    phone = selectField(c, CUSTOMER_PHONES);
  if (!name || !phone)
    fail("tbl_customer needs name and phone columns mapped", 422);
  const required = c.filter(
    (v) =>
      !["id", name, phone].includes(v.Field) &&
      v.Null === "NO" &&
      v.Default == null &&
      !String(v.Extra || "").includes("auto_increment"),
  );
  return { name, phone, required };
}
async function findOrCreateCustomer(conn, input, previousId = null) {
  const s = await customerSchema(conn);
  const [matches] = await conn.query(
    `SELECT id FROM tbl_customer WHERE ${quote(s.phone)} = ? ORDER BY id LIMIT 1 FOR UPDATE`,
    [input.customer_phone],
  );
  if (matches.length) return matches[0].id;
  // When a booking's customer phone is unchanged, preserve its existing customer ID.
  if (previousId) {
    const [existing] = await conn.query(
      `SELECT id FROM tbl_customer WHERE id = ? AND ${quote(s.phone)} = ? LIMIT 1`,
      [previousId, input.customer_phone],
    );
    if (existing.length) return previousId;
  }
  if (s.required.length)
    fail(
      `Cannot create customer: tbl_customer requires ${s.required.map((c) => c.Field).join(", ")}`,
      422,
    );
  const [r] = await conn.query(
    `INSERT INTO tbl_customer (${quote(s.name)}, ${quote(s.phone)}) VALUES (?, ?)`,
    [input.customer_name, input.customer_phone],
  );
  return r.insertId;
}
async function masterName(conn, table) {
  const name = selectField(
    await cols(conn, table),
    MASTER_NAMES.concat(["fare_type_name", "fare_type"]),
  );
  if (!name) fail(`${table} needs a recognized name column`, 422);
  return name;
}
async function validateTrip(conn, name) {
  const col = await masterName(conn, "tbl_trip_type");
  const [rows] = await conn.query(
    `SELECT id FROM tbl_trip_type WHERE ${quote(col)} = ? LIMIT 1`,
    [name],
  );
  if (!rows.length) fail("Selected Trip Type does not exist");
}
async function validateAssigned(conn, table, id, label) {
  if (id == null) return;
  const [rows] = await conn.query(
    `SELECT id FROM ${quote(table)} WHERE id = ? AND is_active = 1 FOR UPDATE`,
    [id],
  );
  if (!rows.length) fail(`${label} is not active or does not exist`);
}
async function validateAvailability(conn, input, excludeId) {
  // Pending bookings can hold tentative assignments. Confirmed/ongoing trips must not overlap.
  if (!["confirmed", "ongoing"].includes(input.booking_status)) return;
  // Open-ended bookings without a drop time are treated as occupying the rest of the day.
  const begin = input.pickup_datetime;
  const end = input.drop_datetime || `${input.start_date} 23:59:59`;
  if (end < begin) fail("Trip end must be after trip start");
  for (const [column, id, label] of [
    ["driver_id", input.driver_id, "Driver"],
    ["vehicle_id", input.vehicle_id, "Vehicle"],
  ]) {
    if (!id) continue;
    const [clashes] = await conn.query(
      `
      SELECT id, booking_code FROM tbl_booking
      WHERE ${quote(column)} = ? AND id <> ?
        AND booking_status IN ('confirmed','ongoing')
        AND COALESCE(pickup_datetime, CONCAT(start_date, ' 00:00:00')) < ?
        AND COALESCE(drop_datetime, CONCAT(COALESCE(end_date,start_date),' 23:59:59')) > ?
      LIMIT 1 FOR UPDATE
    `,
      [id, excludeId || 0, end, begin],
    );
    if (clashes.length)
      fail(
        `${label} is already assigned to ${clashes[0].booking_code} for this time range`,
        409,
      );
  }
}

// Resolve booking workflow values from tbl_status (the source of truth).
async function bookingStatusMaster(conn, code) {
  const [rows] = await conn.query(
    `SELECT id, status_code, status_name FROM tbl_status
     WHERE status_type = 'booking' AND status_code = ? AND is_active = 1
     LIMIT 1`,
    [code],
  );
  if (!rows.length)
    fail("Selected booking status is not active in tbl_status", 422);
  return rows[0];
}
const ALLOWED_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["ongoing", "cancelled"],
  ongoing: ["completed"],
  completed: [],
  cancelled: [],
};

// Reject unknown/unsafe payment schemas rather than silently dropping money.
async function paymentSchema(conn) {
  let c;
  try {
    c = await cols(conn, "tbl_payment");
  } catch (e) {
    fail(`Unable to inspect tbl_payment: ${e.message}`, 422);
  }
  const schema = {
    columns: c,
    booking: selectField(c, PAYMENT_BOOKING_IDS),
    amount: selectField(c, PAYMENT_AMOUNTS),
    date: selectField(c, PAYMENT_DATES),
    mode: selectField(c, PAYMENT_MODES),
    type: selectField(c, PAYMENT_TYPES),
    status: selectField(c, PAYMENT_STATUSES),
    reference: selectField(c, PAYMENT_REFERENCES),
  };
  if (!schema.booking || !schema.amount)
    fail("tbl_payment needs booking_id and a recognized amount column", 422);
  return schema;
}
function columnDef(s, key) {
  return s.columns.find((c) => c.Field === key);
}
function enumValues(column) {
  if (!column || !/^enum\(/i.test(column.Type || "")) return null;
  return [...String(column.Type).matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(
    (m) => m[1],
  );
}
function supportedValue(col, preferred, fallback) {
  const enums = enumValues(col);
  if (!enums) return preferred;
  const found = [preferred, ...fallback].find((x) => enums.includes(x));
  return found ?? null;
}
function paymentReceivedExpression(s, alias = "p") {
  const amount = `COALESCE(${alias}.${quote(s.amount)}, 0)`;
  // A successful advance/partial/final payment adds to the amount received.
  // Refund transactions reduce the amount received.
  const signedAmount = s.type
    ? `CASE WHEN LOWER(CAST(${alias}.${quote(s.type)} AS CHAR)) IN (${PAYOUT_TYPES.map(() => "?").join(",")}) THEN -${amount} ELSE ${amount} END`
    : amount;
  return s.status
    ? `CASE WHEN LOWER(CAST(${alias}.${quote(s.status)} AS CHAR)) IN (${INACTIVE_PAYMENTS.map(() => "?").join(",")}) THEN 0 ELSE (${signedAmount}) END`
    : signedAmount;
}
function paymentExpressionParams(s) {
  return [
    ...(s.status ? INACTIVE_PAYMENTS : []),
    ...(s.type ? PAYOUT_TYPES : []),
  ];
}
async function receivedAmount(conn, s, bookingId, lock = false) {
  // Lock payment rows if this is a write, serializing against payment writers that also lock rows.
  if (lock)
    await conn.query(
      `SELECT id FROM tbl_payment WHERE ${quote(s.booking)} = ? FOR UPDATE`,
      [bookingId],
    );
  const expression = paymentReceivedExpression(s);
  const [r] = await conn.query(
    `SELECT COALESCE(SUM(${expression}),0) AS received FROM tbl_payment p WHERE p.${quote(s.booking)} = ?`,
    [...paymentExpressionParams(s), bookingId],
  );
  return money(r[0].received || 0);
}
function requiredColumnsMissing(s, assigned) {
  return s.columns.filter(
    (c) =>
      !assigned.includes(c.Field) &&
      c.Null === "NO" &&
      c.Default == null &&
      !String(c.Extra || "").includes("auto_increment"),
  );
}
async function addPayment(conn, s, bookingId, amount, kind) {
  if (amount <= 0) return;
  const values = { [s.booking]: bookingId, [s.amount]: amount };
  if (s.date) {
    const c = columnDef(s, s.date);
    values[s.date] =
      /date\b/i.test(c.Type) && !/datetime|timestamp/i.test(c.Type)
        ? new Date().toISOString().slice(0, 10)
        : new Date();
  }
  if (s.type) {
    const type = supportedValue(columnDef(s, s.type), kind, [
      "payment",
      "receipt",
      "received",
      "credit",
    ]);
    if (type) values[s.type] = type;
  }
  if (s.status) {
    const status = supportedValue(columnDef(s, s.status), "completed", [
      "success",
      "paid",
      "received",
    ]);
    if (status) values[s.status] = status;
  }
  // If method is required, do not pretend a payment mode was provided.
  const missing = requiredColumnsMissing(s, Object.keys(values));
  if (missing.length)
    fail(
      `Cannot save payment: tbl_payment requires ${missing.map((c) => c.Field).join(", ")}. Add these to payment form or configure mapping.`,
      422,
    );
  const keys = Object.keys(values);
  const [insert] = await conn.query(
    `INSERT INTO tbl_payment (${keys.map(quote).join(",")}) VALUES (${keys.map(() => "?").join(",")})`,
    keys.map((k) => values[k]),
  );
  return insert.insertId;
}
async function syncPaymentStatus(conn, bookingId, deal, received) {
  const status =
    received <= 0 ? "unpaid" : received + 0.009 >= deal ? "paid" : "partial";
  await conn.query("UPDATE tbl_booking SET payment_status = ? WHERE id = ?", [
    status,
    bookingId,
  ]);
}
function bookingParams(input, customerId) {
  return [
    customerId,
    input.customer_phone,
    "cab",
    "offline",
    input.trip_type,
    input.pickup_location,
    input.pickup_datetime,
    input.drop_location,
    input.drop_datetime,
    input.start_date,
    input.end_date,
    input.passenger_count,
    input.driver_id,
    input.vehicle_id,
    input.deal_amount,
    input.deal_amount,
    input.booking_status,
    input.notes,
  ];
}
const BOOKING_COLS = [
  "customer_id",
  "customer_phone_snapshot",
  "booking_type",
  "source_type",
  "trip_type",
  "pickup_location",
  "pickup_datetime",
  "drop_location",
  "drop_datetime",
  "start_date",
  "end_date",
  "passenger_count",
  "driver_id",
  "vehicle_id",
  "base_amount",
  "total_amount",
  "booking_status",
  "notes",
];
// Optional fare fields are read from req.body so existing bookingValidation
// does not need to be changed. These only store data; deal calculation is unchanged.
function fareFields(body) {
  const raw = body || {};
  const hasFare = Object.prototype.hasOwnProperty.call(raw, "fare_type_id");
  const hasRate = Object.prototype.hasOwnProperty.call(raw, "rate_per_km");
  const fare =
    raw.fare_type_id == null || raw.fare_type_id === ""
      ? null
      : Number(raw.fare_type_id);
  const rate =
    raw.rate_per_km == null || raw.rate_per_km === ""
      ? null
      : Number(raw.rate_per_km);
  if (hasFare && fare !== null && (!Number.isSafeInteger(fare) || fare <= 0))
    fail("Invalid Fare Type", 422);
  if (
    hasRate &&
    rate !== null &&
    (!Number.isFinite(rate) ||
      rate < 0 ||
      rate > 99999999.99 ||
      Math.round(rate * 100) / 100 !== rate)
  )
    fail("Invalid Rate per KM", 422);
  return { hasFare, hasRate, fare, rate };
}

async function listBookingRows(conn, where = "", args = []) {
  const s = await customerSchema(conn);
  // Use DATE_FORMAT to preserve the local wall-clock values in MySQL DATETIME.
  const [rows] = await conn.query(
    `
    SELECT b.*, c.${quote(s.name)} AS customer_name,
      COALESCE(b.customer_phone_snapshot,c.${quote(s.phone)}) AS customer_phone,
      DATE_FORMAT(b.pickup_datetime,'%Y-%m-%d %H:%i:%s') AS pickup_datetime,
      DATE_FORMAT(b.drop_datetime,'%Y-%m-%d %H:%i:%s') AS drop_datetime,
      DATE_FORMAT(b.opening_reading_datetime,'%Y-%m-%d %H:%i:%s') AS opening_reading_datetime,
       DATE_FORMAT(b.closing_reading_datetime,'%Y-%m-%d %H:%i:%s') AS closing_reading_datetime,
      DATE_FORMAT(b.start_date,'%Y-%m-%d') AS start_date,
      DATE_FORMAT(b.end_date,'%Y-%m-%d') AS end_date,
      d.name AS driver_name, v.vehicle_name, v.registration_number,
      COALESCE(pay.received_amount, 0) AS received_amount,
      COALESCE(exp.total_expense, 0) AS total_expense,
      GREATEST(0, b.total_amount - COALESCE(pay.received_amount, 0)) AS pending_amount,
      COALESCE(exp.expense_count, 0) AS expense_count
    FROM tbl_booking b
    LEFT JOIN tbl_customer c ON c.id = b.customer_id
    LEFT JOIN tbl_driver d ON d.id = b.driver_id
    LEFT JOIN tbl_vehicle v ON v.id = b.vehicle_id
    LEFT JOIN (
      SELECT booking_id,
        SUM(CASE
          WHEN status <> 'successful' THEN 0
          WHEN payment_type = 'refund' THEN -amount
          ELSE amount
        END) AS received_amount
      FROM tbl_payment
      GROUP BY booking_id
    ) pay ON pay.booking_id = b.id
    LEFT JOIN (
      SELECT booking_id, SUM(amount) AS total_expense, COUNT(*) AS expense_count
      FROM tbl_expense_details
      GROUP BY booking_id
    ) exp ON exp.booking_id = b.id
    ${where}
    ORDER BY b.id DESC
  `,
    args,
  );
  return rows;
}

exports.getBookings = async (_req, res) => {
  try {
    const rows = await listBookingRows(db);
    // Booking-wise financials are calculated from saved payment and expense rows.
    return res.json({ success: true, bookings: rows });
  } catch (e) {
    return report(res, e, "Load bookings");
  }
};
exports.getBookingById = async (req, res) => {
  const id = positiveId(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid booking ID" });
  try {
    const rows = await listBookingRows(db, "WHERE b.id = ?", [id]);
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    const booking = rows[0];
    try {
      const s = await paymentSchema(db);
      booking.received_amount = await receivedAmount(db, s, id);
    } catch (paymentError) {
      console.warn("Payment total unavailable:", paymentError.message);
      booking.received_amount = null; // The Edit UI disables additional payments.
    }
    return res.json({ success: true, booking });
  } catch (e) {
    return report(res, e, "Load booking");
  }
};
exports.createBooking = async (req, res) => {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const input = req.bookingInput;
    if (!input) fail("Booking validation middleware is missing", 500);
    await validateTrip(conn, input.trip_type);
    await validateAssigned(conn, "tbl_driver", input.driver_id, "Driver");
    await validateAssigned(conn, "tbl_vehicle", input.vehicle_id, "Vehicle");
    await validateAvailability(conn, input, 0);
    // Check the payment schema before doing any writes if advance is supplied.
    const p = input.payment_amount > 0 ? await paymentSchema(conn) : null;
    const customerId = await findOrCreateCustomer(conn, input);
    const code = `VS-${crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;
    const statusMaster = await bookingStatusMaster(conn, input.booking_status);
    if (!["pending", "confirmed"].includes(input.booking_status)) {
      fail("New bookings can only be Pending or Confirmed", 422);
    }
    const fare = fareFields(req.body);
    const columns = [
      "booking_code",
      "status_id",
      ...BOOKING_COLS,
      "fare_type_id",
      "rate_per_km",
    ];
    const values = [
      code,
      statusMaster.id,
      ...bookingParams(input, customerId),
      fare.fare,
      fare.rate,
    ];
    const [result] = await conn.query(
      `INSERT INTO tbl_booking (${columns.map(quote).join(",")}) VALUES (${columns.map(() => "?").join(",")})`,
      values,
    );
    let receipt = null;
    if (p) {
      const paymentId = await addPayment(
        conn,
        p,
        result.insertId,
        input.payment_amount,
        "advance",
      );
      await syncPaymentStatus(
        conn,
        result.insertId,
        input.deal_amount,
        input.payment_amount,
      );
      receipt = await issueReceipt(conn, {
        paymentId,
        dealAmount: input.deal_amount,
        receivedAmount: input.payment_amount,
      });
    }
    await conn.commit();
    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      bookingId: result.insertId,
      booking_code: code,
      receipt,
    });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    return report(res, e, "Create booking");
  } finally {
    if (conn) conn.release();
  }
};
exports.updateBooking = async (req, res) => {
  const id = positiveId(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid booking ID" });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const input = req.bookingInput;
    if (!input) fail("Booking validation middleware is missing", 500);
    const [old] = await conn.query(
      "SELECT customer_id, booking_status, passenger_count FROM tbl_booking WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!old.length) fail("Booking not found", 404);
    // The Edit UI does not expose status or passenger count; preserve them.
    if (req.body.booking_status == null)
      input.booking_status = old[0].booking_status;
    if (req.body.passenger_count == null)
      input.passenger_count = old[0].passenger_count;
    await validateTrip(conn, input.trip_type);
    await validateAssigned(conn, "tbl_driver", input.driver_id, "Driver");
    await validateAssigned(conn, "tbl_vehicle", input.vehicle_id, "Vehicle");
    await validateAvailability(conn, input, id);
    // Required to prevent reducing deal below already received amount.
    const p = await paymentSchema(conn);
    const alreadyReceived = await receivedAmount(conn, p, id, true);
    if (input.deal_amount + 0.009 < alreadyReceived + input.payment_amount) {
      fail(
        "Deal amount cannot be less than already received + additional payment",
      );
    }
    const customerId = await findOrCreateCustomer(
      conn,
      input,
      old[0].customer_id,
    );
    const statusMaster = await bookingStatusMaster(conn, input.booking_status);

    // Optional vehicle meter fields. They belong only to the Edit Booking form.
    // No foreign keys, cross-field rules or changes to the create-booking flow.
    // Update only keys actually supplied, so older callers preserve stored values.
    const meterFields = {
      opening_reading: "decimal",
      opening_reading_datetime: "datetime",
      closing_reading: "decimal",
      closing_reading_datetime: "datetime",
    };
    const fare = fareFields(req.body);
    const fareUpdates = [];
    const fareValues = [];
    if (fare.hasFare) {
      fareUpdates.push("fare_type_id = ?");
      fareValues.push(fare.fare);
    }
    if (fare.hasRate) {
      fareUpdates.push("rate_per_km = ?");
      fareValues.push(fare.rate);
    }
    const meterUpdates = [];
    const meterValues = [];
    for (const [key, kind] of Object.entries(meterFields)) {
      if (!Object.prototype.hasOwnProperty.call(req.body || {}, key)) continue;
      const raw = req.body[key];
      let value = raw == null || raw === "" ? null : raw;
      if (value !== null && kind === "decimal") {
        value = Number(value);
        if (!Number.isFinite(value)) fail(`Invalid ${key}`, 400);
      }
      if (value !== null && kind === "datetime") {
        // HTML datetime-local uses YYYY-MM-DDTHH:mm, MySQL DATETIME uses a space.
        value = String(value).replace("T", " ");
      }
      meterUpdates.push(`${quote(key)} = ?`);
      meterValues.push(value);
    }

    await conn.query(
      `UPDATE tbl_booking SET status_id = ?, ${BOOKING_COLS.map((c) => `${quote(c)} = ?`).join(", ")}${meterUpdates.length ? `, ${meterUpdates.join(", ")}` : ""}${fareUpdates.length ? `, ${fareUpdates.join(", ")}` : ""} WHERE id = ?`,
      [
        statusMaster.id,
        ...bookingParams(input, customerId),
        ...meterValues,
        ...fareValues,
        id,
      ],
    );
    let receipt = null;
    if (input.payment_amount > 0) {
      const paymentId = await addPayment(
        conn,
        p,
        id,
        input.payment_amount,
        "partial",
      );
      receipt = await issueReceipt(conn, {
        paymentId,
        dealAmount: input.deal_amount,
        receivedAmount: money(alreadyReceived + input.payment_amount),
      });
    }
    await syncPaymentStatus(
      conn,
      id,
      input.deal_amount,
      money(alreadyReceived + input.payment_amount),
    );
    await conn.commit();
    return res.json({
      success: true,
      message: "Booking updated successfully",
      bookingId: id,
      receipt,
    });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    return report(res, e, "Update booking");
  } finally {
    if (conn) conn.release();
  }
};
exports.getBookingStatuses = async (_req, res) => {
  try {
    const [statuses] = await db.query(
      `SELECT id, status_name AS name, status_code AS code FROM tbl_status
       WHERE status_type = 'booking' AND is_active = 1 ORDER BY sort_order, id`,
    );
    return res.json({ success: true, statuses });
  } catch (e) {
    return report(res, e, "Load booking statuses");
  }
};

exports.updateBookingStatus = async (req, res) => {
  const id = positiveId(req.params.id);
  const status = String(req.body?.status_code ?? req.body?.booking_status ?? "")
    .trim()
    .toLowerCase();
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid booking ID" });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT id, booking_status, driver_id, vehicle_id, pickup_datetime, drop_datetime,
       DATE_FORMAT(start_date,'%Y-%m-%d') AS start_date FROM tbl_booking WHERE id = ? FOR UPDATE`,
      [id],
    );
    if (!rows.length) fail("Booking not found", 404);
    const current = rows[0].booking_status;
    if (current === status) {
      await conn.commit();
      return res.json({
        success: true,
        message: "Status unchanged",
        booking_status: status,
      });
    }
    if (!(ALLOWED_TRANSITIONS[current] || []).includes(status)) {
      fail(`Cannot change booking status from ${current} to ${status}`, 422);
    }
    const master = await bookingStatusMaster(conn, status);
    if (status === "confirmed" || status === "ongoing") {
      const input = {
        booking_status: status,
        pickup_datetime: rows[0].pickup_datetime,
        drop_datetime: rows[0].drop_datetime,
        start_date: rows[0].start_date,
        driver_id: rows[0].driver_id,
        vehicle_id: rows[0].vehicle_id,
      };
      await validateAvailability(conn, input, id);
    }
    await conn.query(
      "UPDATE tbl_booking SET booking_status = ?, status_id = ? WHERE id = ?",
      [master.status_code, master.id, id],
    );
    await conn.commit();
    return res.json({
      success: true,
      message: "Booking status updated",
      booking_status: master.status_code,
      status_id: master.id,
    });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    return report(res, e, "Update booking status");
  } finally {
    if (conn) conn.release();
  }
};

exports.getTripTypes = async (_req, res) => {
  try {
    const name = await masterName(db, "tbl_trip_type");
    const [rows] = await db.query(
      `SELECT id, ${quote(name)} AS name FROM tbl_trip_type ORDER BY id`,
    );
    return res.json({ success: true, trip_types: rows });
  } catch (e) {
    return report(res, e, "Load trip types");
  }
};
exports.getFareTypes = async (_req, res) => {
  try {
    const name = await masterName(db, "tbl_fare_type");
    const [rows] = await db.query(
      `SELECT id, ${quote(name)} AS name FROM tbl_fare_type ORDER BY id`,
    );
    return res.json({ success: true, fare_types: rows });
  } catch (e) {
    return report(res, e, "Load fare types");
  }
};
