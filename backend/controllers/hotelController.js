"use strict";
const db = require("../config/db");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const DIR = path.join(ROOT, "hotels");
const bad = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const int = (v) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null;
const trim = (v, max = 2000) =>
  String(v ?? "")
    .trim()
    .slice(0, max);
const slugify = (v) =>
  trim(v, 240)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 230);
const bool = (v) =>
  v === true || v === 1 || v === "1" || v === "true" ? 1 : 0;
const nullable = (v, max = 2000) => trim(v, max) || null;
const money = (value, name, optional = false) => {
  if (optional && (value === "" || value === null || value === undefined))
    return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 9999999999.99)
    throw bad(`Invalid ${name}`);
  return n;
};
const jsonArr = (raw, name) => {
  let value;
  try {
    value = JSON.parse(raw || "[]");
  } catch {
    throw bad(`Invalid ${name} JSON`);
  }
  if (!Array.isArray(value)) throw bad(`${name} must be an array`);
  return value;
};
const emailOK = (v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const keys = [
  "hotel_code",
  "hotel_name",
  "slug",
  "hotel_category",
  "star_rating",
  "short_description",
  "description",
  "state_id",
  "city_id",
  "locality",
  "address",
  "map_link",
  "check_in_time",
  "check_out_time",
  "contact_person",
  "contact_mobile",
  "contact_email",
  "cancellation_policy",
  "child_policy",
  "extra_bed_policy",
  "pet_policy",
  "id_proof_required",
  "smoking_policy",
  "nearby_attractions",
  "special_instructions",
  "supplier_name",
  "supplier_contact",
  "commission_type",
  "commission_value",
  "payment_terms",
  "internal_remarks",
  "is_featured",
  "is_active",
];
function parse(b) {
  const name = trim(b.hotel_name, 200),
    code = trim(b.hotel_code, 40),
    slug = slugify(b.slug || name);
  if (!name || !code || !slug)
    throw bad("Hotel name, hotel code and English slug are required");
  const state_id = int(b.state_id),
    city_id = int(b.city_id);
  if (!state_id || !city_id) throw bad("Select state and city");
  const email = nullable(b.contact_email, 180);
  if (!emailOK(email)) throw bad("Invalid contact email");
  const star =
    b.star_rating === "" || b.star_rating == null
      ? null
      : Number(b.star_rating);
  if (star !== null && (!Number.isInteger(star) || star < 1 || star > 5))
    throw bad("Stars must be between 1 and 5");
  const category = trim(b.hotel_category, 30) || "standard";
  if (!["budget", "standard", "deluxe", "luxury", "resort"].includes(category))
    throw bad("Invalid hotel category");
  const pet = trim(b.pet_policy, 30) || "not_allowed",
    smoking = trim(b.smoking_policy, 30) || "not_allowed";
  if (
    !["allowed", "not_allowed", "on_request"].includes(pet) ||
    !["allowed", "not_allowed", "designated_areas"].includes(smoking)
  )
    throw bad("Invalid hotel policy");
  const time = (v) => /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(v);
  const check_in_time = trim(b.check_in_time, 8) || "14:00",
    check_out_time = trim(b.check_out_time, 8) || "11:00";
  if (!time(check_in_time) || !time(check_out_time))
    throw bad("Invalid check-in or check-out time");
  const map = nullable(b.map_link, 700);
  if (map && !/^https?:\/\//i.test(map))
    throw bad("Map URL must start with http or https");
  const commission_type = nullable(b.commission_type, 20);
  if (commission_type && !["fixed", "percentage"].includes(commission_type))
    throw bad("Invalid commission type");
  const commission_value = money(b.commission_value, "commission", true);
  if (
    commission_type === "percentage" &&
    commission_value !== null &&
    commission_value > 100
  )
    throw bad("Commission percentage cannot exceed 100");
  const amenities = jsonArr(b.amenities, "amenities");
  if (amenities.length > 100 || amenities.some((x) => !int(x)))
    throw bad("Invalid amenities");
  const rooms = jsonArr(b.rooms, "rooms");
  if (rooms.length > 100) throw bad("Too many room types");
  const cleanRooms = rooms.map((r, i) => {
    const room_type = trim(r.room_type, 70),
      room_name = trim(r.room_name, 180),
      base_price = money(r.base_price, `room ${i + 1} base price`),
      offer_price = money(r.offer_price, `room ${i + 1} offer price`, true);
    if (!room_type || !room_name)
      throw bad(`Room ${i + 1}: type and name required`);
    if (offer_price !== null && offer_price > base_price)
      throw bad(`Room ${i + 1}: offer price exceeds base price`);
    const numeric = (val, min, max, field) => {
      const n = Number(val);
      if (!Number.isInteger(n) || n < min || n > max)
        throw bad(`Room ${i + 1}: invalid ${field}`);
      return n;
    };
    const meal_plan = trim(r.meal_plan, 3) || "EP";
    if (!["EP", "CP", "MAP", "AP"].includes(meal_plan))
      throw bad(`Room ${i + 1}: invalid meal plan`);
    return {
      room_type,
      room_name,
      total_rooms: numeric(r.total_rooms, 1, 10000, "total rooms"),
      max_adults: numeric(r.max_adults, 1, 30, "adults"),
      max_children: numeric(r.max_children, 0, 30, "children"),
      bed_type: nullable(r.bed_type, 100),
      base_price,
      offer_price,
      extra_adult_charge: money(r.extra_adult_charge, "extra adult"),
      extra_child_charge: money(r.extra_child_charge, "extra child"),
      meal_plan,
      description: nullable(r.description, 10000),
      is_active: bool(r.is_active),
      sort_order: i,
    };
  });
  const data = {
    hotel_code: code,
    hotel_name: name,
    slug,
    hotel_category: category,
    star_rating: star,
    short_description: nullable(b.short_description, 3000),
    description: nullable(b.description, 30000),
    state_id,
    city_id,
    locality: nullable(b.locality, 180),
    address: trim(b.address, 10000),
    map_link: map,
    check_in_time,
    check_out_time,
    contact_person: nullable(b.contact_person, 150),
    contact_mobile: nullable(b.contact_mobile, 20),
    contact_email: email,
    cancellation_policy: nullable(b.cancellation_policy, 10000),
    child_policy: nullable(b.child_policy, 10000),
    extra_bed_policy: nullable(b.extra_bed_policy, 10000),
    pet_policy: pet,
    id_proof_required: bool(b.id_proof_required),
    smoking_policy: smoking,
    nearby_attractions: nullable(b.nearby_attractions, 10000),
    special_instructions: nullable(b.special_instructions, 10000),
    supplier_name: nullable(b.supplier_name, 180),
    supplier_contact: nullable(b.supplier_contact, 20),
    commission_type,
    commission_value,
    payment_terms: nullable(b.payment_terms, 10000),
    internal_remarks: nullable(b.internal_remarks, 10000),
    is_featured: bool(b.is_featured),
    is_active: bool(b.is_active),
  };
  if (!data.address) throw bad("Hotel address is required");
  return {
    data,
    rooms: cleanRooms,
    amenities: [...new Set(amenities.map(Number))],
  };
}
function err(res, e) {
  console.error("Hotel Master:", e);
  const status =
    e.status ||
    (["ER_DUP_ENTRY", "ER_NO_REFERENCED_ROW_2"].includes(e.code) ? 409 : 500);
  return res
    .status(status)
    .json({
      success: false,
      message:
        status === 500
          ? "Hotel operation failed; check backend logs"
          : e.code === "ER_DUP_ENTRY"
            ? "Hotel code or slug already exists"
            : e.message,
    });
}
async function validateRefs(conn, input) {
  const [[state]] = await conn.query(
    "SELECT id FROM tbl_state WHERE id=? LIMIT 1",
    [input.data.state_id],
  );
  const [[city]] = await conn.query(
    "SELECT id FROM tbl_city WHERE id=? AND state_id=? LIMIT 1",
    [input.data.city_id, input.data.state_id],
  );
  if (!state || !city) throw bad("Selected state/city is invalid");
  if (input.amenities.length) {
    const [rows] = await conn.query(
      "SELECT id FROM tbl_hotel_amenities WHERE is_active=1 AND id IN (?)",
      [input.amenities],
    );
    if (rows.length !== input.amenities.length)
      throw bad("Invalid amenity selection");
  }
}
async function imageSave(file) {
  const meta = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .metadata()
    .catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format))
    throw bad("Invalid image file content");
  const output = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .rotate()
    .resize({
      width: 1800,
      height: 1400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 83 })
    .toBuffer();
  await fs.mkdir(DIR, { recursive: true });
  const name = `hotel-${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(DIR, name), output, { flag: "wx" });
  return name;
}
// Only delete generated hotel images from the hotel upload directory.
// Supports legacy database rows with "hotels/" prefix during migration.
async function cleanFile(file) {
  const name = String(file || "").replace(/^hotels\//, "");
  if (!/^hotel-[a-f0-9-]+\.webp$/.test(name)) return;
  await fs.unlink(path.join(DIR, name)).catch((e) => {
    if (e.code !== "ENOENT") console.error("Hotel image cleanup:", e);
  });
}
async function writeChildren(conn, id, rooms, amenities) {
  await conn.query("DELETE FROM tbl_hotel_rooms WHERE hotel_id=?", [id]);
  await conn.query("DELETE FROM tbl_hotel_amenity_map WHERE hotel_id=?", [id]);
  for (const room of rooms) {
    const cols = Object.keys(room);
    await conn.query(
      `INSERT INTO tbl_hotel_rooms (hotel_id,${cols.join(",")}) VALUES (?,${cols.map(() => "?").join(",")})`,
      [id, ...cols.map((k) => room[k])],
    );
  }
  for (const aid of amenities)
    await conn.query(
      "INSERT INTO tbl_hotel_amenity_map(hotel_id,amenity_id) VALUES (?,?)",
      [id, aid],
    );
}
async function getImages(conn, id) {
  const [items] = await conn.query(
    "SELECT id,file,is_cover,sort_order FROM tbl_hotel_images WHERE hotel_id=? ORDER BY sort_order,id",
    [id],
  );
  return items;
}
async function setCover(conn, id, cover, images) {
  let selected = null;
  if (/^old:\d+$/.test(cover)) {
    const x = Number(cover.slice(4));
    selected = images.find((im) => Number(im.id) === x)?.id || null;
  }
  if (/^new:\d+$/.test(cover)) {
    const i = Number(cover.slice(4));
    const added = images.filter((im) => im.is_new);
    selected = added[i]?.id || null;
  }
  if (!selected) selected = images[0]?.id || null;
  await conn.query("UPDATE tbl_hotel_images SET is_cover=0 WHERE hotel_id=?", [
    id,
  ]);
  if (selected)
    await conn.query(
      "UPDATE tbl_hotel_images SET is_cover=1 WHERE hotel_id=? AND id=?",
      [id, selected],
    );
  const chosen = images.find((im) => Number(im.id) === Number(selected));
  await conn.query("UPDATE tbl_hotels SET cover_image=? WHERE id=?", [
    chosen?.file || null,
    id,
  ]);
}
async function populate(conn, id) {
  const [[hotel]] = await conn.query("SELECT * FROM tbl_hotels WHERE id=?", [
    id,
  ]);
  if (!hotel) return null;
  const images = await getImages(conn, id);
  const [rooms] = await conn.query(
    "SELECT * FROM tbl_hotel_rooms WHERE hotel_id=? ORDER BY sort_order,id",
    [id],
  );
  const [am] = await conn.query(
    "SELECT amenity_id FROM tbl_hotel_amenity_map WHERE hotel_id=?",
    [id],
  );
  return { ...hotel, images, rooms, amenities: am.map((x) => x.amenity_id) };
}
exports.lookups = async (req, res) => {
  try {
    const [states, amenities] = await Promise.all([
      db.query("SELECT id,name FROM tbl_state ORDER BY name,id"),
      db.query(
        "SELECT id,amenity_name FROM tbl_hotel_amenities WHERE is_active=1 ORDER BY sort_order,id",
      ),
    ]);
    res.json({ success: true, states: states[0], amenities: amenities[0] });
  } catch (e) {
    err(res, e);
  }
};
exports.cities = async (req, res) => {
  try {
    const id = int(req.query.state_id);
    if (!id) throw bad("Select state");
    const [cities] = await db.query(
      "SELECT id,name,state_id FROM tbl_city WHERE state_id=? ORDER BY name,id",
      [id],
    );
    res.json({ success: true, cities });
  } catch (e) {
    err(res, e);
  }
};
exports.list = async (req, res) => {
  try {
    const where = [],
      args = [];
    if (req.query.state_id) {
      const id = int(req.query.state_id);
      if (!id) throw bad("Invalid state filter");
      where.push("h.state_id=?");
      args.push(id);
    }
    if (req.query.city_id) {
      const id = int(req.query.city_id);
      if (!id) throw bad("Invalid city filter");
      where.push("h.city_id=?");
      args.push(id);
    }
    if (req.query.status === "active") where.push("h.is_active=1");
    if (req.query.status === "inactive") where.push("h.is_active=0");
    if (req.query.q) {
      where.push(
        "(h.hotel_name LIKE ? OR h.hotel_code LIKE ? OR h.locality LIKE ?)",
      );
      const q = `%${String(req.query.q).slice(0, 150)}%`;
      args.push(q, q, q);
    }
    const [hotels] = await db.query(
      `SELECT h.id,h.hotel_code,h.hotel_name,h.slug,h.hotel_category,h.star_rating,h.state_id,h.city_id,s.name AS state_name,c.name AS city_name,h.cover_image,h.is_featured,h.is_active,h.created_at, (SELECT COUNT(*) FROM tbl_hotel_images i WHERE i.hotel_id=h.id) AS image_count, (SELECT COUNT(*) FROM tbl_hotel_rooms r WHERE r.hotel_id=h.id) AS room_type_count, (SELECT MIN(COALESCE(r.offer_price,r.base_price)) FROM tbl_hotel_rooms r WHERE r.hotel_id=h.id AND r.is_active=1) AS starting_price FROM tbl_hotels h LEFT JOIN tbl_state s ON s.id=h.state_id LEFT JOIN tbl_city c ON c.id=h.city_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY h.id DESC`,
      args,
    );
    res.json({ success: true, hotels });
  } catch (e) {
    err(res, e);
  }
};
exports.getOne = async (req, res) => {
  try {
    const id = int(req.params.id);
    if (!id) throw bad("Invalid hotel ID");
    const hotel = await populate(db, id);
    if (!hotel)
      return res
        .status(404)
        .json({ success: false, message: "Hotel not found" });
    res.json({ success: true, hotel });
  } catch (e) {
    err(res, e);
  }
};
exports.create = async (req, res) => {
  let conn,
    saved = [];
  try {
    const input = parse(req.body);
    if ((req.files || []).length > 5) throw bad("Maximum 5 hotel images");
    conn = await db.getConnection();
    await conn.beginTransaction();
    await validateRefs(conn, input);
    const cols = keys;
    const [created] = await conn.query(
      `INSERT INTO tbl_hotels (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`,
      cols.map((k) => input.data[k]),
    );
    const id = created.insertId;
    await writeChildren(conn, id, input.rooms, input.amenities);
    for (let i = 0; i < (req.files || []).length; i++) {
      const file = await imageSave(req.files[i]);
      saved.push(file);
      await conn.query(
        "INSERT INTO tbl_hotel_images(hotel_id,file,sort_order) VALUES (?,?,?)",
        [id, file, i],
      );
    }
    const imgs = (await getImages(conn, id)).map((x) => ({
      ...x,
      is_new: true,
    }));
    await setCover(conn, id, String(req.body.cover || ""), imgs);
    await conn.commit();
    res.status(201).json({ success: true, id, message: "Hotel created" });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    await Promise.all(saved.map(cleanFile));
    err(res, e);
  } finally {
    conn?.release();
  }
};
exports.update = async (req, res) => {
  let conn,
    saved = [],
    obsolete = [];
  try {
    const id = int(req.params.id);
    if (!id) throw bad("Invalid hotel ID");
    const input = parse(req.body);
    const removeIds = jsonArr(
      req.body.remove_image_ids,
      "removed image IDs",
    ).map(int);
    if (removeIds.some((x) => !x)) throw bad("Invalid image removal ID");
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [[found]] = await conn.query(
      "SELECT id FROM tbl_hotels WHERE id=? FOR UPDATE",
      [id],
    );
    if (!found) throw bad("Hotel not found", 404);
    await validateRefs(conn, input);
    const existing = await getImages(conn, id);
    const removeSet = new Set(removeIds);
    if (removeIds.some((x) => !existing.some((y) => Number(y.id) === x)))
      throw bad("Unknown hotel image");
    if (existing.length - removeSet.size + (req.files || []).length > 5)
      throw bad("Maximum 5 images per hotel");
    obsolete = existing
      .filter((x) => removeSet.has(Number(x.id)))
      .map((x) => x.file);
    for (const image of existing.filter((x) => removeSet.has(Number(x.id))))
      await conn.query(
        "DELETE FROM tbl_hotel_images WHERE id=? AND hotel_id=?",
        [image.id, id],
      );
    const cols = keys;
    await conn.query(
      `UPDATE tbl_hotels SET ${cols.map((k) => `${k}=?`).join(",")} WHERE id=?`,
      [...cols.map((k) => input.data[k]), id],
    );
    await writeChildren(conn, id, input.rooms, input.amenities);
    const start = existing.length;
    for (let i = 0; i < (req.files || []).length; i++) {
      const file = await imageSave(req.files[i]);
      saved.push(file);
      await conn.query(
        "INSERT INTO tbl_hotel_images(hotel_id,file,sort_order) VALUES (?,?,?)",
        [id, file, start + i],
      );
    }
    const images = await getImages(conn, id);
    const added = new Set(saved);
    await setCover(
      conn,
      id,
      String(req.body.cover || ""),
      images.map((x) => ({ ...x, is_new: added.has(x.file) })),
    );
    await conn.commit();
    await Promise.all(obsolete.map(cleanFile));
    res.json({ success: true, id, message: "Hotel updated" });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    await Promise.all(saved.map(cleanFile));
    err(res, e);
  } finally {
    conn?.release();
  }
};
exports.remove = async (req, res) => {
  let conn,
    files = [];
  try {
    const id = int(req.params.id);
    if (!id) throw bad("Invalid hotel ID");
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [[found]] = await conn.query(
      "SELECT id FROM tbl_hotels WHERE id=? FOR UPDATE",
      [id],
    );
    if (!found) throw bad("Hotel not found", 404);
    files = (await getImages(conn, id)).map((x) => x.file);
    await conn.query("DELETE FROM tbl_hotels WHERE id=?", [id]);
    await conn.commit();
    await Promise.all(files.map(cleanFile));
    res.json({ success: true, message: "Hotel deleted" });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    err(res, e);
  } finally {
    conn?.release();
  }
};
