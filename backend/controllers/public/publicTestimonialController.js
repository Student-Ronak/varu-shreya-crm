"use strict";

const db = require("../../config/db");

exports.list = async (_req, res) => {
  try {
    const [testimonials] = await db.query(`
      SELECT
        id,
        name,
        description,
        rating,
        location,
        testimonial_type
      FROM tbl_testimonial
      WHERE testimonial_type = 1
        AND is_active = 1
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      testimonials,
    });
  } catch (error) {
    console.error("Public testimonials error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch testimonials",
    });
  }
};
