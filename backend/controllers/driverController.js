"use strict";
const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");
const sharp = require("sharp");
const bcrypt = require("bcryptjs");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const driverUploadDir = path.join(UPLOAD_ROOT, "drivers");
const SELECT_FIELDS = `id, name, phone, alternate_phone, email, licence_number, photo, is_active`;
const parseId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : null;
const parseActive = (value) =>
  value === 1 || value === "1" || value === true || value === "true"
    ? 1
    : value === 0 || value === "0" || value === false || value === "false"
      ? 0
      : null;

function validateDriver(body = {}) {
  const name = String(body.name ?? "").trim();
  const phone = String(body.phone ?? "").trim();
  const alternate_phone = String(body.alternate_phone ?? "").trim() || null;
  const email =
    String(body.email ?? "")
      .trim()
      .toLowerCase() || null;
  const licence_number = String(body.licence_number ?? "")
    .trim()
    .toUpperCase();
  if (!name || name.length > 150)
    return "Driver name is required (maximum 150 characters)";
  if (!/^\+?[0-9]{10,15}$/.test(phone)) return "Enter a valid phone number";
  if (alternate_phone && !/^\+?[0-9]{10,15}$/.test(alternate_phone))
    return "Enter a valid alternate phone number";
  if (
    email &&
    (email.length > 190 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  )
    return "Enter a valid email address";
  if (!licence_number || licence_number.length > 100)
    return "Driving licence number is required (maximum 100 characters)";
  return { name, phone, alternate_phone, email, licence_number };
}
function validatePassword(raw, required = false) {
  const password = typeof raw === "string" ? raw : "";
  if (!password && !required) return null;
  if (
    Buffer.byteLength(password, "utf8") < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    return false;
  return password;
}
async function saveDriverPhoto(file) {
  if (!file) return null;
  const detected = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .metadata()
    .catch(() => null);
  if (!detected || !["jpeg", "png", "webp"].includes(detected.format)) {
    const error = new Error("Only valid JPG, PNG and WEBP photos are allowed");
    error.status = 400;
    throw error;
  }
  const bytes = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .rotate()
    .resize({
      width: 900,
      height: 900,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
  await fs.mkdir(driverUploadDir, { recursive: true });
  const filename = `driver-${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(driverUploadDir, filename), bytes, {
    flag: "wx",
  });
  return `drivers/${filename}`;
}
async function removeDriverPhoto(storedPath) {
  if (!storedPath || !/^drivers\/driver-[a-f0-9-]+\.webp$/.test(storedPath))
    return;
  try {
    await fs.unlink(path.join(UPLOAD_ROOT, storedPath));
  } catch (error) {
    if (error.code !== "ENOENT")
      console.error("Remove Driver Photo Error:", error);
  }
}
function dbError(res, error, message) {
  console.error(message, error);
  return res.status(500).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" ? { error: error.message } : {}),
  });
}

// Existing GET remains active-only by default for assignment dropdowns.
// Admin list uses ?include_inactive=1 to show and manage all drivers.
exports.getDrivers = async (req, res) => {
  try {
    const all = req.query.include_inactive === "1";
    // IMPORTANT: protect include_inactive=1 in driverRoutes with admin auth + drivers.can_view.
    const [rows] = await db.query(
      `SELECT ${SELECT_FIELDS} FROM tbl_driver ${all ? "" : "WHERE is_active=1"} ORDER BY id DESC`,
    );
    return res.status(200).json({ success: true, drivers: rows });
  } catch (error) {
    return dbError(res, error, "Unable to load drivers");
  }
};
exports.getDriverById = async (req, res) => {
  const driverId = parseId(req.params.id);
  if (!driverId)
    return res
      .status(400)
      .json({ success: false, message: "Invalid driver ID" });
  try {
    // Inactive drivers must remain editable/reactivatable.
    const [rows] = await db.query(
      `SELECT ${SELECT_FIELDS} FROM tbl_driver WHERE id=? LIMIT 1`,
      [driverId],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Driver not found" });
    return res.status(200).json({ success: true, driver: rows[0] });
  } catch (error) {
    return dbError(res, error, "Unable to load driver");
  }
};
exports.createDriver = async (req, res) => {
  const input = validateDriver(req.body);
  if (typeof input === "string")
    return res.status(400).json({ success: false, message: input });
  const password = validatePassword(req.body.password, true);
  if (!password)
    return res
      .status(400)
      .json({ success: false, message: "Password must be 8–72 bytes long" });
  const active =
    req.body.is_active === undefined ? 1 : parseActive(req.body.is_active);
  if (active === null)
    return res.status(400).json({ success: false, message: "Invalid status" });
  let photo = null;
  try {
    const hash = await bcrypt.hash(password, 12);
    photo = await saveDriverPhoto(req.file);
    const [result] = await db.query(
      `INSERT INTO tbl_driver (name,phone,alternate_phone,email,licence_number,photo,password,is_active) VALUES (?,?,?,?,?,?,?,?)`,
      [
        input.name,
        input.phone,
        input.alternate_phone,
        input.email,
        input.licence_number,
        photo,
        hash,
        active,
      ],
    );
    return res.status(201).json({
      success: true,
      message: "Driver added successfully",
      driverId: result.insertId,
      driver: { id: result.insertId, ...input, photo, is_active: active },
    });
  } catch (error) {
    if (photo) await removeDriverPhoto(photo);
    if (error.status === 400)
      return res.status(400).json({ success: false, message: error.message });
    return dbError(res, error, "Unable to add driver");
  }
};
exports.updateDriver = async (req, res) => {
  const driverId = parseId(req.params.id);
  if (!driverId)
    return res
      .status(400)
      .json({ success: false, message: "Invalid driver ID" });
  const input = validateDriver(req.body);
  if (typeof input === "string")
    return res.status(400).json({ success: false, message: input });
  const password = validatePassword(req.body.password);
  if (password === false)
    return res.status(400).json({ success: false, message: password });
  const active =
    req.body.is_active === undefined ? null : parseActive(req.body.is_active);
  if (req.body.is_active !== undefined && active === null)
    return res.status(400).json({ success: false, message: "Invalid status" });
  let newPhoto = null;
  try {
    const [rows] = await db.query(
      "SELECT id,photo,is_active FROM tbl_driver WHERE id=? LIMIT 1",
      [driverId],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Driver not found" });
    const oldPhoto = rows[0].photo;
    newPhoto = await saveDriverPhoto(req.file);
    const finalPhoto = newPhoto || oldPhoto;
    const set = [
      "name=?",
      "phone=?",
      "alternate_phone=?",
      "email=?",
      "licence_number=?",
      "photo=?",
    ];
    const args = [
      input.name,
      input.phone,
      input.alternate_phone,
      input.email,
      input.licence_number,
      finalPhoto,
    ];
    if (password) {
      set.push("password=?");
      args.push(await bcrypt.hash(password, 12));
    }
    if (active !== null) {
      set.push("is_active=?");
      args.push(active);
    }
    await db.query(`UPDATE tbl_driver SET ${set.join(", ")} WHERE id=?`, [
      ...args,
      driverId,
    ]);
    if (newPhoto && oldPhoto) await removeDriverPhoto(oldPhoto);
    return res.status(200).json({
      success: true,
      message: "Driver updated successfully",
      driverId,
      driver: {
        id: driverId,
        ...input,
        photo: finalPhoto,
        is_active: active ?? rows[0].is_active,
      },
    });
  } catch (error) {
    if (newPhoto) await removeDriverPhoto(newPhoto);
    if (error.status === 400)
      return res.status(400).json({ success: false, message: error.message });
    return dbError(res, error, "Unable to update driver");
  }
};
// PATCH /api/drivers/:id/status, secure with 'drivers.can_status' permission middleware.
exports.updateDriverStatus = async (req, res) => {
  const driverId = parseId(req.params.id);
  const active = parseActive(req.body?.is_active);
  if (!driverId || active === null)
    return res.status(400).json({
      success: false,
      message: "Valid driver ID and is_active (0/1) required",
    });
  try {
    const [result] = await db.query(
      "UPDATE tbl_driver SET is_active=? WHERE id=?",
      [active, driverId],
    );
    if (!result.affectedRows)
      return res
        .status(404)
        .json({ success: false, message: "Driver not found" });
    return res.status(200).json({
      success: true,
      message: active
        ? "Driver activated successfully"
        : "Driver deactivated successfully",
      is_active: active,
    });
  } catch (error) {
    return dbError(res, error, "Unable to update driver status");
  }
};
// Backward-compatible soft delete: NEVER erase bookings/history.
exports.deleteDriver = async (req, res) => {
  const driverId = parseId(req.params.id);
  if (!driverId)
    return res
      .status(400)
      .json({ success: false, message: "Invalid driver ID" });
  try {
    const [result] = await db.query(
      "UPDATE tbl_driver SET is_active=0 WHERE id=? AND is_active=1",
      [driverId],
    );
    if (!result.affectedRows)
      return res.status(404).json({
        success: false,
        message: "Driver not found or already inactive",
      });
    return res
      .status(200)
      .json({ success: true, message: "Driver deactivated successfully" });
  } catch (error) {
    return dbError(res, error, "Unable to deactivate driver");
  }
};
