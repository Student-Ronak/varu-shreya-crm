"use strict";

const db = require("../../config/db");

// ====================================
// GET POPULAR TAXI ROUTES
// ====================================

exports.getPopularRoutes = async (req, res) => {
  try {
    const [routes] = await db.query(`
      SELECT
        r.id,
        r.name,
        r.slug,
        r.short_description,
        r.trip_type_id,
        r.pickup_city_id,
        r.drop_city_id,
        r.distance_km,
        r.duration_minutes,
        r.image,
        r.sort_order,
        r.is_active,

        tt.name AS trip_type_name,
        pc.name AS pickup_city_name,
        dc.name AS drop_city_name

      FROM tbl_taxi_routes r

      LEFT JOIN tbl_trip_type tt
        ON tt.id = r.trip_type_id

      LEFT JOIN tbl_city pc
        ON pc.id = r.pickup_city_id

      LEFT JOIN tbl_city dc
        ON dc.id = r.drop_city_id

      WHERE r.is_active = 1

      ORDER BY r.sort_order ASC, r.id DESC
    `);

    return res.status(200).json({
      success: true,
      routes,
    });
  } catch (error) {
    console.error("Popular taxi routes error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch popular routes",
    });
  }
};
