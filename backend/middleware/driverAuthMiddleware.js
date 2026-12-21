const jwt = require("jsonwebtoken");

const driverAuthMiddleware = (req, res, next) => {
  try {
    const token = req.cookies?.driver_token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login as a driver",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== "driver" || !decoded.driver_id) {
      return res.status(401).json({
        success: false,
        message: "Invalid driver session",
      });
    }

    req.driver = {
      driver_id: decoded.driver_id,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Driver session expired or invalid",
    });
  }
};

module.exports = driverAuthMiddleware;
