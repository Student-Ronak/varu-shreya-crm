const db = require("../config/db");
const { remove } = require("../middleware/testimonialUpload");
const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    remove(req.file?.filename);
    console.error(e);
    res
      .status(e.status || 500)
      .json({
        success: false,
        message: e.status ? e.message : "Unable to process testimonial",
      });
  }
};
function data(req) {
  const b = req.body || {},
    name = String(b.name || "").trim(),
    description = String(b.description || "").trim(),
    rating = Number(b.rating ?? 5),
    type = Number(b.testimonial_type ?? 1),
    active = Number(b.is_active ?? 1),
    link = String(b.video_link || "").trim();
  if (!name || name.length > 150)
    throw fail("Name is required (max 150 characters)");
  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    ![1, 2].includes(type) ||
    ![0, 1].includes(active)
  )
    throw fail("Invalid rating, type or status");
  if (type === 2) {
    let u;
    try {
      u = new URL(link);
    } catch {
      throw fail("Valid video link required");
    }
    if (!["https:", "http:"].includes(u.protocol) || link.length > 500)
      throw fail("Invalid video link");
  }
  return [
    name,
    description || null,
    rating,
    type,
    type === 2 ? link : null,
    active,
  ];
}
async function find(id) {
  if (!/^\d+$/.test(String(id))) throw fail("Invalid ID");
  const [rows] = await db.query("SELECT * FROM tbl_testimonial WHERE id=?", [
    id,
  ]);
  if (!rows.length) throw fail("Testimonial not found", 404);
  return rows[0];
}
exports.list = wrap(async (req, res) => {
  const [testimonials] = await db.query(
    "SELECT * FROM tbl_testimonial ORDER BY id DESC",
  );
  res.json({ success: true, testimonials });
});
exports.one = wrap(async (req, res) =>
  res.json({ success: true, testimonial: await find(req.params.id) }),
);
exports.create = wrap(async (req, res) => {
  const d = data(req);
  const [r] = await db.query(
    "INSERT INTO tbl_testimonial (name,description,rating,testimonial_type,video_link,is_active,image) VALUES (?,?,?,?,?,?,?)",
    [...d, req.file?.filename || null],
  );
  res.status(201).json({ success: true, id: r.insertId });
});
exports.update = wrap(async (req, res) => {
  const old = await find(req.params.id),
    d = data(req);
  await db.query(
    "UPDATE tbl_testimonial SET name=?,description=?,rating=?,testimonial_type=?,video_link=?,is_active=?,image=? WHERE id=?",
    [...d, req.file?.filename || old.image, old.id],
  );
  res.json({ success: true });
});
exports.remove = wrap(async (req, res) => {
  const old = await find(req.params.id);
  await db.query("DELETE FROM tbl_testimonial WHERE id=?", [old.id]);
  res.json({ success: true });
});
