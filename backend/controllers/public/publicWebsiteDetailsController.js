"use strict";

const db = require("../../config/db");
const fs = require("fs");
const path = require("path");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../../uploads"),
);
const IMAGE_DIR = path.join(UPLOAD_ROOT, "website");

const TEXT_FIELDS = [
  "site_name", "tagline", "email", "phone1", "phone2", "phone3", "phone4",
  "address", "address1", "address2", "map",
  "facebook_url", "instagram_url", "linkedin_url", "twitter_url",
  "youtube_url", "whatsapp_url", "description", "about_since",
  "about_us_heading", "about_us_sub_heading", "about_short", "video_link",
  "mission_heading", "mission_description", "vision_heading",
  "vision_description", "value_heading", "value_description",
  "meta_title", "meta_keywords", "meta_description",
  "about_meta_title", "about_meta_keywords", "about_meta_description",
  "blog_meta_title", "blog_meta_keywords", "blog_meta_description",
  "contact_meta_title", "contact_meta_keywords", "contact_meta_description",
  "copyright_text",
  "point1", "value1", "point2", "value2", "point3", "value3", "point4", "value4",
  "terms", "privacy", "cancellation_refund_policy",
];

const IMAGE_FIELDS = [
  "logo", "footer_logo", "favicon", "about_image", "mission_image", "vision_image",
];

const IMAGE_FIELD_SET = new Set(IMAGE_FIELDS);

function safeName(name) {
  return typeof name === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/i.test(name)
    ? name
    : null;
}

function fail(res, status, message) {
  return res.status(status).json({ success: false, message });
}

exports.getWebsiteDetails = async (_req, res) => {
  try {
    const columns = [...TEXT_FIELDS, ...IMAGE_FIELDS]
      .map((field) => "\`" + field + "\`")
      .join(", ");

    const [rows] = await db.query(
      `SELECT ${columns} FROM tbl_website_details WHERE id = ? LIMIT 1`,
      [1],
    );

    if (!rows.length) return fail(res, 404, "Website details not found.");

    const row = rows[0];
    const details = { id: 1 };

    for (const field of TEXT_FIELDS) {
      details[field] = row[field] ?? null;
    }

    for (const field of IMAGE_FIELDS) {
      details[`${field}_url`] = safeName(row[field])
        ? `/api/public/website-details/images/${field}`
        : null;
    }

    res.setHeader("Cache-Control", "no-store");
    return res.json({ success: true, details });
  } catch (err) {
    console.error("[Public Website Details]", err);
    return fail(res, 500, "Unable to fetch website details.");
  }
};

exports.getWebsiteImage = async (req, res, next) => {
  try {
    const field = req.params.field;
    if (!IMAGE_FIELD_SET.has(field)) {
      return fail(res, 404, "Image not found.");
    }

    const [rows] = await db.query(
      `SELECT \`${field}\` AS image_name FROM tbl_website_details WHERE id = ? LIMIT 1`,
      [1],
    );

    const filename = safeName(rows[0]?.image_name);
    if (!filename) return fail(res, 404, "Image not found.");

    const location = path.join(IMAGE_DIR, filename);
    const stat = await fs.promises.stat(location);

    if (!stat.isFile()) return fail(res, 404, "Image not found.");

    res.setHeader("Cache-Control", "no-store");
    res.type("webp");
    return res.sendFile(location, { cacheControl: false }, (err) => {
      if (!err) return;
      if (res.headersSent) return next(err);
      if (err.code === "ENOENT" || err.status === 404) {
        return fail(res, 404, "Image file not found.");
      }
      console.error("[Public Website Image]", err);
      return fail(res, 500, "Unable to load image.");
    });
  } catch (err) {
    if (res.headersSent) return next(err);
    if (err.code === "ENOENT" || err.code === "ENOTDIR") {
      return fail(res, 404, "Image file not found.");
    }
    console.error("[Public Website Image]", err);
    return fail(res, 500, "Unable to load image.");
  }
};
