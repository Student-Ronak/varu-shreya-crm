"use strict";
const db = require("../config/db");

const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) === value;

exports.getOverview = async (req, res) => {
  try {
    const from = typeof req.query.from === "string" ? req.query.from.trim() : "";
    const to = typeof req.query.to === "string" ? req.query.to.trim() : "";
    if ((from && !isDate(from)) || (to && !isDate(to)) || (from && to && from > to)) {
      return res.status(422).json({success:false,message:"Invalid date range. Use YYYY-MM-DD and ensure From is before To."});
    }
    // Pre-aggregate payments/expenses independently so joining them cannot multiply rows.
    // Booking balance & gross margin are lifetime values for each booking; report dates
    // select booking cohorts by trip start date, collections by payment date, expenses by expense date.
    const whereBooking = [];
    const bookingArgs = [];
    if (from) { whereBooking.push("b.start_date >= ?"); bookingArgs.push(from); }
    if (to) { whereBooking.push("b.start_date <= ?"); bookingArgs.push(to); }
    const [bookings] = await db.query(`
      SELECT b.id, b.booking_code, b.booking_status,
             DATE_FORMAT(b.start_date,'%Y-%m-%d') AS start_date,
             b.pickup_location, b.drop_location,
             c.name AS customer_name,
             COALESCE(d.name,'') AS driver_name,
             COALESCE(v.vehicle_name,'') AS vehicle_name,
             b.total_amount AS deal_amount,
             COALESCE(p.received_amount,0) AS received_amount,
             GREATEST(0,b.total_amount-COALESCE(p.received_amount,0)) AS pending_amount,
             COALESCE(e.total_expense,0) AS total_expense,
             (b.total_amount-COALESCE(e.total_expense,0)) AS gross_margin
      FROM tbl_booking b
      LEFT JOIN tbl_customer c ON c.id = b.customer_id
      LEFT JOIN tbl_driver d ON d.id = b.driver_id
      LEFT JOIN tbl_vehicle v ON v.id = b.vehicle_id
      LEFT JOIN (
        SELECT booking_id, SUM(CASE
          WHEN status = 'successful' AND payment_type = 'refund' THEN -amount
          WHEN status = 'successful' AND payment_type IN ('advance','partial','final') THEN amount
          ELSE 0 END) AS received_amount
        FROM tbl_payment GROUP BY booking_id
      ) p ON p.booking_id = b.id
      LEFT JOIN (
        SELECT booking_id,SUM(amount) AS total_expense
        FROM tbl_expense_details GROUP BY booking_id
      ) e ON e.booking_id = b.id
      ${whereBooking.length ? "WHERE " + whereBooking.join(" AND ") : ""}
      ORDER BY b.start_date DESC,b.id DESC`, bookingArgs);

    const paymentWhere = [];
    const paymentArgs = [];
    if (from) { paymentWhere.push("p.payment_date >= ?"); paymentArgs.push(`${from} 00:00:00`); }
    if (to) { paymentWhere.push("p.payment_date < DATE_ADD(?,INTERVAL 1 DAY)"); paymentArgs.push(to); }
    const [payments] = await db.query(`
      SELECT p.id,p.booking_id,b.booking_code,c.name AS customer_name,
             p.amount,p.payment_type,p.payment_method,p.status,
             DATE_FORMAT(p.payment_date,'%Y-%m-%d') AS payment_date,
             p.transaction_reference
      FROM tbl_payment p
      JOIN tbl_booking b ON b.id = p.booking_id
      LEFT JOIN tbl_customer c ON c.id = b.customer_id
      ${paymentWhere.length ? "WHERE " + paymentWhere.join(" AND ") : ""}
      ORDER BY p.payment_date DESC,p.id DESC`, paymentArgs);

    const expenseWhere = [];
    const expenseArgs = [];
    if (from) { expenseWhere.push("e.expense_date >= ?"); expenseArgs.push(from); }
    if (to) { expenseWhere.push("e.expense_date <= ?"); expenseArgs.push(to); }
    const [expenses] = await db.query(`
      SELECT e.id,e.booking_id,b.booking_code,cust.name AS customer_name,
             cat.name AS charge_name,e.amount,e.description,
             DATE_FORMAT(e.expense_date,'%Y-%m-%d') AS expense_date,
             COALESCE(d.name,'') AS driver_name
      FROM tbl_expense_details e
      JOIN tbl_booking b ON b.id = e.booking_id
      LEFT JOIN tbl_customer cust ON cust.id = b.customer_id
      LEFT JOIN tbl_charges cat ON cat.id = e.charge_id
      LEFT JOIN tbl_driver d ON d.id = e.driver_id
      ${expenseWhere.length ? "WHERE " + expenseWhere.join(" AND ") : ""}
      ORDER BY e.expense_date DESC,e.id DESC`, expenseArgs);

    return res.json({success:true,bookings,payments,expenses,from:from || null,to:to || null});
  } catch (err) {
    console.error("Reports overview:",err);
    return res.status(500).json({success:false,message:process.env.NODE_ENV === 'production' ? 'Unable to load reports.' : err.message});
  }
};
