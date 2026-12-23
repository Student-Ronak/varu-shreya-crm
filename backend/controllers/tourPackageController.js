"use strict";
const db = require("../config/db");
const path = require("path");
const fs = require("fs/promises");
const crypto = require("crypto");
const sharp = require("sharp");

const ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);
const DIR = path.join(ROOT, "tour-packages");
const MAX = 5;
const idOf = (v) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null;
const bad = (message, status = 400) =>
  Object.assign(new Error(message), { status });
const slugify = (v) =>
  String(v || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 220);
const jsonArray = (value, field) => {
  try {
    const arr = JSON.parse(value || "[]");
    if (!Array.isArray(arr)) throw new Error();
    return arr;
  } catch {
    throw bad(`Invalid ${field} JSON`);
  }
};
function parse(body) {
  const title = String(body.title || "").trim();
  const slug = slugify(body.slug || title);
  const package_code = String(body.package_code || "").trim() || null;
  const destination_id = body.destination_id ? idOf(body.destination_id) : null;
  const category_id = body.category_id ? idOf(body.category_id) : null;
  const state_id = body.state_id ? idOf(body.state_id) : null;
  const city_id = body.city_id ? idOf(body.city_id) : null;
  const duration_days = Number(body.duration_days);
  const duration_nights = Number(body.duration_nights);
  const regular_price = Number(body.regular_price);
  const offer_price =
    body.offer_price === "" || body.offer_price == null
      ? null
      : Number(body.offer_price);
  const status = String(body.status || "draft");
  const is_featured = Number(body.is_featured || 0);
  if (!title || title.length > 200)
    throw bad("Package title is required (max 200 chars)");
  if (!slug) throw bad("Provide an English slug");
  if (package_code && package_code.length > 30)
    throw bad("Package code must be up to 30 chars");
  if (
    (body.destination_id && !destination_id) ||
    (body.category_id && !category_id)
  )
    throw bad("Invalid category or destination");
  if ((body.state_id && !state_id) || (body.city_id && !city_id))
    throw bad("Invalid state or city");
  if (city_id && !state_id) throw bad("Choose a state before selecting a city");
  if (
    !Number.isSafeInteger(duration_days) ||
    duration_days < 1 ||
    duration_days > 365
  )
    throw bad("Days must be 1–365");
  if (
    !Number.isSafeInteger(duration_nights) ||
    duration_nights < 0 ||
    duration_nights > 364 ||
    duration_nights > duration_days
  )
    throw bad("Invalid nights");
  if (
    !Number.isFinite(regular_price) ||
    regular_price < 0 ||
    regular_price > 9999999999.99
  )
    throw bad("Invalid regular price");
  if (
    offer_price !== null &&
    (!Number.isFinite(offer_price) ||
      offer_price < 0 ||
      offer_price > regular_price)
  )
    throw bad("Offer price must be between 0 and regular price");
  if (!["draft", "published", "inactive"].includes(status))
    throw bad("Invalid status");
  if (![0, 1].includes(is_featured)) throw bad("Invalid featured flag");
  const itinerary = jsonArray(body.itinerary, "itinerary");
  if (itinerary.length > 365) throw bad("Too many itinerary days");
  const days = new Set();
  const cleanItinerary = itinerary
    .map((item, i) => {
      const day_number = Number(item.day_number);
      const title = String(item.title || "").trim();
      const description = String(item.description || "").trim() || null;
      if (
        !Number.isSafeInteger(day_number) ||
        day_number < 1 ||
        day_number > duration_days ||
        days.has(day_number) ||
        !title ||
        title.length > 200
      )
        throw bad(`Invalid itinerary day ${i + 1}`);
      days.add(day_number);
      return { day_number, title, description };
    })
    .sort((a, b) => a.day_number - b.day_number);
  return {
    package_code,
    category_id,
    destination_id,
    state_id,
    city_id,
    title,
    slug,
    short_description: String(body.short_description || "").trim() || null,
    description: String(body.description || "").trim() || null,
    duration_days,
    duration_nights,
    regular_price,
    offer_price,
    inclusions: String(body.inclusions || "").trim() || null,
    exclusions: String(body.exclusions || "").trim() || null,
    status,
    is_featured,
    itinerary: cleanItinerary,
  };
}
async function saveImage(file) {
  if (file.size > 5 * 1024 * 1024)
    throw bad("Each image must be 5 MB or smaller");
  const meta = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .metadata()
    .catch(() => null);
  if (!meta || !["jpeg", "png", "webp"].includes(meta.format))
    throw bad("Invalid image bytes; JPG/PNG/WEBP only");
  const buffer = await sharp(file.buffer, { limitInputPixels: 12000000 })
    .rotate()
    .resize({
      width: 1600,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
  await fs.mkdir(DIR, { recursive: true });
  const filename = `package-${crypto.randomUUID()}.webp`;
  await fs.writeFile(path.join(DIR, filename), buffer, { flag: "wx" });
  return filename;
}
// PDFs are private-ish source files: store with random names and do not trust client paths.
async function savePdf(file) {
  if (!file) return null;
  if (file.size > 10 * 1024 * 1024) throw bad("PDF must be 10 MB or smaller");
  const buffer = file.buffer;
  if (
    !buffer ||
    buffer.length < 8 ||
    buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
  ) {
    throw bad("Invalid PDF file content");
  }
  await fs.mkdir(DIR, { recursive: true });
  const filename = `itinerary-${crypto.randomUUID()}.pdf`;

  await fs.writeFile(path.join(DIR, filename), buffer, { flag: "wx" });

  return filename;
}
async function discardPdf(file) {
  const normalized = String(file || "").replace(/\\/g, "/");
  const filename = path.posix.basename(normalized);

  if (!/^itinerary-[a-f0-9-]+\.pdf$/i.test(filename)) return;

  await fs.unlink(path.join(DIR, filename)).catch((e) => {
    if (e.code !== "ENOENT") {
      console.error("PDF cleanup:", e);
    }
  });
}
async function discard(file) {
  if (!/^tour-packages\/package-[a-f0-9-]+\.webp$/.test(String(file || "")))
    return;
  await fs.unlink(path.join(ROOT, file)).catch((e) => {
    if (e.code !== "ENOENT") console.error("Package image cleanup:", e);
  });
}
const replyError = (res, e) => {
  if (e.code === "ER_DUP_ENTRY")
    return res
      .status(409)
      .json({ success: false, message: "Package slug or code already exists" });
  console.error("Tour Package:", e);
  return res.status(e.status || 500).json({
    success: false,
    message: e.status ? e.message : "Package operation failed",
  });
};
const packageFields = [
  "package_code",
  "category_id",
  "destination_id",
  "state_id",
  "city_id",
  "title",
  "slug",
  "short_description",
  "description",
  "duration_days",
  "duration_nights",
  "regular_price",
  "offer_price",
  "inclusions",
  "exclusions",
  "status",
  "is_featured",
];
async function validateReferences(conn, input) {
  if (input.category_id) {
    const [rows] = await conn.query(
      "SELECT id FROM tbl_tour_category WHERE id=? AND is_active=1",
      [input.category_id],
    );
    if (!rows.length) throw bad("Category does not exist or is inactive");
  }
  if (input.state_id) {
    const [rows] = await conn.query("SELECT id FROM tbl_state WHERE id=?", [
      input.state_id,
    ]);
    if (!rows.length) throw bad("State not found");
  }
  if (input.city_id) {
    const [rows] = await conn.query(
      "SELECT id FROM tbl_city WHERE id=? AND state_id=?",
      [input.city_id, input.state_id],
    );
    if (!rows.length) throw bad("City does not belong to selected state");
  }
  if (input.destination_id) {
    const [rows] = await conn.query(
      "SELECT id FROM tbl_destination WHERE id=?",
      [input.destination_id],
    );
    if (!rows.length) throw bad("Destination not found");
  }
}
async function writeItinerary(conn, id, rows) {
  for (const d of rows)
    await conn.query(
      "INSERT INTO tbl_package_itinerary (package_id,day_number,title,description) VALUES (?,?,?,?)",
      [id, d.day_number, d.title, d.description],
    );
}
async function getMedia(conn, id) {
  const [rows] = await conn.query(
    "SELECT id,package_id,file,is_cover,sort_order FROM tbl_package_media WHERE package_id=? AND media_type='image' ORDER BY sort_order,id",
    [id],
  );
  return rows;
}
async function readPackage(conn, id) {
  const [rows] = await conn.query(
    "SELECT * FROM tbl_tour_package WHERE id=? LIMIT 1",
    [id],
  );
  if (!rows.length) return null;
  const [itinerary] = await conn.query(
    "SELECT day_number,title,description FROM tbl_package_itinerary WHERE package_id=? ORDER BY day_number",
    [id],
  );
  return { ...rows[0], media: await getMedia(conn, id), itinerary };
}
async function destinationLabelColumn() {
  const [cols] = await db.query("SHOW COLUMNS FROM tbl_destination");
  const names = cols.map((c) => c.Field);
  return (
    ["destination_name", "name", "title", "city_name"].find((c) =>
      names.includes(c),
    ) || null
  );
}
exports.lookups = async (req, res) => {
  try {
    const [categories] = await db.query(
      "SELECT id,category_name FROM tbl_tour_category WHERE is_active=1 ORDER BY sort_order,id",
    );
    const column = await destinationLabelColumn();
    const [destinations] = await db.query(
      `SELECT id, ${column ? `\`${column}\`` : "CAST(id AS CHAR)"} AS name FROM tbl_destination ORDER BY name`,
    );
    const [states] = await db.query(
      "SELECT id,name FROM tbl_state ORDER BY name,id",
    );
    return res.json({ success: true, categories, destinations, states });
  } catch (e) {
    return replyError(res, e);
  }
};
exports.cities = async (req, res) => {
  try {
    const stateId = idOf(req.query.state_id);
    if (!stateId) throw bad("Valid state_id is required");
    const [cities] = await db.query(
      "SELECT id,name,state_id FROM tbl_city WHERE state_id=? ORDER BY name,id",
      [stateId],
    );
    return res.json({ success: true, cities });
  } catch (e) {
    return replyError(res, e);
  }
};
exports.list = async (req, res) => {
  try {
    const [packages] =
      await db.query(`SELECT p.id,p.package_code,p.category_id,p.destination_id,p.state_id,p.city_id,p.title,p.slug,p.duration_days,p.duration_nights,p.regular_price,p.offer_price,p.cover_image,p.status,p.is_featured,p.created_at,c.category_name,s.name AS state_name, ci.name AS city_name,
      (SELECT COUNT(*) FROM tbl_package_media pm WHERE pm.package_id=p.id AND pm.media_type='image') AS image_count
      FROM tbl_tour_package p LEFT JOIN tbl_tour_category c ON c.id=p.category_id LEFT JOIN tbl_state s ON s.id=p.state_id LEFT JOIN tbl_city ci ON ci.id=p.city_id ORDER BY p.id DESC`);
    return res.json({ success: true, packages });
  } catch (e) {
    return replyError(res, e);
  }
};
exports.getOne = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid package ID" });
  try {
    const pkg = await readPackage(db, id);
    return pkg
      ? res.json({ success: true, package: pkg })
      : res.status(404).json({ success: false, message: "Package not found" });
  } catch (e) {
    return replyError(res, e);
  }
};
exports.create = async (req, res) => {
  const files = req.files?.images || [];
  const pdfFile = req.files?.itinerary_pdf?.[0];
  const created = [];
  let createdPdf = null;
  let conn;
  try {
    const input = parse(req.body);
    if (files.length > MAX) throw bad("Maximum 5 images allowed");
    const requestedCoverIndex =
      req.body.cover_new_index === undefined || req.body.cover_new_index === ""
        ? 0
        : Number(req.body.cover_new_index);
    if (
      files.length &&
      (!Number.isInteger(requestedCoverIndex) ||
        requestedCoverIndex < 0 ||
        requestedCoverIndex >= files.length)
    )
      throw bad("Invalid cover image selection");
    conn = await db.getConnection();
    await conn.beginTransaction();
    await validateReferences(conn, input);
    for (const f of files) created.push(await saveImage(f));
    if (pdfFile) createdPdf = await savePdf(pdfFile);
    const fields = [...packageFields, "itinerary_pdf", "created_by"];
    const adminId = idOf(req.admin?.id || req.user?.id) || null;
    const values = [...packageFields.map((f) => input[f]), createdPdf, adminId];
    const [result] = await conn.query(
      `INSERT INTO tbl_tour_package (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
      values,
    );
    const id = result.insertId;
    for (let i = 0; i < created.length; i++)
      await conn.query(
        "INSERT INTO tbl_package_media (package_id,media_type,file,is_cover,sort_order) VALUES (?,'image',?,?,?)",
        [id, created[i], i === requestedCoverIndex ? 1 : 0, i],
      );
    await conn.query("UPDATE tbl_tour_package SET cover_image=? WHERE id=?", [
      created[requestedCoverIndex] || null,
      id,
    ]);
    await writeItinerary(conn, id, input.itinerary);
    await conn.commit();
    return res
      .status(201)
      .json({ success: true, message: "Package created", id });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    await Promise.all(created.map(discard));
    if (createdPdf) await discardPdf(createdPdf);
    return replyError(res, e);
  } finally {
    if (conn) conn.release();
  }
};
exports.update = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid package ID" });
  const files = req.files?.images || [];
  const pdfFile = req.files?.itinerary_pdf?.[0];
  const created = [];
  let createdPdf = null;
  let conn;
  let deleted = [];
  let deletedPdf = null;
  try {
    const input = parse(req.body);
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [locked] = await conn.query(
      "SELECT id,itinerary_pdf FROM tbl_tour_package WHERE id=? FOR UPDATE",
      [id],
    );
    if (!locked.length) throw bad("Package not found", 404);
    await validateReferences(conn, input);
    const before = await getMedia(conn, id);
    const removeIds = jsonArray(
      req.body.remove_media_ids,
      "remove_media_ids",
    ).map(idOf);
    if (
      removeIds.some((v) => !v) ||
      new Set(removeIds).size !== removeIds.length
    )
      throw bad("Invalid removed image IDs");
    if (removeIds.some((v) => !before.some((m) => Number(m.id) === v)))
      throw bad("Image does not belong to this package");
    const kept = before.filter((m) => !removeIds.includes(Number(m.id)));
    if (kept.length + files.length > MAX)
      throw bad("Maximum 5 images allowed including existing images");
    deleted = before
      .filter((m) => removeIds.includes(Number(m.id)))
      .map((m) => m.file);
    for (const f of files) created.push(await saveImage(f));
    if (pdfFile) createdPdf = await savePdf(pdfFile);
    const removePdf = String(req.body.remove_itinerary_pdf || "0") === "1";
    if (removePdf || pdfFile) deletedPdf = locked[0].itinerary_pdf;
    const finalPdf = createdPdf || (removePdf ? null : locked[0].itinerary_pdf);
    for (const removed of removeIds)
      await conn.query(
        "DELETE FROM tbl_package_media WHERE id=? AND package_id=?",
        [removed, id],
      );
    let highest = kept.reduce((a, m) => Math.max(a, Number(m.sort_order)), -1);
    const newIds = [];
    for (const file of created) {
      const [r] = await conn.query(
        "INSERT INTO tbl_package_media (package_id,media_type,file,is_cover,sort_order) VALUES (?,'image',?,0,?)",
        [id, file, ++highest],
      );
      newIds.push(r.insertId);
    }
    const currentMedia = await getMedia(conn, id);
    const requestedCover = req.body.cover_media_id
      ? idOf(req.body.cover_media_id)
      : null;
    const coverNew =
      req.body.cover_new_index !== undefined && req.body.cover_new_index !== ""
        ? Number(req.body.cover_new_index)
        : null;
    if (
      requestedCover &&
      !currentMedia.some((m) => Number(m.id) === requestedCover)
    )
      throw bad("Invalid cover image");
    if (
      coverNew !== null &&
      (!Number.isInteger(coverNew) || coverNew < 0 || coverNew >= newIds.length)
    )
      throw bad("Invalid new cover image index");
    const coverId =
      coverNew !== null
        ? newIds[coverNew]
        : requestedCover ||
          (currentMedia.find((m) => Number(m.is_cover) === 1)?.id ??
            currentMedia[0]?.id ??
            null);
    await conn.query(
      "UPDATE tbl_package_media SET is_cover=0 WHERE package_id=?",
      [id],
    );
    if (coverId)
      await conn.query(
        "UPDATE tbl_package_media SET is_cover=1 WHERE id=? AND package_id=?",
        [coverId, id],
      );
    const cover =
      currentMedia.find((m) => Number(m.id) === Number(coverId))?.file || null;
    await conn.query(
      `UPDATE tbl_tour_package SET ${packageFields.map((f) => `${f}=?`).join(",")},cover_image=?,itinerary_pdf=? WHERE id=?`,
      [...packageFields.map((f) => input[f]), cover, finalPdf, id],
    );
    await conn.query("DELETE FROM tbl_package_itinerary WHERE package_id=?", [
      id,
    ]);
    await writeItinerary(conn, id, input.itinerary);
    await conn.commit();
    await Promise.all(deleted.map(discard));
    if (deletedPdf) await discardPdf(deletedPdf);
    return res.json({ success: true, message: "Package updated", id });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    await Promise.all(created.map(discard));
    if (createdPdf) await discardPdf(createdPdf);
    return replyError(res, e);
  } finally {
    if (conn) conn.release();
  }
};
exports.remove = async (req, res) => {
  const id = idOf(req.params.id);
  if (!id)
    return res
      .status(400)
      .json({ success: false, message: "Invalid package ID" });
  let conn;
  try {
    conn = await db.getConnection();
    await conn.beginTransaction();
    const [rows] = await conn.query(
      "SELECT id,itinerary_pdf FROM tbl_tour_package WHERE id=? FOR UPDATE",
      [id],
    );
    if (!rows.length) throw bad("Package not found", 404);
    const [files] = await conn.query(
      "SELECT file FROM tbl_package_media WHERE package_id=?",
      [id],
    );
    await conn.query("DELETE FROM tbl_tour_package WHERE id=?", [id]);
    await conn.commit();
    await Promise.all(files.map((f) => discard(f.file)));
    if (rows[0].itinerary_pdf) await discardPdf(rows[0].itinerary_pdf);
    return res.json({ success: true, message: "Package deleted" });
  } catch (e) {
    if (conn) await conn.rollback().catch(() => {});
    return replyError(res, e);
  } finally {
    if (conn) conn.release();
  }
};
