const router = require('express').Router();
const authenticateAdmin = require('../middleware/authMiddleware');
const db = require('../config/db');
const { summary } = require('../controllers/dashboardController');

async function requireDashboardView(req, res, next) {
  try {
    const [roles] = await db.query('SELECT role_code, is_active FROM tbl_roles WHERE id = ? LIMIT 1', [req.admin.role_id]);
    const [admins] = await db.query('SELECT is_active, role_id FROM tbl_admin WHERE id = ? LIMIT 1', [req.admin.id]);
    if (!admins.length || !admins[0].is_active || Number(admins[0].role_id) !== Number(req.admin.role_id) || !roles.length || !roles[0].is_active) {
      return res.status(403).json({success:false,message:'Admin or role inactive'});
    }
    if (roles[0].role_code === 'super_admin') return next();
    const [rows] = await db.query(`SELECT rp.can_view FROM tbl_role_permissions rp JOIN tbl_admin_modules m ON m.id=rp.module_id WHERE rp.role_id=? AND m.module_key='dashboard' AND m.is_active=1 LIMIT 1`, [req.admin.role_id]);
    if (!rows.length || !rows[0].can_view) return res.status(403).json({success:false,message:'Dashboard access denied'});
    next();
  } catch (error) { next(error); }
}
router.get('/summary', authenticateAdmin, requireDashboardView, summary);
module.exports = router;
