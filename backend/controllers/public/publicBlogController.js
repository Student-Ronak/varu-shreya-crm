"use strict";

const db = require("../../config/db");

// ======================================
// PUBLIC BLOG LIST WITH CATEGORIES
// ======================================

exports.listAll = async (req, res) => {
  try {
    const [categories] = await db.query(`
      SELECT id, name, slug
      FROM tbl_blog_category
      ORDER BY name ASC
    `);

    const [blogs] = await db.query(`
      SELECT
        b.id,
        b.category_id,
        b.heading,
        b.url,
        b.short_des,
        b.image,
        b.created_at,
        c.name AS category_name,
        c.slug AS category_slug
      FROM tbl_blog b

      LEFT JOIN tbl_blog_category c
        ON c.id = b.category_id

      ORDER BY b.created_at DESC, b.id DESC
    `);

    return res.status(200).json({
      success: true,
      categories,
      blogs,
    });
  } catch (error) {
    console.error("Public blog list error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch blogs",
    });
  }
};

// ======================================
// PUBLIC BLOG DETAILS
// ======================================

exports.getDetails = async (req, res) => {
  try {
    const { slug } = req.params;

    const [blogs] = await db.query(
      `
      SELECT
        b.id,
        b.category_id,
        b.heading,
        b.url,
        b.short_des,
        b.description,
        b.image,
        b.meta_title,
        b.meta_keywords,
        b.meta_description,
        b.created_at,
        c.name AS category_name,
        c.slug AS category_slug
      FROM tbl_blog b

      LEFT JOIN tbl_blog_category c
        ON c.id = b.category_id

      WHERE b.url = ?
      LIMIT 1
      `,
      [slug],
    );

    if (!blogs.length) {
      return res.status(404).json({
        success: false,
        message: "Blog not found",
      });
    }

    const blog = blogs[0];

    const [relatedBlogs] = await db.query(
      `
      SELECT
        b.id,
        b.heading,
        b.url,
        b.short_des,
        b.image,
        b.created_at,
        c.name AS category_name
      FROM tbl_blog b

      LEFT JOIN tbl_blog_category c
        ON c.id = b.category_id

      WHERE b.category_id = ?
        AND b.id != ?

      ORDER BY b.created_at DESC, b.id DESC
      LIMIT 4
      `,
      [blog.category_id, blog.id],
    );

    return res.status(200).json({
      success: true,
      blog,
      relatedBlogs,
    });
  } catch (error) {
    console.error("Public blog details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch blog details",
    });
  }
};
