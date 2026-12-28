"use strict";
const db = require("../../config/db");

const normalize = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const groupKey = (row) => JSON.stringify([
  normalize(row.car_name),
  normalize(row.car_model),
  String(row.cab_type_id),
]);
const featured = (row) => Number(row.is_featured) === 1;
const validFare = (row) => row.effective_price != null && row.effective_price !== "" && Number.isFinite(Number(row.effective_price)) && Number(row.effective_price) >= 0;
const priceRank = (row) => validFare(row) ? Number(row.effective_price) : Infinity;

async function loadRows() {
  const [rows] = await db.query(`
    SELECT l.id, l.slug, l.route_id, l.cab_type_id,
      l.car_name, l.car_model, l.car_description, l.seating_capacity,
      l.luggage_capacity, l.ac_type, l.image, l.is_featured,
      l.regular_price, l.offer_price,
      COALESCE(l.offer_price, l.regular_price) AS effective_price,
      c.name AS cab_type_name, r.name AS route_name,
      r.slug AS route_slug, r.distance_km, r.duration_minutes
    FROM tbl_taxi_listings l
    INNER JOIN tbl_taxi_routes r ON r.id = l.route_id AND r.is_active = 1
    LEFT JOIN tbl_cab_type c ON c.id = l.cab_type_id
    WHERE l.is_active = 1
    ORDER BY l.is_featured DESC, l.sort_order ASC, l.id DESC
  `);
  return rows;
}

// All matching active routes are included, even when only one row is featured.
function buildFleet(rows, featuredOnly = true) {
  const routeCounts = new Map();
  for (const row of rows) {
    const routeId = String(row.route_id);
    routeCounts.set(routeId, (routeCounts.get(routeId) || 0) + 1);
  }
  const groups = new Map();
  for (const row of rows) {
    if (!normalize(row.car_name)) continue;
    const key = groupKey(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const listings = [];
  for (const group of groups.values()) {
    if (featuredOnly && !group.some(featured)) continue;
    const representative = group.find(featured) || group[0];
    const photo = representative.image || group.find(row => row.image)?.image || null;
    const routesById = new Map();
    for (const row of group) {
      const key = String(row.route_id);
      const previous = routesById.get(key);
      if (!previous) {
        routesById.set(key, { row, count: 1 });
      } else {
        previous.count++;
        if (priceRank(row) < priceRank(previous.row)) previous.row = row;
      }
    }
    const routes = Array.from(routesById.values(), ({ row, count }) => ({
      listing_id: row.id,
      route_id: row.route_id,
      route_name: row.route_name,
      route_slug: row.route_slug,
      distance_km: row.distance_km,
      duration_minutes: row.duration_minutes,
      regular_price: row.regular_price,
      effective_price: validFare(row) ? row.effective_price : null,
      multiple_options: count > 1,
      route_cab_count: routeCounts.get(String(row.route_id)) || 0,
    }));
    listings.push({
      id: representative.id,
      slug: representative.slug || null,
      details_key: representative.slug || `id-${representative.id}`,
      car_name: representative.car_name,
      car_model: representative.car_model,
      car_description: representative.car_description,
      cab_type_id: representative.cab_type_id,
      cab_type_name: representative.cab_type_name,
      seating_capacity: representative.seating_capacity,
      luggage_capacity: representative.luggage_capacity,
      ac_type: representative.ac_type,
      image: photo,
      route_count: routes.length,
      routes,
    });
  }
  return listings;
}

exports.listFeatured = async (req, res) => {
  try {
    return res.json({ success: true, listings: buildFleet(await loadRows(), req.query?.all !== "1") });
  } catch (error) {
    console.error("Public featured taxi list:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch featured taxis" });
  }
};

exports.getDetails = async (req, res) => {
  try {
    const rows = await loadRows();
    const slug = String(req.params.slug || "");
    const match = rows.find(row => row.slug === slug)
      || (/^id-\d+$/.test(slug) ? rows.find(row => String(row.id) === slug.slice(3)) : null);
    if (!match) return res.status(404).json({ success: false, message: "Taxi not found" });
    const taxi = buildFleet(rows, false).find(item => groupKey(item) === groupKey(match));
    if (!taxi) return res.status(404).json({ success: false, message: "Taxi not found" });
    return res.json({ success: true, taxi });
  } catch (error) {
    console.error("Public taxi details:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch taxi details" });
  }
};
