"use strict";

const db = require("../config/db");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");
const sanitizeHtml = require("sanitize-html");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const IMAGE_DIR = path.join(UPLOAD_ROOT, "website");

const TEXT_FIELDS = [
  "site_name",
  "tagline",
  "email",
  "phone1",
  "phone2",
  "phone3",
  "phone4",
  "address",
  "address1",
  "address2",
  "map",
  "facebook_url",
  "instagram_url",
  "linkedin_url",
  "twitter_url",
  "youtube_url",
  "whatsapp_url",
  "description",
  "about_since",
  "about_us_heading",
  "about_us_sub_heading",
  "about_short",
  "video_link",
  "mission_heading",
  "mission_description",
  "vision_heading",
  "vision_description",
  "value_heading",
  "value_description",
  "meta_title",
  "meta_keywords",
  "meta_description",
  "about_meta_title",
  "about_meta_keywords",
  "about_meta_description",
  "blog_meta_title",
  "blog_meta_keywords",
  "blog_meta_description",
  "contact_meta_title",
  "contact_meta_keywords",
  "contact_meta_description",
  "copyright_text",
  "point1",
  "value1",
  "point2",
  "value2",
  "point3",
  "value3",
  "point4",
  "value4",
  "terms",
  "privacy",
  "cancellation_refund_policy",
];
const IMAGE_FIELDS = [
  "logo",
  "footer_logo",
  "favicon",
  "about_image",
  "mission_image",
  "vision_image",
];
const fieldSet = new Set(TEXT_FIELDS);
const LEGAL_FIELDS = new Set([
  "terms",
  "privacy",
  "cancellation_refund_policy",
]);
function cleanPolicyHtml(html) {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "h2",
      "h3",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
      "br",
      "hr",
    ],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["https", "mailto", "tel"],
    disallowedTagsMode: "discard",
  });
}

async function ensureRow(conn) {
  await conn.query("INSERT IGNORE INTO tbl_website_details (id) VALUES (1)");
}
function safeName(name) {
  if (typeof name !== "string" || !/^[0-9a-f-]{36}\.webp$/i.test(name))
    return null;
  return name;
}
function publicDetails(row) {
  const result = { ...row };
  for (const field of IMAGE_FIELDS) {
    result[`${field}_url`] = row[field]
      ? `/api/website-details/images/${field}`
      : null;
  }
  return result;
}
function replyError(res, err, message) {
  console.error(`[Website Details] ${message}`, err);
  return res
    .status(err.status || 500)
    .json({ success: false, message: err.status ? err.message : message });
}

exports.getWebsiteDetails = async (_req, res) => {
  try {
    await ensureRow(db);
    const [rows] = await db.query(
      "SELECT * FROM tbl_website_details WHERE id = 1 LIMIT 1",
    );
    return res.json({ success: true, details: publicDetails(rows[0]) });
  } catch (err) {
    return replyError(res, err, "Unable to fetch website details.");
  }
};

exports.updateWebsiteDetails = async (req, res) => {
  let conn;
  const written = [];
  const oldNames = [];
  let committed = false;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    await ensureRow(conn);
    const [rows] = await conn.query(
      "SELECT * FROM tbl_website_details WHERE id = 1 FOR UPDATE",
    );
    const previous = rows[0];
    const changes = {};

    for (const [key, value] of Object.entries(req.body || {})) {
      if (!fieldSet.has(key)) continue;
      if (typeof value !== "string" || value.length > 250000) {
        const err = new Error(`Invalid value for ${key}`);
        err.status = 400;
        throw err;
      }
      changes[key] =
        value.trim() === ""
          ? null
          : LEGAL_FIELDS.has(key)
            ? cleanPolicyHtml(value)
            : value.trim();
    }
    await fs.promises.mkdir(IMAGE_DIR, { recursive: true });
    for (const field of IMAGE_FIELDS) {
      const file = req.files?.[field]?.[0];
      if (!file) continue;
      let bytes;
      try {
        bytes = await sharp(file.buffer, { limitInputPixels: 40000000 })
          .rotate()
          .resize({
            width: 1800,
            height: 1800,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer();
      } catch {
        const err = new Error(`Invalid image for ${field}`);
        err.status = 400;
        throw err;
      }
      const filename = `${crypto.randomUUID()}.webp`;
      await fs.promises.writeFile(path.join(IMAGE_DIR, filename), bytes, {
        flag: "wx",
      });
      written.push(filename);
      changes[field] = filename;
      if (safeName(previous[field])) oldNames.push(previous[field]);
    }
    if (Object.keys(changes).length === 0) {
      const err = new Error("No changes provided.");
      err.status = 400;
      throw err;
    }
    const fields = Object.keys(changes);
    await conn.query(
      `UPDATE tbl_website_details SET ${fields.map((f) => `\`${f}\` = ?`).join(", ")} WHERE id = 1`,
      fields.map((f) => changes[f]),
    );
    await conn.commit();
    committed = true;
    const [updated] = await db.query(
      "SELECT * FROM tbl_website_details WHERE id = 1 LIMIT 1",
    );
    // Remove previous files only once the database transaction has succeeded.
    await Promise.all(
      oldNames.map((name) =>
        fs.promises.unlink(path.join(IMAGE_DIR, name)).catch(() => {}),
      ),
    );
    return res.json({
      success: true,
      message: "Website details updated successfully.",
      details: publicDetails(updated[0]),
    });
  } catch (err) {
    if (conn && !committed) await conn.rollback().catch(() => {});
    if (!committed)
      await Promise.all(
        written.map((name) =>
          fs.promises.unlink(path.join(IMAGE_DIR, name)).catch(() => {}),
        ),
      );
    return replyError(res, err, "Unable to update website details.");
  } finally {
    if (conn) conn.release();
  }
};

exports.getWebsiteImage = async (req, res) => {
  try {
    const field = req.params.field;
    if (!IMAGE_FIELDS.includes(field)) return res.status(404).end();
    const [rows] = await db.query(
      `SELECT \`${field}\` AS image_name FROM tbl_website_details WHERE id = 1 LIMIT 1`,
    );
    const filename = safeName(rows[0]?.image_name);
    if (!filename)
      return res
        .status(404)
        .json({ success: false, message: "Image not found." });
    const location = path.join(IMAGE_DIR, filename);
    await fs.promises.access(location, fs.constants.R_OK);
    res.setHeader("Cache-Control", "private, no-store");
    res.type("webp");
    return res.sendFile(location);
  } catch (err) {
    if (err.code === "ENOENT")
      return res
        .status(404)
        .json({ success: false, message: "Image file not found." });
    return replyError(res, err, "Unable to load image.");
  }
};
