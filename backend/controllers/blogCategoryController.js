"use strict";

const db = require("../config/db");

const invalid = (message, status = 400) => Object.assign(new Error(message), { status });
const parseId = (value) => {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);

function parseInput(body = {}) {
  const name = String(body.name || "").trim();
  const slug = slugify(body.slug || name);
  if (!name || name.length > 150) throw invalid("Category name is required (max 150 characters)");
  if (!slug || slug.length > 180) throw invalid("Enter a valid English URL slug");
  return { name, slug };
}
function handleError(res, err) {
  if (err.code === "ER_DUP_ENTRY") return res.status(409).json({ success: false, message: "Category slug already exists" });
  if (err.code === "ER_ROW_IS_REFERENCED_2") return res.status(409).json({ success: false, message: "Cannot delete category because it is used by blogs" });
  console.error("Blog Category:", err);
  return res.status(err.status || 500).json({ success: false, message: err.status ? err.message : "Blog category operation failed" });
}

exports.list = async (_req, res) => {
  try {
    const [categories] = await db.query(`SELECT c.id,c.name,c.slug,
      (SELECT COUNT(*) FROM tbl_blog b WHERE b.category_id=c.id) AS blog_count
      FROM tbl_blog_category c ORDER BY c.id DESC`);
    return res.json({ success: true, categories });
  } catch (err) { return handleError(res, err); }
};
exports.getOne = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid category ID" });
  try {
    const [rows] = await db.query("SELECT id,name,slug FROM tbl_blog_category WHERE id=? LIMIT 1", [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Category not found" });
    return res.json({ success: true, category: rows[0] });
  } catch (err) { return handleError(res, err); }
};
exports.create = async (req, res) => {
  try {
    const data = parseInput(req.body);
    const [result] = await db.query("INSERT INTO tbl_blog_category (name,slug) VALUES (?,?)", [data.name, data.slug]);
    return res.status(201).json({ success: true, message: "Blog category created", category: { id: result.insertId, ...data } });
  } catch (err) { return handleError(res, err); }
};
exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid category ID" });
  try {
    const data = parseInput(req.body);
    const [result] = await db.query("UPDATE tbl_blog_category SET name=?,slug=? WHERE id=?", [data.name, data.slug, id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "Category not found" });
    return res.json({ success: true, message: "Blog category updated", category: { id, ...data } });
  } catch (err) { return handleError(res, err); }
};
exports.remove = async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid category ID" });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [rows] = await conn.query("SELECT id FROM tbl_blog_category WHERE id=? FOR UPDATE", [id]);
    if (!rows.length) throw invalid("Category not found", 404);
    const [counts] = await conn.query("SELECT COUNT(*) AS total FROM tbl_blog WHERE category_id=?", [id]);
    if (Number(counts[0].total) > 0) throw invalid("Cannot delete category: it is assigned to one or more blogs", 409);
    await conn.query("DELETE FROM tbl_blog_category WHERE id=?", [id]);
    await conn.commit();
    return res.json({ success: true, message: "Blog category deleted" });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    return handleError(res, err);
  } finally { if (conn) conn.release(); }
};
