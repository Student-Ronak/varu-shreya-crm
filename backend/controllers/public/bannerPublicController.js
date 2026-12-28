const db = require("../../config/db");

exports.getHomeBanners = async (req, res) => {
  try {
    const [banners] = await db.query(`
      SELECT
        id,
        content,
        banner_type,
        media_type,
        image,
        video
      FROM tbl_banner
      WHERE banner_type IN (1, 2)
      AND (
        (media_type = 'image' AND image IS NOT NULL AND image != '')
        OR
        (media_type = 'video' AND video IS NOT NULL AND video != '')
      )
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      banners,
    });
  } catch (error) {
    console.error("Get home banners error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch banners",
    });
  }
};
