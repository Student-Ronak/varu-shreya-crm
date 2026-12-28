"use strict";
const {
  db,
  fail,
  id,
  optionalId,
  number,
  text,
  slug,
  bool,
  error,
  lookup,
  exists,
  saveImage,
  discardImage,
} = require("./taxiCommon");
const TABLE = "tbl_taxi_routes",
  FOLDER = "taxi-routes",
  PREFIX = "route";
const fields = [
  "name",
  "slug",
  "short_description",
  "trip_type_id",
  "pickup_city_id",
  "drop_city_id",
  "distance_km",
  "duration_minutes",
  "image",
  "sort_order",
  "is_active",
];
async function parsed(body) {
  const name = text(body.name, 255);
  const s = slug(body.slug || name);
  if (!name || !s) throw fail("Route name and slug required");
  const trip_type_id = id(body.trip_type_id),
    pickup_city_id = optionalId(body.pickup_city_id),
    drop_city_id = optionalId(body.drop_city_id);
  if (!trip_type_id || !(await exists("tbl_trip_type", trip_type_id)))
    throw fail("Select a valid trip type");
  if (
    (body.pickup_city_id && !pickup_city_id) ||
    (body.drop_city_id && !drop_city_id)
  )
    throw fail("Invalid city");
  for (const c of [pickup_city_id, drop_city_id])
    if (c && !(await exists("tbl_city", c))) throw fail("City not found");
  return {
    name,
    slug: s,
    short_description: text(body.short_description, 500) || null,
    trip_type_id,
    pickup_city_id,
    drop_city_id,
    distance_km: number(body.distance_km, "distance", { nullable: true }),
    duration_minutes: number(body.duration_minutes, "duration", {
      nullable: true,
      integer: true,
      max: 1000000,
    }),
    sort_order: number(body.sort_order ?? 0, "sort order", {
      integer: true,
      max: 1000000,
    }),
    is_active: bool(body.is_active),
  };
}
exports.lookups = async (_req, res) => {
  try {
    const [trip_types, cities] = await Promise.all([
      lookup("tbl_trip_type"),
      lookup("tbl_city"),
    ]);
    res.json({ success: true, trip_types, cities });
  } catch (e) {
    error(res, e);
  }
};
exports.list = async (_req, res) => {
  try {
    const [routes] = await db.query(
      `SELECT r.*, (SELECT COUNT(*) FROM tbl_taxi_listings l WHERE l.route_id=r.id) AS listing_count FROM ${TABLE} r ORDER BY sort_order,id DESC`,
    );
    res.json({ success: true, routes });
  } catch (e) {
    error(res, e);
  }
};
exports.getOne = async (req, res) => {
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid route ID");
    const [rows] = await db.query(`SELECT * FROM ${TABLE} WHERE id=?`, [key]);
    if (!rows.length) throw fail("Route not found", 404);
    res.json({ success: true, route: rows[0] });
  } catch (e) {
    error(res, e);
  }
};
exports.create = async (req, res) => {
  let img = null;
  try {
    const data = await parsed(req.body);
    img = await saveImage(req.file, FOLDER, PREFIX);
    const values = fields.map((k) => (k === "image" ? img : data[k]));
    const [result] = await db.query(
      `INSERT INTO ${TABLE} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      values,
    );
    return res.status(201).json({ success: true, id: result.insertId });
  } catch (e) {
    if (img) await discardImage(img, FOLDER, PREFIX);
    return error(res, e);
  }
};
exports.update = async (req, res) => {
  let img = null;
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid route ID");
    const data = await parsed(req.body);
    const [rows] = await db.query(`SELECT image FROM ${TABLE} WHERE id=?`, [
      key,
    ]);
    if (!rows.length) throw fail("Route not found", 404);
    img = await saveImage(req.file, FOLDER, PREFIX);
    const old = rows[0].image;
    const final = img || (bool(req.body.remove_image) ? null : old);
    const values = fields.map((k) => (k === "image" ? final : data[k]));
    await db.query(
      `UPDATE ${TABLE} SET ${fields.map((k) => `${k}=?`).join(",")} WHERE id=?`,
      [...values, key],
    );
    if ((img || bool(req.body.remove_image)) && old)
      await discardImage(old, FOLDER, PREFIX);
    return res.json({ success: true, message: "Route updated" });
  } catch (e) {
    if (img) await discardImage(img, FOLDER, PREFIX);
    return error(res, e);
  }
};
exports.status = async (req, res) => {
  try {
    const key = id(req.params.id);
    if (!key || ![0, 1, "0", "1"].includes(req.body.is_active))
      throw fail("Invalid status");
    const [r] = await db.query(`UPDATE ${TABLE} SET is_active=? WHERE id=?`, [
      Number(req.body.is_active),
      key,
    ]);
    if (!r.affectedRows) throw fail("Route not found", 404);
    res.json({ success: true });
  } catch (e) {
    error(res, e);
  }
};
exports.remove = async (req, res) => {
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid route ID");
    const [rows] = await db.query(`SELECT image FROM ${TABLE} WHERE id=?`, [
      key,
    ]);
    if (!rows.length) throw fail("Route not found", 404);
    const [count] = await db.query(
      "SELECT COUNT(*) AS count FROM tbl_taxi_listings WHERE route_id=?",
      [key],
    );
    if (count[0].count) throw fail("Delete linked taxi listings first", 409);
    await db.query(`DELETE FROM ${TABLE} WHERE id=?`, [key]);
    await discardImage(rows[0].image, FOLDER, PREFIX);
    res.json({ success: true });
  } catch (e) {
    error(res, e);
  }
};
