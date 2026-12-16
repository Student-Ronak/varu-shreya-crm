const db = require('../config/db');

exports.summary = async (req, res) => {
  try {
    const [[bookings], [enquiries], [drivers], [invoices], [payments], [commissions], [recent]] = await Promise.all([
      db.query(`SELECT COUNT(*) AS total, SUM(booking_status = 'pending') AS pending, SUM(booking_status = 'confirmed') AS confirmed, COALESCE(SUM(CASE WHEN booking_status <> 'cancelled' THEN total_amount ELSE 0 END),0) AS booking_value FROM tbl_booking`),
      db.query(`SELECT COUNT(*) AS total FROM tbl_enquiry`),
      db.query(`SELECT COUNT(*) AS total, SUM(availability = 'available' AND is_active = 1) AS available FROM tbl_driver`),
      db.query(`SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN status NOT IN ('void','draft') THEN total_amount ELSE 0 END),0) AS billed FROM tbl_invoice`),
      db.query(`SELECT COALESCE(SUM(CASE WHEN status = 'successful' AND payment_type <> 'refund' THEN amount ELSE 0 END),0) AS received, COALESCE(SUM(CASE WHEN status IN ('successful','refunded') AND payment_type = 'refund' THEN amount ELSE 0 END),0) AS refunded FROM tbl_payment`),
      db.query(`SELECT COALESCE(SUM(CASE WHEN status IN ('approved','paid') THEN commission_amount ELSE 0 END),0) AS payable FROM tbl_commission`),
      db.query(`SELECT b.id, b.booking_code, b.booking_status, b.start_date, b.total_amount, c.name AS customer_name FROM tbl_booking b JOIN tbl_customer c ON c.id=b.customer_id ORDER BY b.created_at DESC,b.id DESC LIMIT 6`)
    ]);
    const received = Number(payments[0].received) - Number(payments[0].refunded);
    const totalBookingValue = Number(bookings[0].booking_value);
    return res.json({
      success: true,
      stats: {
        bookings: Number(bookings[0].total),
        pending_bookings: Number(bookings[0].pending),
        confirmed_bookings: Number(bookings[0].confirmed),
        enquiries: Number(enquiries[0].total),
        drivers: Number(drivers[0].total),
        available_drivers: Number(drivers[0].available),
        invoices: Number(invoices[0].total),
        booking_value: totalBookingValue,
        received,
        pending_collection: Math.max(0, totalBookingValue - received),
        commissions: Number(commissions[0].payable),
      },
      recent_bookings: recent,
    });
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return res.status(500).json({ success: false, message: 'Unable to load dashboard summary' });
  }
};
