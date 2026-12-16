const jwt = require('jsonwebtoken');
module.exports = (req, res, next) => {
  try {
    const token = req.cookies?.admin_token;
    if (!token) return res.status(401).json({ success: false, message: 'Please login first' });
    req.admin = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
  }
};
