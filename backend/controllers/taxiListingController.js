"use strict";
const {
  db,
  fail,
  id,
  number,
  text,
  bool,
  error,
  lookup,
  exists,
  saveImage,
  discardImage,
} = require("./taxiCommon");
const TABLE = "tbl_taxi_listings",
  FOLDER = "taxi-listings",
  PREFIX = "taxi";
const fields = [
  "route_id",
  "cab_type_id",
  "car_name",
  "car_model",
  "seating_capacity",
  "luggage_capacity",
  "ac_type",
  "car_description",
  "image",
  "regular_price",
  "offer_price",
  "taxes_charges",
  "included_km",
  "extra_km_charge",
  "driver_allowance",
  "toll_included",
  "parking_included",
  "night_charge",
  "is_active",
  "sort_order",
];
async function parsed(body) {
  const route_id = id(body.route_id),
    cab_type_id = id(body.cab_type_id),
    car_name = text(body.car_name, 150);
  if (!route_id || !(await exists("tbl_taxi_routes", route_id)))
    throw fail("Select a valid route");
  if (!cab_type_id || !(await exists("tbl_cab_type", cab_type_id)))
    throw fail("Select a valid cab type");
  if (!car_name) throw fail("Car name required");
  const regular_price = number(body.regular_price, "regular price", {
      max: 9999999999,
    }),
    offer_price = number(body.offer_price, "offer price", {
      nullable: true,
      max: 9999999999,
    });
  if (offer_price !== null && offer_price > regular_price)
    throw fail("Offer price cannot exceed regular price");
  const ac_type = body.ac_type || "ac";
  if (!["ac", "non_ac"].includes(ac_type)) throw fail("Invalid AC type");
  return {
    route_id,
    cab_type_id,
    car_name,
    car_model: text(body.car_model, 150) || null,
    seating_capacity: number(body.seating_capacity ?? 4, "seats", {
      integer: true,
      min: 1,
      max: 100,
    }),
    luggage_capacity: number(body.luggage_capacity ?? 0, "luggage", {
      integer: true,
      max: 100,
    }),
    ac_type,
    car_description: text(body.car_description, 500) || null,
    regular_price,
    offer_price,
    taxes_charges: number(body.taxes_charges ?? 0, "taxes"),
    included_km: number(body.included_km, "included KM", { nullable: true }),
    extra_km_charge: number(body.extra_km_charge, "extra KM", {
      nullable: true,
    }),
    driver_allowance: number(body.driver_allowance ?? 0, "driver allowance"),
    toll_included: bool(body.toll_included),
    parking_included: bool(body.parking_included),
    night_charge: number(body.night_charge ?? 0, "night charge"),
    is_active: bool(body.is_active),
    sort_order: number(body.sort_order ?? 0, "sort order", {
      integer: true,
      max: 1000000,
    }),
  };
}
exports.lookups = async (_req, res) => {
  try {
    const [cab_types, rows] = await Promise.all([
      lookup("tbl_cab_type"),
      db.query(
        "SELECT id,name FROM tbl_taxi_routes WHERE is_active=1 ORDER BY name",
      ),
    ]);
    res.json({ success: true, cab_types, routes: rows[0] });
  } catch (e) {
    error(res, e);
  }
};
exports.list = async (_req, res) => {
  try {
    const [listings] = await db.query(
      `SELECT l.*,r.name AS route_name FROM ${TABLE} l JOIN tbl_taxi_routes r ON r.id=l.route_id ORDER BY l.sort_order,l.id DESC`,
    );
    res.json({ success: true, listings });
  } catch (e) {
    error(res, e);
  }
};
exports.getOne = async (req, res) => {
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid listing ID");
    const [rows] = await db.query(`SELECT * FROM ${TABLE} WHERE id=?`, [key]);
    if (!rows.length) throw fail("Taxi listing not found", 404);
    res.json({ success: true, listing: rows[0] });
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
    const [r] = await db.query(
      `INSERT INTO ${TABLE} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      values,
    );
    return res.status(201).json({ success: true, id: r.insertId });
  } catch (e) {
    if (img) await discardImage(img, FOLDER, PREFIX);
    return error(res, e);
  }
};
exports.update = async (req, res) => {
  let img = null;
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid listing ID");
    const data = await parsed(req.body);
    const [rows] = await db.query(`SELECT image FROM ${TABLE} WHERE id=?`, [
      key,
    ]);
    if (!rows.length) throw fail("Taxi listing not found", 404);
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
    return res.json({ success: true });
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
    if (!r.affectedRows) throw fail("Listing not found", 404);
    res.json({ success: true });
  } catch (e) {
    error(res, e);
  }
};
exports.remove = async (req, res) => {
  try {
    const key = id(req.params.id);
    if (!key) throw fail("Invalid listing ID");
    const [rows] = await db.query(`SELECT image FROM ${TABLE} WHERE id=?`, [
      key,
    ]);
    if (!rows.length) throw fail("Listing not found", 404);
    await db.query(`DELETE FROM ${TABLE} WHERE id=?`, [key]);
    await discardImage(rows[0].image, FOLDER, PREFIX);
    res.json({ success: true });
  } catch (e) {
    error(res, e);
  }
};
