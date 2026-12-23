"use strict";
const db = require("../config/db");

const getId = (v) => {
  const n = Number(v);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
};
const invalid = (message) => Object.assign(new Error(message), { status: 400 });
function clean(body) {
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  if (!question || question.length > 2000) throw invalid("Question is required (maximum 2000 characters).");
  if (!answer) throw invalid("Answer is required.");
  return { question, answer };
}
function fail(res, err) {
  console.error("FAQ controller:", err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Unable to process FAQ",
  });
}

exports.list = async (_req, res) => {
  try {
    const [faqs] = await db.query("SELECT id, question, answer FROM tbl_faq ORDER BY id DESC");
    return res.json({ success: true, faqs });
  } catch (err) { return fail(res, err); }
};
exports.getOne = async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid FAQ ID" });
  try {
    const [rows] = await db.query("SELECT id, question, answer FROM tbl_faq WHERE id=? LIMIT 1", [id]);
    if (!rows.length) return res.status(404).json({ success: false, message: "FAQ not found" });
    return res.json({ success: true, faq: rows[0] });
  } catch (err) { return fail(res, err); }
};
exports.create = async (req, res) => {
  try {
    const { question, answer } = clean(req.body);
    const [result] = await db.query("INSERT INTO tbl_faq (question, answer) VALUES (?, ?)", [question, answer]);
    return res.status(201).json({ success: true, message: "FAQ created", id: result.insertId });
  } catch (err) { return fail(res, err); }
};
exports.update = async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid FAQ ID" });
  try {
    const { question, answer } = clean(req.body);
    const [result] = await db.query("UPDATE tbl_faq SET question=?, answer=? WHERE id=?", [question, answer, id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "FAQ not found" });
    return res.json({ success: true, message: "FAQ updated" });
  } catch (err) { return fail(res, err); }
};
exports.remove = async (req, res) => {
  const id = getId(req.params.id);
  if (!id) return res.status(400).json({ success: false, message: "Invalid FAQ ID" });
  try {
    const [result] = await db.query("DELETE FROM tbl_faq WHERE id=?", [id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: "FAQ not found" });
    return res.json({ success: true, message: "FAQ deleted" });
  } catch (err) { return fail(res, err); }
};
