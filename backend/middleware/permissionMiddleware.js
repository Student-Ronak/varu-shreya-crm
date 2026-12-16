const db = require("../config/db");

const ACTIONS = new Set(["can_view", "can_add", "can_edit", "can_delete", "can_status"]);

function authorizeModule(moduleKey, action = "can_view") {
  if (!ACTIONS.has(action)) throw new Error("Invalid permission action");
  return async (req, res, next) => {
    try {
      if (!req.admin?.id) {
        return res.status(401).json({ success: false, message: "Please login first" });
      }
      const [rows] = await db.query(
        `SELECT a.is_active AS admin_active, r.is_active AS role_active,
                r.role_code, m.is_active AS module_active, rp.${action} AS allowed
         FROM tbl_admin a
         JOIN tbl_roles r ON r.id = a.role_id
         JOIN tbl_admin_modules m ON m.module_key = ?
         LEFT JOIN tbl_role_permissions rp ON rp.role_id = r.id AND rp.module_id = m.id
         WHERE a.id = ? LIMIT 1`,
        [moduleKey, req.admin.id]
      );
      const row = rows[0];
      if (!row || !row.admin_active || !row.role_active || !row.module_active) {
        return res.status(403).json({ success: false, message: "Access denied" });
      }
      if (String(row.role_code).toLowerCase() !== "super_admin" && !row.allowed) {
        return res.status(403).json({ success: false, message: "Permission denied" });
      }
      next();
    } catch (error) {
      console.error("Permission check error:", error);
      return res.status(500).json({ success: false, message: "Unable to verify permissions" });
    }
  };
}

module.exports = { authorizeModule };
