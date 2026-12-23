"use strict";
const multer = require("multer");
// Keep bytes in memory; controller validates actual file format via sharp.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
});
module.exports = upload;
