"use strict";
const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");
const sharp = require("sharp");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const IMAGE_DIR = path.join(UPLOAD_ROOT, "blogs");
const FIELDS =
  "id,category_id,heading,url,short_des,meta_title,meta_keywords,meta_description,description,image,created_at";
const FIELDS_INPUT = [
  "category_id",
  "heading",
  "url",
  "short_des",
  "meta_title",
  "meta_keywords",
  "meta_description",
  "description",
];

const failWith = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const idOf = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : null;
const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 300);
const textOrNull = (value, max, key) => {
  const s = String(value == null ? "" : value).trim();
  if (max && s.length > max)
    throw failWith(`${key} must be ${max} characters or less`);
  return s || null;
};
function parse(body) {
  const category_id = idOf(body.category_id);
  const heading = String(body.heading || "").trim();
  const url = slugify(body.url || heading);
  if (!category_id) throw failWith("Select a blog category");
  if (!heading || heading.length > 255)
    throw failWith("Blog heading is required (max 255 characters)");
  if (!url || url.length > 300)
    throw failWith("Enter a valid English URL slug");
  return {
    category_id,
    heading,
    url,
    short_des: textOrNull(body.short_des, 500, "Short description"),
    meta_title: textOrNull(body.meta_title, 255, "Meta title"),
    meta_keywords: textOrNull(body.meta_keywords, null, "Meta keywords"),
    meta_description: textOrNull(
      body.meta_description,
      500,
      "Meta description",
    ),
    description: textOrNull(body.description, null, "Description"),
  };
}
async function validateCategory(connection, id) {
  const [rows] = await connection.query(
    "SELECT id FROM tbl_blog_category WHERE id=? LIMIT 1",
    [id],
  );
  if (!rows.length) throw failWith("Selected blog category does not exist");
}
async function saveImage(file) {
  if (!file) return null;
  if (file.size > 5 * 1024 * 1024)
    throw failWith("Image must be 5 MB or smaller");
  const meta = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .metadata()
    .catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format))
    throw failWith("Invalid image content (JPG, PNG or WEBP only)");
  const bytes = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .rotate()
    .resize({
      width: 1600,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
  await fs.mkdir(IMAGE_DIR, { recursive: true });
  const fileName = `blog-${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(IMAGE_DIR, fileName), bytes, { flag: "wx" });
  return fileName; // ONLY filename in tbl_blog.image, never blogs/<filename>.
}
async function removeImage(storedValue) {
  if (!storedValue) return;
  const normalized = String(storedValue).replace(/\\/g, "/");
  const fileName = path.posix.basename(normalized);
  if (!/^blog-[a-f0-9-]+\.webp$/i.test(fileName)) return;
  // Safe path: always delete from the fixed application upload directory.
  await fs.unlink(path.join(IMAGE_DIR, fileName)).catch((e) => {
    if (e.code !== "ENOENT") console.error("Blog image cleanup:", e);
  });
}
function errorResponse(res, error) {
  if (error.code === "ER_DUP_ENTRY")
    return res
      .status(409)
      .json({ success: false, message: "This blog URL slug already exists" });
  if (error.code === "ER_ROW_IS_REFERENCED_2")
    return res.status(409).json({
      success: false,
      message: "This blog is referenced by another record",
    });
  console.error("Blog Master:", error);
  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : "Unable to process blog",
  });
}
exports.categories = async (_req, res) => {
  try {
    const [categories] = await db.query(
      "SELECT id,name,slug FROM tbl_blog_category ORDER BY name ASC,id ASC",
    );
    return res.json({ success: true, categories });
  } catch (e) {
    return errorResponse(res, e);
  }
};
exports.list = async (_req, res) => {
  try {
    const [blogs] = await db.query(
      `SELECT b.${FIELDS.split(",").join(",b.")},c.name AS category_name FROM tbl_blog b LEFT JOIN tbl_blog_category c ON c.id=b.category_id ORDER BY b.id DESC`,
    );
    return res.json({ success: true, blogs });
  } catch (e) {
    return errorResponse(res, e);
  }
};
exports.getOne = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res.status(400).json({ success: false, message: "Invalid blog ID" });
  try {
    const [rows] = await db.query(
      `SELECT ${FIELDS} FROM tbl_blog WHERE id=? LIMIT 1`,
      [id],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Blog not found" });
    return res.json({ success: true, blog: rows[0] });
  } catch (e) {
    return errorResponse(res, e);
  }
};
exports.create = async (req, res) => {
  let newImage = null;
  let conn;
  try {
    const input = parse(req.body);
    conn = await db.getConnection();
    await conn.beginTransaction();
    await validateCategory(conn, input.category_id);
    const [matches] = await conn.query(
      "SELECT id FROM tbl_blog WHERE url=? LIMIT 1",
      [input.url],
    );
    if (matches.length)
      throw failWith("This blog URL slug already exists", 409);
    newImage = await saveImage(req.file);
    const fields = [...FIELDS_INPUT, "image"];
    const [result] = await conn.query(
      `INSERT INTO tbl_blog (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      [...FIELDS_INPUT.map((key) => input[key]), newImage],
    );
    await conn.commit();
    return res
      .status(201)
      .json({ success: true, message: "Blog created", id: result.insertId });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    if (newImage) await removeImage(newImage);
    return errorResponse(res, e);
  } finally {
    if (conn) conn.release();
  }
};
exports.update = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res.status(400).json({ success: false, message: "Invalid blog ID" });
  let newImage = null;
  let previousImage = null;
  let shouldRemoveOld = false;
  let conn;
  try {
    const input = parse(req.body);
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [existing] = await conn.query(
      "SELECT image FROM tbl_blog WHERE id=? FOR UPDATE",
      [id],
    );
    if (!existing.length) throw failWith("Blog not found", 404);
    previousImage = existing[0].image;
    await validateCategory(conn, input.category_id);
    const [matches] = await conn.query(
      "SELECT id FROM tbl_blog WHERE url=? AND id<>? LIMIT 1",
      [input.url, id],
    );
    if (matches.length)
      throw failWith("This blog URL slug already exists", 409);
    newImage = await saveImage(req.file);
    const removeRequested = String(req.body.remove_image || "0") === "1";
    const finalImage = newImage || (removeRequested ? null : previousImage);
    await conn.query(
      `UPDATE tbl_blog SET ${FIELDS_INPUT.map((key) => `${key}=?`).join(",")},image=? WHERE id=?`,
      [...FIELDS_INPUT.map((key) => input[key]), finalImage, id],
    );
    await conn.commit();
    shouldRemoveOld = Boolean(previousImage && (newImage || removeRequested));
    if (shouldRemoveOld) await removeImage(previousImage);
    return res.json({ success: true, message: "Blog updated", id });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    if (newImage && !shouldRemoveOld) await removeImage(newImage);
    return errorResponse(res, e);
  } finally {
    if (conn) conn.release();
  }
};
exports.remove = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res.status(400).json({ success: false, message: "Invalid blog ID" });
  let oldImage = null;
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [existing] = await conn.query(
      "SELECT image FROM tbl_blog WHERE id=? FOR UPDATE",
      [id],
    );
    if (!existing.length) throw failWith("Blog not found", 404);
    oldImage = existing[0].image;
    await conn.query("DELETE FROM tbl_blog WHERE id=?", [id]);
    await conn.commit();
    if (oldImage) await removeImage(oldImage);
    return res.json({ success: true, message: "Blog deleted" });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    return errorResponse(res, e);
  } finally {
    if (conn) conn.release();
  }
};
