"use strict";

const db = require("../../config/db");

// ====================================
// POPULAR FEATURED PACKAGES
// ====================================

exports.popularPackages = async (_req, res) => {
  try {
    const [packages] = await db.query(`
      SELECT
        p.id,
        p.package_code,
        p.category_id,
        p.destination_id,
        p.state_id,
        p.city_id,
        p.title,
        p.slug,
        p.short_description,
        p.duration_days,
        p.duration_nights,
        p.regular_price,
        p.offer_price,
        p.inclusions,
        p.is_featured,

        c.category_name,
        s.name AS state_name,
        ci.name AS city_name,

        COALESCE(
          NULLIF(p.cover_image, ''),
          (
            SELECT m.file
            FROM tbl_package_media m
            WHERE m.package_id = p.id
              AND m.media_type = 'image'
              AND m.file != ''
            ORDER BY
              m.is_cover DESC,
              m.sort_order ASC,
              m.id ASC
            LIMIT 1
          )
        ) AS cover_image,

        CASE
          WHEN p.offer_price IS NOT NULL
            AND p.offer_price > 0
            AND p.offer_price < p.regular_price
          THEN p.offer_price
          ELSE p.regular_price
        END AS effective_price,

        CASE
          WHEN p.regular_price > 0
            AND p.offer_price > 0
            AND p.offer_price < p.regular_price
          THEN ROUND(
            (
              (p.regular_price - p.offer_price)
              / p.regular_price
            ) * 100
          )
          ELSE 0
        END AS discount_percentage

      FROM tbl_tour_package p

      LEFT JOIN tbl_tour_category c
        ON c.id = p.category_id

      LEFT JOIN tbl_state s
        ON s.id = p.state_id

      LEFT JOIN tbl_city ci
        ON ci.id = p.city_id

      WHERE p.status = 'published'
        AND p.is_featured = 1

      ORDER BY p.id DESC

      LIMIT 6
    `);

    return res.status(200).json({
      success: true,
      packages,
    });
  } catch (error) {
    console.error("Public Popular Packages Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load popular packages",
    });
  }
};
exports.listAll = async (req, res) => {
  try {
    const [categories] = await db.query(`
      SELECT id, category_name
      FROM tbl_tour_category
      ORDER BY category_name ASC
    `);

    const [packages] = await db.query(`
      SELECT
        p.id,
        p.category_id,
        p.title,
        p.slug,
        p.short_description,
        p.duration_days,
        p.duration_nights,
        p.regular_price,
        p.offer_price,
        p.inclusions,
        p.is_featured,

        COALESCE(
          NULLIF(p.cover_image, ''),
          (
            SELECT m.file
            FROM tbl_package_media m
            WHERE m.package_id = p.id
              AND m.media_type = 'image'
            ORDER BY m.is_cover DESC, m.sort_order ASC, m.id ASC
            LIMIT 1
          )
        ) AS cover_image,

        c.category_name AS category_name,
        s.name AS state_name,
        ct.name AS city_name,

        COALESCE(p.offer_price, p.regular_price) AS effective_price

      FROM tbl_tour_package p

      LEFT JOIN tbl_tour_category c
        ON c.id = p.category_id

      LEFT JOIN tbl_state s
        ON s.id = p.state_id

      LEFT JOIN tbl_city ct
        ON ct.id = p.city_id

      WHERE p.status = 'published'

      ORDER BY p.is_featured DESC, p.id DESC
    `);

    return res.status(200).json({
      success: true,
      categories,
      packages,
    });
  } catch (error) {
    console.error("Public packages error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch packages",
    });
  }
};
exports.submitEnquiry = async (req, res) => {
  try {
    const {
      package_id,
      name,
      phone,
      email,
      departure_city,
      travel_date,
      travellers,
      enquiry_type = "package_enquiry",
      message,
    } = req.body;

    const packageId = Number(package_id);
    const fullName = String(name || "").trim();
    const mobile = String(phone || "").trim();

    const emailValue = String(email || "").trim() || null;
    const departureCity = String(departure_city || "").trim() || null;
    const travelDate = String(travel_date || "").trim() || null;
    const travellerCount =
      travellers == null || travellers === "" ? null : Number(travellers);

    const enquiryMessage = String(message || "").trim() || null;

    // Package validation
    if (!Number.isSafeInteger(packageId) || packageId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid package ID",
      });
    }

    // Name validation
    if (fullName.length < 2 || fullName.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid name",
      });
    }

    // Mobile validation
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number",
      });
    }

    // Enquiry type validation
    const allowedTypes = ["package_enquiry", "itinerary_download"];

    if (!allowedTypes.includes(enquiry_type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid enquiry type",
      });
    }

    // Email validation
    if (
      emailValue &&
      (emailValue.length > 255 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address",
      });
    }

    // Departure city validation
    if (departureCity && departureCity.length > 150) {
      return res.status(400).json({
        success: false,
        message: "Departure city is too long",
      });
    }

    // Travel date validation
    if (travelDate) {
      const parsedDate = new Date(`${travelDate}T00:00:00Z`);

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(travelDate) ||
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== travelDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid travel date",
        });
      }
    }

    // Travellers validation
    if (
      travellerCount !== null &&
      (!Number.isSafeInteger(travellerCount) ||
        travellerCount < 1 ||
        travellerCount > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid number of travellers",
      });
    }

    // Message validation
    if (enquiryMessage && enquiryMessage.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long",
      });
    }

    // Fetch package
    const [packages] = await db.query(
      `
      SELECT id, title, itinerary_pdf
      FROM tbl_tour_package
      WHERE id = ?
        AND status = 'published'
      LIMIT 1
      `,
      [packageId],
    );

    if (!packages.length) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    const pkg = packages[0];

    const isPdfDownload = enquiry_type === "itinerary_download";

    // Check PDF availability
    if (isPdfDownload && !pkg.itinerary_pdf) {
      return res.status(404).json({
        success: false,
        message: "Itinerary PDF is not available",
      });
    }

    // Save all details in separate columns
    const [result] = await db.query(
      `
      INSERT INTO tbl_package_enquiry (
        package_id,
        package_name,
        name,
        phone,
        email,
        departure_city,
        travel_date,
        travellers,
        enquiry_type,
        message,
        created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      `,
      [
        pkg.id,
        pkg.title,
        fullName,
        mobile,
        emailValue,
        departureCity,
        travelDate,
        travellerCount,
        enquiry_type,
        enquiryMessage,
      ],
    );

    return res.status(201).json({
      success: true,

      message: isPdfDownload
        ? "Details submitted successfully. Your itinerary is ready."
        : "Enquiry submitted successfully.",

      enquiry_id: result.insertId,
      enquiry_type,

      ...(isPdfDownload && {
        itinerary_pdf: pkg.itinerary_pdf,
      }),
    });
  } catch (error) {
    console.error("Package enquiry error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit enquiry",
    });
  }
};
exports.getDetails = async (req, res) => {
  try {
    const { slug } = req.params;

    const [packages] = await db.query(
      `
      SELECT
        p.*,
        c.category_name,
        s.name AS state_name,
        ct.name AS city_name,
        COALESCE(p.offer_price, p.regular_price)
          AS effective_price
      FROM tbl_tour_package p

      LEFT JOIN tbl_tour_category c
        ON c.id = p.category_id

      LEFT JOIN tbl_state s
        ON s.id = p.state_id

      LEFT JOIN tbl_city ct
        ON ct.id = p.city_id

      WHERE p.slug = ?
        AND p.status = 'published'

      LIMIT 1
      `,
      [slug],
    );

    if (!packages.length) {
      return res.status(404).json({
        success: false,
        message: "Package not found",
      });
    }

    const pkg = packages[0];

    // Package gallery images
    const [media] = await db.query(
      `
      SELECT id, file, media_type, is_cover, sort_order
      FROM tbl_package_media
      WHERE package_id = ?
        AND media_type = 'image'
      ORDER BY is_cover DESC, sort_order ASC, id ASC
      `,
      [pkg.id],
    );

    // Day-wise itinerary
    const [itinerary] = await db.query(
      `
      SELECT
        id,
        package_id,
        day_number,
        title,
        description
      FROM tbl_package_itinerary
      WHERE package_id = ?
      ORDER BY day_number ASC, id ASC
      `,
      [pkg.id],
    );

    // FAQs
    const [faqs] = await db.query(`
      SELECT id, question, answer
      FROM tbl_faq
      ORDER BY id ASC
    `);

    const images = [
      ...new Set(
        [pkg.cover_image, ...media.map((item) => item.file)].filter(Boolean),
      ),
    ];

    return res.status(200).json({
      success: true,
      package: {
        ...pkg,
        cover_image: images[0] || null,
        itinerary_pdf: pkg.itinerary_pdf || null,
        images,
        itinerary,
      },
      faqs,
    });
  } catch (error) {
    console.error("Package details error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch package details",
    });
  }
};
exports.getFaqs = async (req, res) => {
  try {
    const [faqs] = await db.query(`
      SELECT id, question, answer
      FROM tbl_faq
      ORDER BY id ASC
    `);

    return res.status(200).json({
      success: true,
      faqs,
    });
  } catch (error) {
    console.error("FAQ fetch error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch FAQs",
    });
  }
};
