const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.COOKIE_SAME_SITE || "lax",
  path: "/",
});

exports.login = async (req, res) => {
  try {
    const email = String(req.body?.email || "")
      .trim()
      .toLowerCase();
    const password = req.body?.password;
    if (!email || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Email and password are required" });
    }
    const [rows] = await db.query(
      `
      SELECT a.id,a.name,a.email,a.phone,a.password,a.profile_image,a.is_active,
             r.id AS role_id,r.role_name,r.role_code,r.is_active AS role_is_active
      FROM tbl_admin a LEFT JOIN tbl_roles r ON r.id=a.role_id
      WHERE a.email=? LIMIT 1`,
      [email],
    );
    const admin = rows[0];
    // Do not reveal whether an account exists or is inactive before verifying credentials.
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }
    if (!admin.is_active || !admin.role_id || !admin.role_is_active) {
      return res
        .status(403)
        .json({ success: false, message: "Account or role is inactive" });
    }
    const token = jwt.sign(
      { id: admin.id, role_id: admin.role_id, role_code: admin.role_code },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );
    await db.query(
      "UPDATE tbl_admin SET last_login=NOW(),last_login_ip=? WHERE id=?",
      [req.ip, admin.id],
    );
    res.cookie("admin_token", token, {
      ...cookieOptions(),
      maxAge: 24 * 60 * 60 * 1000,
    });
    return res.json({
      success: true,
      message: "Login successful",
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role_id: admin.role_id,
        role_name: admin.role_name,
        role_code: admin.role_code,
      },
    });
  } catch (err) {
    console.error("Admin login failed:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.me = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT a.id,a.role_id,a.name,a.email,a.phone,a.profile_image,a.is_active,
      r.role_name,r.role_code,r.is_active AS role_is_active
      FROM tbl_admin a LEFT JOIN tbl_roles r ON r.id=a.role_id
      WHERE a.id=? LIMIT 1`,
      [req.admin.id],
    );
    const admin = rows[0];
    if (!admin || !admin.is_active || !admin.role_id || !admin.role_is_active) {
      return res
        .status(403)
        .json({ success: false, message: "Admin or role unavailable" });
    }
    const isSuperAdmin = admin.role_code === "super_admin";
    const [moduleRows] = await db.query(
      `
      SELECT m.id AS module_id,m.module_name,m.module_key,m.route,m.sort_order,
      rp.can_view,rp.can_add,rp.can_edit,rp.can_delete,rp.can_status
      FROM tbl_admin_modules m LEFT JOIN tbl_role_permissions rp
      ON rp.module_id=m.id AND rp.role_id=?
      WHERE m.is_active=1 ORDER BY m.sort_order,m.id`,
      [admin.role_id],
    );
    const permissions = moduleRows.map((p) => ({
      module_id: p.module_id,
      module_name: p.module_name,
      module_key: p.module_key,
      route: p.route,
      sort_order: p.sort_order,
      can_view: isSuperAdmin || Boolean(p.can_view),
      can_add: isSuperAdmin || Boolean(p.can_add),
      can_edit: isSuperAdmin || Boolean(p.can_edit),
      can_delete: isSuperAdmin || Boolean(p.can_delete),
      can_status: isSuperAdmin || Boolean(p.can_status),
    }));
    const permission_map = Object.fromEntries(
      permissions.map((p) => [
        p.module_key,
        {
          can_view: p.can_view,
          can_add: p.can_add,
          can_edit: p.can_edit,
          can_delete: p.can_delete,
          can_status: p.can_status,
        },
      ]),
    );
    return res.json({
      success: true,
      admin: {
        id: admin.id,
        role_id: admin.role_id,
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        profile_image: admin.profile_image,
        role_name: admin.role_name,
        role_code: admin.role_code,
        is_super_admin: isSuperAdmin,
      },
      permissions,
      permission_map,
    });
  } catch (err) {
    console.error("Admin me failed:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

exports.logout = (_req, res) => {
  res.clearCookie("admin_token", cookieOptions());
  res.json({ success: true, message: "Logout successful" });
};
