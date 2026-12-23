"use strict";
const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");
const sharp = require("sharp");

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const IMAGE_DIR = path.join(UPLOAD_ROOT, "tour-categories");
const FIELDS =
  "id, category_name, slug, image, sort_order, is_active, created_at, updated_at";

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 170);
}
function parseInput(body) {
  const category_name = String(body.category_name || "").trim();
  const slug = slugify(body.slug || category_name);
  const orderRaw =
    body.sort_order === undefined || body.sort_order === ""
      ? 0
      : Number(body.sort_order);
  const rawActive = body.is_active === undefined ? 1 : body.is_active;
  if (!category_name || category_name.length > 150)
    throw Object.assign(
      new Error("Category name is required (max 150 characters)"),
      { status: 400 },
    );
  if (!slug || slug.length > 170)
    throw Object.assign(
      new Error("Enter a category name that produces a valid English URL slug"),
      { status: 400 },
    );
  if (!Number.isSafeInteger(orderRaw) || orderRaw < 0 || orderRaw > 1000000)
    throw Object.assign(
      new Error("Sort order must be an integer between 0 and 1000000"),
      { status: 400 },
    );
  if (![0, 1, "0", "1"].includes(rawActive))
    throw Object.assign(new Error("Invalid active status"), { status: 400 });
  return {
    category_name,
    slug,
    sort_order: orderRaw,
    is_active: Number(rawActive),
  };
}
async function saveImage(file) {
  if (!file) return null;
  const meta = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .metadata()
    .catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format)) {
    throw Object.assign(
      new Error("Only valid JPG, PNG or WEBP images are allowed"),
      { status: 400 },
    );
  }
  const bytes = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .rotate()
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
  await fs.mkdir(IMAGE_DIR, { recursive: true });
  const fileName = `category-${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(IMAGE_DIR, fileName), bytes, { flag: "wx" });
  return fileName;
}
async function removeImage(filePath) {
  const normalized = String(filePath || "").replace(/\\/g, "/");
  const fileName = path.posix.basename(normalized);
  if (!/^category-[a-f0-9-]+\.webp$/i.test(fileName)) {
    return;
  }
  await fs.unlink(path.join(IMAGE_DIR, fileName)).catch((err) => {
    if (err.code !== "ENOENT") {
      console.error("Category image cleanup:", err);
    }
  });
}
function fail(res, err) {
  if (err.code === "ER_DUP_ENTRY")
    return res.status(409).json({
      success: false,
      message:
        "This category slug already exists. Please use a different slug.",
    });
  console.error("Tour Category:", err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Unable to process tour category",
  });
}

// GET /api/tour-categories?active_only=1
exports.list = async (req, res) => {
  try {
    const onlyActive = req.query.active_only === "1";
    const [categories] = await db.query(
      `SELECT ${FIELDS} FROM tbl_tour_category ${onlyActive ? "WHERE is_active=1" : ""} ORDER BY sort_order ASC, id DESC`,
    );
    return res.json({ success: true, categories });
  } catch (err) {
    return fail(res, err);
  }
};
exports.getOne = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID" });
  try {
    const [rows] = await db.query(
      `SELECT ${FIELDS} FROM tbl_tour_category WHERE id=? LIMIT 1`,
      [id],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    return res.json({ success: true, category: rows[0] });
  } catch (err) {
    return fail(res, err);
  }
};
exports.create = async (req, res) => {
  let image = null;
  try {
    const input = parseInput(req.body);
    const [duplicates] = await db.query(
      "SELECT id FROM tbl_tour_category WHERE slug=? LIMIT 1",
      [input.slug],
    );
    if (duplicates.length)
      throw Object.assign(new Error("This category slug already exists"), {
        status: 409,
      });
    image = await saveImage(req.file);
    const [result] = await db.query(
      "INSERT INTO tbl_tour_category (category_name,slug,image,sort_order,is_active) VALUES (?,?,?,?,?)",
      [
        input.category_name,
        input.slug,
        image,
        input.sort_order,
        input.is_active,
      ],
    );
    return res.status(201).json({
      success: true,
      message: "Category created",
      category: { id: result.insertId, ...input, image },
    });
  } catch (err) {
    if (image) await removeImage(image);
    return fail(res, err);
  }
};
exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID" });
  let image = null;
  try {
    const input = parseInput(req.body);
    const [duplicates] = await db.query(
      "SELECT id FROM tbl_tour_category WHERE slug=? AND id<>? LIMIT 1",
      [input.slug, id],
    );
    if (duplicates.length)
      throw Object.assign(new Error("This category slug already exists"), {
        status: 409,
      });
    const [rows] = await db.query(
      "SELECT image FROM tbl_tour_category WHERE id=? LIMIT 1",
      [id],
    );
    if (!rows.length)
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    const oldImage = rows[0].image;
    image = await saveImage(req.file);
    const removeRequested = String(req.body.remove_image || "0") === "1";
    const finalImage = image || (removeRequested ? null : oldImage);
    await db.query(
      "UPDATE tbl_tour_category SET category_name=?,slug=?,image=?,sort_order=?,is_active=? WHERE id=?",
      [
        input.category_name,
        input.slug,
        finalImage,
        input.sort_order,
        input.is_active,
        id,
      ],
    );
    if ((image || removeRequested) && oldImage) await removeImage(oldImage);
    return res.json({
      success: true,
      message: "Category updated",
      category: { id, ...input, image: finalImage },
    });
  } catch (err) {
    if (image) await removeImage(image);
    return fail(res, err);
  }
};
exports.changeStatus = async (req, res) => {
  const id = parseId(req.params.id);
  const value = req.body?.is_active;
  if (!id || ![0, 1, "0", "1"].includes(value))
    return res
      .status(400)
      .json({ success: false, message: "Invalid category ID or status" });
  try {
    const [result] = await db.query(
      "UPDATE tbl_tour_category SET is_active=? WHERE id=?",
      [Number(value), id],
    );
    if (!result.affectedRows)
      return res
        .status(404)
        .json({ success: false, message: "Category not found" });
    return res.json({
      success: true,
      message: Number(value) ? "Category activated" : "Category deactivated",
    });
  } catch (err) {
    return fail(res, err);
  }
};
