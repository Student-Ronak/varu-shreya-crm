const router = require('express').Router();
const { login, me, logout } = require('../controllers/authController');
const authenticateAdmin = require('../middleware/authMiddleware');
router.post('/login', login);
router.get('/me', authenticateAdmin, me);
router.post('/logout', logout);
module.exports = router;
