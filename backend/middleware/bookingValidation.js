// Validate the simplified offline booking form (Add and Edit).
const STATUSES = new Set(['pending', 'confirmed', 'ongoing', 'completed', 'cancelled']);
const dateTimeRE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?$/;
function fail(message) { const e = new Error(message); e.status = 400; throw e; }
function realDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
function datetime(value, name) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const raw = String(value).trim();
  if (!dateTimeRE.test(raw)) fail(`Invalid ${name}`);
  const sql = raw.replace('T', ' ');
  const [date, time] = sql.split(' ');
  const [hour, minute, second = '0'] = time.split(':').map(Number);
  if (!realDate(date) || hour > 23 || minute > 59 || second > 59) fail(`Invalid ${name}`);
  return `${date} ${time.length === 5 ? `${time}:00` : time}`;
}
function amount(value, name, required = false) {
  if ((value == null || value === '') && required) fail(`${name} is required`);
  const n = value == null || value === '' ? 0 : Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 9999999999.99) fail(`Invalid ${name}`);
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
function optionalId(value, name) {
  if (value == null || value === '') return null;
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n <= 0) fail(`Invalid ${name}`);
  return n;
}
function validateBooking(req, res, next) {
  try {
    const b = req.body || {};
    const customer_name = String(b.customer_name ?? '').trim();
    const customer_phone = String(b.customer_phone ?? '').trim();
    const trip_type = String(b.trip_type ?? '').trim();
    const pickup_location = String(b.pickup_location ?? '').trim();
    const drop_location = String(b.drop_location ?? '').trim();
    const pickup_datetime = datetime(b.pickup_datetime, 'pickup date/time');
    const drop_datetime = datetime(b.drop_datetime, 'drop date/time');
    const booking_status = String(b.booking_status || 'pending').toLowerCase();
    const notes = b.notes == null ? null : String(b.notes).trim() || null;
    const driver_id = optionalId(b.driver_id, 'driver');
    const vehicle_id = optionalId(b.vehicle_id, 'vehicle');
    const deal_amount = amount(b.deal_amount ?? b.total_amount ?? b.base_amount, 'deal amount', true);
    const payment_amount = amount(
      req.method === 'POST' ? b.advance_amount : b.additional_payment,
      req.method === 'POST' ? 'advance amount' : 'additional payment'
    );
    if (!customer_name || customer_name.length > 150) fail('Customer name is required (max 150 characters)');
    if (!/^[6-9]\d{9}$/.test(customer_phone)) fail('Enter a valid 10-digit customer phone');
    if (!trip_type || trip_type.length > 60) fail('Select a valid Trip Type');
    if (!pickup_location || pickup_location.length > 255) fail('Pickup location is required');
    if (!drop_location || drop_location.length > 255) fail('Drop location is required');
    if (!pickup_datetime) fail('Pickup date/time is required');
    if (drop_datetime && drop_datetime < pickup_datetime) fail('Drop date/time cannot be before pickup');
    if (!STATUSES.has(booking_status)) fail('Invalid booking status');
    if (notes && notes.length > 5000) fail('Notes too long');
    if (deal_amount <= 0) fail('Deal amount must be greater than zero');
    if (payment_amount > deal_amount) fail('Payment cannot exceed deal amount');
    const passenger_count = b.passenger_count == null || b.passenger_count === '' ? 1 : Number(b.passenger_count);
    if (!Number.isInteger(passenger_count) || passenger_count < 1 || passenger_count > 999) fail('Invalid passenger count');
    // Dates derive from trip times; never trust stale/contradictory submitted dates.
    const start_date = pickup_datetime.slice(0, 10);
    const end_date = drop_datetime ? drop_datetime.slice(0, 10) : null;
    req.bookingInput = {
      customer_name, customer_phone, trip_type, pickup_location, drop_location,
      pickup_datetime, drop_datetime, start_date, end_date, driver_id, vehicle_id,
      deal_amount, payment_amount, booking_status, passenger_count, notes,
    };
    next();
  } catch (err) {
    return res.status(err.status || 400).json({ success: false, message: err.message });
  }
}
module.exports = { validateBooking };
