"use strict";
const db = require("../../config/db");

// Read-only public DTO. Never select supplier contact, commission, remarks or payment terms.
exports.list = async (req, res) => {
  try {
    const featured = req.query.featured === "1";
    const condition =
      "h.is_active = 1" + (featured ? " AND h.is_featured = 1" : "");
    const [hotels] = await db.query(`
      SELECT h.id, h.hotel_name, h.slug, h.hotel_category, h.star_rating,
        h.short_description, h.state_id, h.city_id, h.locality,
        s.name AS state_name, c.name AS city_name,
        COALESCE(NULLIF(h.cover_image, ''), (
          SELECT i.file FROM tbl_hotel_images i
          WHERE i.hotel_id = h.id ORDER BY i.is_cover DESC, i.sort_order, i.id LIMIT 1
        )) AS cover_image,
        h.check_in_time, h.check_out_time, h.is_featured
      FROM tbl_hotels h
      LEFT JOIN tbl_state s ON s.id = h.state_id
      LEFT JOIN tbl_city c ON c.id = h.city_id
      WHERE ${condition}
      ORDER BY h.is_featured DESC, h.id DESC
    `);
    if (!hotels.length) return res.json({ success: true, hotels: [] });

    // Restrict child rows to hotels included in the first query.
    const ids = hotels.map((h) => h.id);
    const [[rooms], [amenities]] = await Promise.all([
      db.query(
        `
        SELECT r.id, r.hotel_id, r.room_name, r.room_type, r.max_adults,
          r.max_children, r.bed_type, r.base_price, r.offer_price, r.meal_plan
        FROM tbl_hotel_rooms r
        INNER JOIN tbl_hotels h ON h.id = r.hotel_id
        WHERE r.hotel_id IN (?) AND r.is_active = 1 AND ${condition}
        ORDER BY r.sort_order, r.id
      `,
        [ids],
      ),
      db.query(
        `
        SELECT m.hotel_id, a.id, a.amenity_name
        FROM tbl_hotel_amenity_map m
        INNER JOIN tbl_hotel_amenities a ON a.id = m.amenity_id AND a.is_active = 1
        INNER JOIN tbl_hotels h ON h.id = m.hotel_id
        WHERE m.hotel_id IN (?) AND ${condition}
        ORDER BY a.sort_order, a.id
      `,
        [ids],
      ),
    ]);

    const byHotel = new Map(
      hotels.map((h) => [
        String(h.id),
        { ...h, rooms: [], amenities: [], starting_price: null },
      ]),
    );
    for (const row of rooms) {
      const hotel = byHotel.get(String(row.hotel_id));
      if (!hotel) continue;
      const raw = row.offer_price ?? row.base_price;
      const price =
        raw == null || String(raw).trim() === "" ? null : Number(raw);
      const effective_price =
        price !== null && Number.isFinite(price) && price >= 0 ? price : null;
      const { hotel_id, ...room } = row;
      hotel.rooms.push({ ...room, effective_price });
      if (
        effective_price !== null &&
        (hotel.starting_price === null ||
          effective_price < hotel.starting_price)
      ) {
        hotel.starting_price = effective_price;
      }
    }
    for (const row of amenities) {
      const hotel = byHotel.get(String(row.hotel_id));
      if (
        hotel &&
        !hotel.amenities.some((a) => String(a.id) === String(row.id))
      ) {
        hotel.amenities.push({ id: row.id, amenity_name: row.amenity_name });
      }
    }
    return res.json({ success: true, hotels: [...byHotel.values()] });
  } catch (error) {
    console.error("Public hotel listing:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to fetch hotels" });
  }
};

// Hotel details and public enquiries
function priceOf(value) {
  if (value == null || String(value).trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

exports.getDetails = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT h.id, h.hotel_name, h.slug, h.hotel_category, h.star_rating,
        h.short_description, h.description, h.state_id, h.city_id, h.locality,
        s.name AS state_name, c.name AS city_name, h.address, h.map_link,
        h.cover_image, h.check_in_time, h.check_out_time,
        h.cancellation_policy, h.child_policy, h.extra_bed_policy,
        h.pet_policy, h.smoking_policy, h.id_proof_required,
        h.nearby_attractions, h.special_instructions
      FROM tbl_hotels h
      LEFT JOIN tbl_state s ON s.id = h.state_id
      LEFT JOIN tbl_city c ON c.id = h.city_id
      WHERE h.slug = ? AND h.is_active = 1 LIMIT 1
    `, [req.params.slug]);
    if (!rows.length) return res.status(404).json({ success: false, message: "Hotel not found." });
    const hotel = rows[0];
    const [[images], [roomRows], [amenities]] = await Promise.all([
      db.query("SELECT id, file, is_cover, sort_order FROM tbl_hotel_images WHERE hotel_id = ? ORDER BY is_cover DESC, sort_order, id", [hotel.id]),
      db.query(`SELECT id, room_name, room_type, max_adults, max_children, bed_type,
        base_price, offer_price, extra_adult_charge, extra_child_charge, meal_plan, description
        FROM tbl_hotel_rooms WHERE hotel_id = ? AND is_active = 1 ORDER BY sort_order, id`, [hotel.id]),
      db.query(`SELECT DISTINCT a.id, a.amenity_name, a.sort_order
        FROM tbl_hotel_amenity_map m JOIN tbl_hotel_amenities a ON a.id = m.amenity_id
        WHERE m.hotel_id = ? AND a.is_active = 1 ORDER BY a.sort_order, a.id`, [hotel.id]),
    ]);
    let starting_price = null;
    const rooms = roomRows.map((r) => {
      const effective_price = priceOf(r.offer_price ?? r.base_price);
      if (effective_price !== null && (starting_price === null || effective_price < starting_price)) starting_price = effective_price;
      return { ...r, effective_price };
    });
    const gallery = [...new Set([hotel.cover_image, ...images.map(i => i.file)].filter(Boolean))];
    res.json({ success: true, hotel: { ...hotel, cover_image: gallery[0] || null, images: gallery, rooms, amenities: amenities.map(({id, amenity_name}) => ({id, amenity_name})), starting_price } });
  } catch (error) {
    console.error("Public hotel details:", error);
    res.status(500).json({ success: false, message: "Unable to fetch hotel details." });
  }
};

const text = (v) => typeof v === "string" ? v.trim() : "";
const validDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v + "T00:00:00Z")) && new Date(v + "T00:00:00Z").toISOString().slice(0,10) === v;
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(new Date()).filter(p=>["year","month","day"].includes(p.type)).reduce((acc,p)=>({...acc,[p.type]:p.value}), {});
exports.submitEnquiry = async (req, res) => {
  try {
    const b = req.body || {};
    const name = text(b.name), phone = text(b.phone), email = text(b.email);
    const check_in = text(b.check_in), check_out = text(b.check_out), message = text(b.message);
    const adults = Number(b.adults), children = Number(b.children), room_count = Number(b.room_count);
    const room_id = b.room_id == null || b.room_id === "" ? null : Number(b.room_id);
    const t = today(), minDate = t.year + "-" + t.month + "-" + t.day;
    const int = (n, lo, hi) => Number.isSafeInteger(n) && n >= lo && n <= hi;
    if (name.length < 2 || name.length > 150 || !/^\+?[0-9][0-9\s()-]{7,19}$/.test(phone) || phone.replace(/\D/g,"").length < 10 || phone.replace(/\D/g,"").length > 15 ||
      (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) ||
      !validDate(check_in) || !validDate(check_out) || check_in < minDate || check_out <= check_in ||
      !int(adults,1,100) || !int(children,0,100) || !int(room_count,1,30) || (room_id !== null && !int(room_id,1,Number.MAX_SAFE_INTEGER)) || message.length > 2000) {
      return res.status(400).json({success:false,message:"Please provide valid contact details, stay dates and guest counts."});
    }
    const [[hotel]] = await db.query("SELECT id, hotel_name FROM tbl_hotels WHERE slug = ? AND is_active = 1 LIMIT 1", [req.params.slug]);
    if (!hotel) return res.status(404).json({success:false,message:"Hotel not found."});
    let room_name = null;
    if (room_id !== null) {
      const [[room]] = await db.query("SELECT room_name, max_adults, max_children FROM tbl_hotel_rooms WHERE id = ? AND hotel_id = ? AND is_active = 1 LIMIT 1",[room_id, hotel.id]);
      if (!room) return res.status(400).json({success:false,message:"Selected room is unavailable."});
      if (adults > Number(room.max_adults)*room_count || children > Number(room.max_children)*room_count) return res.status(400).json({success:false,message:"Please select sufficient rooms for the number of guests."});
      room_name = room.room_name;
    }
    await db.query(`INSERT INTO tbl_hotel_enquiry
      (hotel_id, hotel_name, room_id, room_name, name, phone, email, check_in, check_out, adults, children, room_count, message)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [hotel.id, hotel.hotel_name, room_id, room_name, name, phone, email || null, check_in, check_out, adults, children, room_count, message || null]);
    res.status(201).json({success:true,message:"Hotel enquiry submitted successfully."});
  } catch (error) {
    console.error("Public hotel enquiry:",error);
    res.status(500).json({success:false,message:"Unable to submit hotel enquiry. Please try again."});
  }
};
