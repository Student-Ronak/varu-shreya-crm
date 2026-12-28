"use strict";

const db = require("../../config/db");

// Public, read-only endpoint. Existing admin CRUD stays unchanged.
exports.getByRouteSlug = async (req, res) => {
  const routeSlug = String(req.params.slug || "").trim();

  if (!routeSlug || routeSlug.length > 255) {
    return res.status(400).json({ success: false, message: "Invalid route slug" });
  }

  try {
    const [routes] = await db.query(
      `SELECT r.id, r.name, r.slug, r.short_description,
              r.distance_km, r.duration_minutes,
              tt.name AS trip_type_name
       FROM tbl_taxi_routes r
       LEFT JOIN tbl_trip_type tt ON tt.id = r.trip_type_id
       WHERE r.slug = ? AND r.is_active = 1
       LIMIT 1`,
      [routeSlug],
    );

    if (!routes.length) {
      return res.status(404).json({
        success: false,
        message: "Taxi route not found or unavailable",
      });
    }

    const route = routes[0];
    const [listings] = await db.query(
      `SELECT l.id, l.route_id, l.cab_type_id,
              ct.name AS cab_type_name,
              l.car_name, l.car_model, l.seating_capacity,
              l.luggage_capacity, l.ac_type, l.car_description, l.image,
              l.regular_price, l.offer_price, l.taxes_charges,
              l.included_km, l.extra_km_charge, l.driver_allowance,
              l.toll_included, l.parking_included, l.night_charge,
              COALESCE(l.offer_price, l.regular_price) AS effective_price
       FROM tbl_taxi_listings l
       JOIN tbl_taxi_routes r ON r.id = l.route_id AND r.is_active = 1
       LEFT JOIN tbl_cab_type ct ON ct.id = l.cab_type_id
       WHERE l.route_id = ? AND l.is_active = 1
       ORDER BY l.sort_order ASC, l.id DESC`,
      [route.id],
    );

    return res.status(200).json({ success: true, route, listings });
  } catch (error) {
    console.error("Public taxi listing error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch taxi listings",
    });
  }
};
