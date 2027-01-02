"use strict";
const router = require("express").Router();
const controller = require("../../controllers/public/publicFlightController");

// Basic per-IP throttling for local/demo use; not a distributed rate limiter.
const hits = new Map();
router.use((req, res, next) => {
  const time = Date.now();
  if (hits.size >= 1000) {
    for (const [ip, entry] of hits) if (entry.until <= time) hits.delete(ip);
    if (hits.size >= 1000 && !hits.has(req.ip)) return res.status(429).json({ success: false, message: "Flight search is busy." });
  }
  const key = req.ip || "unknown";
  const entry = hits.get(key);
  const slot = entry && entry.until > time ? entry : { n: 0, until: time + 60000 };
  if (++slot.n > 12) return res.status(429).json({ success: false, message: "Too many flight requests. Try in a minute." });
  hits.set(key, slot);
  next();
});

router.get("/airports", controller.airports);
router.post("/search", controller.search);
module.exports = router;
