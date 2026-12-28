"use strict";

const db = require("../../config/db");

const SERVICES = new Set([
  "Cabs & Transfers",
  "Hotels & Stays",
  "Tirth Yatra",
  "Holiday Packages",
  "Other Travel Enquiry",
]);
const TRAVELLERS = new Set(["1", "2", "3", "4", "5", "6", "7+"]);

function field(body, key, max, required = false) {
  const value = body[key];
  if (value == null || value === "") {
    if (required) throw new Error(`${key} is required.`);
    return null;
  }
  if (typeof value !== "string" || value.trim().length > max) {
    throw new Error(`Invalid ${key}.`);
  }
  const trimmed = value.trim();
  if (!trimmed && required) throw new Error(`${key} is required.`);
  return trimmed || null;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1000-01-01") return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

exports.create = async (req, res) => {
  let values;
  try {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("Invalid enquiry data.");
    }
    const name = field(body, "name", 150, true);
    const mobile = field(body, "mobile", 10, true);
    const email = field(body, "email", 254);
    const service = field(body, "service", 100, true);
    const travelDate = field(body, "travel_date", 10);
    const travellers = field(body, "travellers", 8);
    const message = field(body, "message", 5000);

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Enter a valid email address.");
    }
    if (!SERVICES.has(service)) throw new Error("Select a valid service.");
    if (travelDate && !validDate(travelDate)) throw new Error("Invalid travel date.");
    if (travellers && !TRAVELLERS.has(travellers)) throw new Error("Invalid traveller count.");

    values = [name, mobile, email, service, travelDate, travellers, message];
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }

  try {
    const [result] = await db.query(
      "INSERT INTO tbl_contact_enquiry (name, mobile, email, service, travel_date, travellers, message) VALUES (?, ?, ?, ?, ?, ?, ?)",
      values,
    );
    return res.status(201).json({
      success: true,
      id: result.insertId,
      message: "Thank you! Your enquiry has been submitted. Our travel team will contact you.",
    });
  } catch (err) {
    console.error("[Public Contact Enquiry] Unable to insert:", err.code || "Database error");
    return res.status(500).json({
      success: false,
      message: "Unable to submit enquiry. Please try again.",
    });
  }
};
