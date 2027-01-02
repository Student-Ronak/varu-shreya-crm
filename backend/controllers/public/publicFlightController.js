"use strict";
const service = require("../../services/flight/serpapiService");

function bad(message) { return Object.assign(new Error(message), { status: 400 }); }
function sendError(res, error) {
  const status = [400, 429, 502, 503].includes(error.status) ? error.status : 500;
  return res.status(status).json({
    success: false,
    message: status === 500 ? "Unable to search flights." : error.message,
  });
}
function count(value, fallback, min, max, field) {
  if (value == null) value = fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw bad("Invalid " + field + ".");
  }
  return value;
}
function airport(value) {
  const code = typeof value === "string" ? value.trim().toUpperCase() : "";
  if (!/^[A-Z]{3}$/.test(code)) throw bad("Select a valid airport.");
  return code;
}
function day(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw bad("Invalid travel date.");
  const d = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw bad("Invalid travel date.");
  return value;
}

exports.airports = async (req, res) => {
  try {
    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q.length < 2 || q.length > 80) throw bad("Enter 2–80 characters.");
    return res.json({ success: true, airports: await service.airports(q.toLowerCase()) });
  } catch (e) { return sendError(res, e); }
};

exports.search = async (req, res) => {
  try {
    const b = req.body || {};
    const origin = airport(b.origin), destination = airport(b.destination);
    if (origin === destination) throw bad("Origin and destination must be different.");
    const trip_type = b.trip_type || "one_way";
    if (!["one_way", "round_trip"].includes(trip_type)) throw bad("Invalid trip type.");
    const departure_date = day(b.departure_date);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(new Date());
    const part = k => today.find(v => v.type === k).value;
    if (departure_date < [part("year"), part("month"), part("day")].join("-")) throw bad("Departure date is in the past.");
    const return_date = trip_type === "round_trip" ? day(b.return_date) : null;
    if (return_date && return_date < departure_date) throw bad("Return date cannot be before departure.");
    const adults = count(b.adults, 1, 1, 9, "adults");
    const children = count(b.children, 0, 0, 8, "children");
    const infants = count(b.infants, 0, 0, adults, "infants");
    if (adults + children + infants > 9) throw bad("Select up to 9 travellers.");
    const cabin_class = count(b.cabin_class, 1, 1, 4, "cabin class");
    const departure_token = b.departure_token || null;
    if (departure_token !== null && (trip_type !== "round_trip" || typeof departure_token !== "string" || departure_token.length > 16000)) {
      throw bad("Invalid departure token.");
    }
    const result = await service.search({
      origin, destination, trip_type, departure_date, return_date, adults, children, infants, cabin_class, departure_token,
    });
    return res.json({ success: true, ...result });
  } catch (e) { return sendError(res, e); }
};
