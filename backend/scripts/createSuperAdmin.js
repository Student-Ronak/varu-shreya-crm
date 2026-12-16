require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("../config/db");
(async () => {
  const email = String(process.env.SETUP_ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const name = String(process.env.SETUP_ADMIN_NAME || "Super Admin").trim();
  const password = process.env.SETUP_ADMIN_PASSWORD;
  if (!email || !email.includes("@") || !password || password.length < 12) {
    throw new Error(
      "Set SETUP_ADMIN_EMAIL and SETUP_ADMIN_PASSWORD (12+ chars) in environment",
    );
  }
  const [roles] = await db.query("SELECT id FROM tbl_roles WHERE role_code=?", [
    "super_admin",
  ]);
  if (!roles[0]) throw new Error("Import varu_shreya_crm.sql first");
  const hash = await bcrypt.hash(password, 12);
  const [result] = await db.query(
    `INSERT INTO tbl_admin(role_id,name,email,password,is_active,email_verified)
    VALUES(?,?,?,?,1,1) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`,
    [roles[0].id, name, email, hash],
  );
  if (!result.affectedRows) throw new Error("Failed to create admin");
  console.log(
    "Super Admin account ready; existing account password was NOT reset.",
  );
})()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
