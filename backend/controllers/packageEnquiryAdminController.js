const db = require("../config/db");

// Admin-only read endpoints. The public submitEnquiry controller is unchanged.
const TYPES = new Set(["package_enquiry", "itinerary_download"]);
const escLike = (value) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

exports.listPackageEnquiries = async (req, res) => {
  try {
    const page = Math.max(1, Math.min(1000000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(100, Number.parseInt(req.query.limit, 10) || 10));
    const offset = (page - 1) * limit;
    const search = String(req.query.search || "").trim().slice(0, 120);
    const type = String(req.query.enquiry_type || "").trim();
    const dateFrom = String(req.query.date_from || "").trim();
    const dateTo = String(req.query.date_to || "").trim();

    if (type && !TYPES.has(type)) {
      return res.status(400).json({ success: false, message: "Invalid enquiry type." });
    }
    if ([dateFrom, dateTo].some((d) => d && !/^\d{4}-\d{2}-\d{2}$/.test(d))) {
      return res.status(400).json({ success: false, message: "Invalid date filter." });
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      return res.status(400).json({ success: false, message: "From date must be before To date." });
    }

    const where = [];
    const params = [];
    if (search) {
      const term = `%${escLike(search)}%`;
      where.push("(e.name LIKE ? OR e.phone LIKE ? OR e.email LIKE ? OR e.package_name LIKE ? OR e.departure_city LIKE ?)");
      params.push(term, term, term, term, term);
    }
    if (type) { where.push("e.enquiry_type = ?"); params.push(type); }
    if (dateFrom) { where.push("e.created_at >= ?"); params.push(`${dateFrom} 00:00:00`); }
    if (dateTo) { where.push("e.created_at < DATE_ADD(?, INTERVAL 1 DAY)"); params.push(dateTo); }
    const whereSQL = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [[countRow]] = await db.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(e.enquiry_type = 'package_enquiry'), 0) AS package_enquiries,
              COALESCE(SUM(e.enquiry_type = 'itinerary_download'), 0) AS itinerary_downloads
       FROM tbl_package_enquiry e ${whereSQL}`, params
    );
    const [rows] = await db.query(
      `SELECT e.id, e.package_id, e.package_name, e.name, e.phone, e.email,
              e.departure_city, e.travel_date, e.travellers, e.enquiry_type,
              e.message, e.created_at
       FROM tbl_package_enquiry e ${whereSQL}
       ORDER BY e.created_at DESC, e.id DESC
       LIMIT ? OFFSET ?`, [...params, limit, offset]
    );

    return res.json({
      success: true,
      enquiries: rows,
      pagination: { page, limit, total: Number(countRow.total), total_pages: Math.ceil(Number(countRow.total) / limit) },
      stats: { total: Number(countRow.total), package_enquiries: Number(countRow.package_enquiries), itinerary_downloads: Number(countRow.itinerary_downloads) },
    });
  } catch (error) {
    console.error("List package enquiries error:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch package enquiries." });
  }
};

exports.getPackageEnquiry = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "Invalid enquiry ID." });
    }
    const [rows] = await db.query(
      `SELECT id, package_id, package_name, name, phone, email, departure_city,
              travel_date, travellers, enquiry_type, message, created_at
       FROM tbl_package_enquiry WHERE id = ? LIMIT 1`, [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: "Enquiry not found." });
    return res.json({ success: true, enquiry: rows[0] });
  } catch (error) {
    console.error("Get package enquiry error:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch enquiry." });
  }
};
