const db = require("../config/db");
const { remove } = require("../middleware/bannerUpload");
const fs = require("fs/promises");
function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}
function id(req) {
  const n = Number(req.params.id);
  if (!Number.isSafeInteger(n) || n < 1) fail("Invalid ID");
  return n;
}
function report(res, e) {
  console.error(e);
  return res
    .status(e.status || 500)
    .json({
      success: false,
      message: e.status ? e.message : "Unable to process banner",
    });
}
async function get(n, conn = db, lock = false) {
  const [rows] = await conn.query(
    "SELECT * FROM tbl_banner WHERE id=?" + (lock ? " FOR UPDATE" : ""),
    [n],
  );
  if (!rows.length) fail("Banner not found", 404);
  return rows[0];
}
async function values(req, old) {
  const { content = "", banner_type, media_type } = req.body;
  const type = Number(banner_type);
  if (
    ![1, 2].includes(type) ||
    !["image", "video"].includes(media_type) ||
    typeof content !== "string"
  )
    fail("Invalid banner fields");
  if (Buffer.byteLength(content) > 65535) fail("Content too long");
  const file = req.file;
  if (file) {
    if (!file.mimetype.startsWith(media_type + "/"))
      fail("Media type mismatch");
    const handle = await fs.open(file.path, "r");
    let b = Buffer.alloc(16);
    try {
      await handle.read(b, 0, 16, 0);
    } finally {
      await handle.close();
    }
    const valid = {
      "image/jpeg": b[0] === 255 && b[1] === 216 && b[2] === 255,
      "image/png": b
        .subarray(0, 8)
        .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      "image/webp":
        b.toString("ascii", 0, 4) === "RIFF" &&
        b.toString("ascii", 8, 12) === "WEBP",
      "video/mp4": b.toString("ascii", 4, 8) === "ftyp",
      "video/webm": b.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])),
    };
    if (!valid[file.mimetype]) fail("Invalid media file");
  }
  const name =
    file?.filename || (old?.media_type === media_type ? old[media_type] : null);
  if (!name) fail("Upload a media file");
  return [
    content.trim() || null,
    type,
    media_type,
    media_type === "image" ? name : null,
    media_type === "video" ? name : null,
  ];
}
exports.list = async (req, res) => {
  try {
    const t = req.query.banner_type;
    if (t !== undefined && !["1", "2"].includes(t)) fail("Invalid banner type");
    const [banners] = await db.query(
      "SELECT * FROM tbl_banner" +
        (t ? " WHERE banner_type=?" : "") +
        " ORDER BY id DESC",
      t ? [Number(t)] : [],
    );
    res.json({ success: true, banners });
  } catch (e) {
    report(res, e);
  }
};
exports.one = async (req, res) => {
  try {
    res.json({ success: true, banner: await get(id(req)) });
  } catch (e) {
    report(res, e);
  }
};
exports.create = async (req, res) => {
  try {
    const v = await values(req);
    const [r] = await db.query(
      "INSERT INTO tbl_banner(content,banner_type,media_type,image,video) VALUES (?,?,?,?,?)",
      v,
    );
    res.status(201).json({ success: true, id: r.insertId });
  } catch (e) {
    remove(req.file?.filename);
    report(res, e);
  }
};
exports.update = async (req, res) => {
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const n = id(req),
      old = await get(n, conn, true),
      v = await values(req, old);
    await conn.query(
      "UPDATE tbl_banner SET content=?,banner_type=?,media_type=?,image=?,video=? WHERE id=?",
      [...v, n],
    );
    await conn.commit();
    res.json({ success: true });
  } catch (e) {
    if (conn) await conn.rollback().catch(console.error);
    remove(req.file?.filename);
    report(res, e);
  } finally {
    conn?.release();
  }
};
exports.remove = async (req, res) => {
  try {
    const [r] = await db.query("DELETE FROM tbl_banner WHERE id=?", [id(req)]);
    if (!r.affectedRows) fail("Banner not found", 404);
    res.json({ success: true });
  } catch (e) {
    report(res, e);
  }
};
