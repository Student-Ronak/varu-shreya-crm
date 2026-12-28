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
