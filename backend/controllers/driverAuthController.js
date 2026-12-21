
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
});

// ====================================
// DRIVER LOGIN
// ====================================
exports.login = async (req, res) => {
  try {
    const phone = String(req.body?.phone || "").trim();
    const password = req.body?.password;

    if (!phone || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Mobile number and password are required",
      });
    }

    const [rows] = await db.query(
      `SELECT id, name, phone, email, photo, password,
              is_active, availability
       FROM tbl_driver
       WHERE phone = ?
       LIMIT 1`,
      [phone],
    );

    const driver = rows[0];

    // Check credentials without exposing account existence.
    const validPassword =
      driver?.password &&
      (await bcrypt.compare(password, driver.password));

    if (!driver || !validPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid mobile number or password",
      });
    }

    if (!driver.is_active) {
      return res.status(403).json({
        success: false,
        message: "Your driver account is inactive",
      });
    }

    const token = jwt.sign(
      {
        driver_id: driver.id,
        type: "driver",
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.cookie("driver_token", token, {
      ...cookieOptions(),
      maxAge: 24 * 60 * 60 * 1000,
    });

    return res.json({
      success: true,
      message: "Driver login successful",
      driver: {
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        email: driver.email,
        photo: driver.photo,
        availability: driver.availability,
      },
    });
  } catch (error) {
    console.error("Driver Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ====================================
// DRIVER PROFILE / SESSION
// ====================================
exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, phone, email, photo,
              availability, driver_type, is_active
       FROM tbl_driver
       WHERE id = ?
       LIMIT 1`,
      [req.driver.driver_id],
    );

    const driver = rows[0];

    if (!driver || !driver.is_active) {
      return res.status(403).json({
        success: false,
        message: "Driver account unavailable",
      });
    }

    return res.json({
      success: true,
      driver,
    });
  } catch (error) {
    console.error("Driver Me Error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// ====================================
// DRIVER LOGOUT
// ====================================
exports.logout = (req, res) => {
  res.clearCookie("driver_token", cookieOptions());

  return res.json({
    success: true,
    message: "Driver logged out successfully",
  });
};
