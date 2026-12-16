const db = require('../config/db');
const ALLOWED_ACTIONS = new Set(['can_view','can_add','can_edit','can_delete','can_status']);
module.exports = (moduleKey, action = 'can_view') => async (req, res, next) => {
  if (!ALLOWED_ACTIONS.has(action)) return res.status(500).json({ success:false, message:'Invalid permission action' });
  try {
    // Never rely only on the role claims from a potentially stale token.
    const [rows] = await db.query(`SELECT a.role_id,r.role_code FROM tbl_admin a
      JOIN tbl_roles r ON r.id=a.role_id AND r.is_active=1
      WHERE a.id=? AND a.is_active=1 LIMIT 1`, [req.admin.id]);
    if (!rows[0]) return res.status(403).json({ success:false, message:'Access denied' });
    if (rows[0].role_code === 'super_admin') return next();
    const [access] = await db.query(`SELECT rp.${action} AS allowed FROM tbl_admin_modules m
      JOIN tbl_role_permissions rp ON rp.module_id=m.id AND rp.role_id=?
      WHERE m.module_key=? AND m.is_active=1 LIMIT 1`, [rows[0].role_id, moduleKey]);
    if (!access[0]?.allowed) return res.status(403).json({ success:false, message:'Permission denied' });
    next();
  } catch (err) { next(err); }
};
