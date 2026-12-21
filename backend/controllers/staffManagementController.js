"use strict";
const db = require("../config/db");
const bcrypt = require("bcryptjs");

const FLAGS = ["can_view", "can_add", "can_edit", "can_delete", "can_status"];
const fail = (status, message) => Object.assign(new Error(message), { status });
const idOf = (v) => Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : null;
const present = (v) => typeof v === "string" && v.trim().length > 0;
const errorReply = (res, e) => {
  console.error("Staff/RBAC:", e);
  res.status(e.status || (e.code === "ER_DUP_ENTRY" ? 409 : 500)).json({
    success: false,
    message: e.status || e.code === "ER_DUP_ENTRY" || process.env.NODE_ENV !== "production" ? e.message : "Unable to complete request",
  });
};

// Authorize using the DB, never a client-provided role or a stale role claim.
async function superAdmin(req, res, next) {
  try {
    const id = idOf(req.admin?.id ?? req.admin?.admin_id ?? req.user?.id);
    if (!id) return res.status(401).json({ success: false, message: "Unauthenticated" });
    const [rows] = await db.query(
      `SELECT a.id FROM tbl_admin a JOIN tbl_roles r ON r.id=a.role_id
       WHERE a.id=? AND a.is_active=1 AND r.is_active=1 AND r.role_code='super_admin' LIMIT 1`, [id]);
    if (!rows.length) return res.status(403).json({ success: false, message: "Super Admin access required" });
    req.staffActorId = id;
    next();
  } catch (e) { errorReply(res, e); }
}
exports.superAdmin = superAdmin;

exports.listStaff = async (_req, res) => {
  try {
    const [staff] = await db.query(`SELECT a.id,a.name,a.email,a.phone,a.role_id,
      r.role_name,r.role_code,a.is_active,a.created_at,a.last_login
      FROM tbl_admin a JOIN tbl_roles r ON r.id=a.role_id ORDER BY a.id ASC`);
    res.json({ success:true, staff });
  } catch (e) { errorReply(res,e); }
};

exports.createStaff = async (req,res) => {
  try {
    const { name,email,phone,password,role_id,is_active }=req.body || {};
    const roleId=idOf(role_id);
    if (!present(name) || name.trim().length > 120) throw fail(422,"Enter a valid name (max 120 characters)");
    if (!present(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 150) throw fail(422,"Enter a valid email");
    if (typeof password!=="string" || password.length < 8 || password.length>128) throw fail(422,"Password must contain 8–128 characters");
    if (!roleId) throw fail(422,"Select a role");
    const [roles]=await db.query("SELECT role_code FROM tbl_roles WHERE id=? AND is_active=1",[roleId]);
    if (!roles.length || roles[0].role_code==="super_admin") throw fail(422,"Cannot assign Super Admin role to staff");
    const passHash=await bcrypt.hash(password,12);
    const [result]=await db.query(`INSERT INTO tbl_admin
      (role_id,name,email,phone,password,is_active,created_by)
      VALUES (?,?,?,?,?,?,?)`,[
      roleId,name.trim(),email.trim().toLowerCase(),present(phone)?phone.trim():null,
      passHash,is_active===false || is_active===0 ? 0:1,req.staffActorId
    ]);
    res.status(201).json({success:true,id:result.insertId,message:"Staff created"});
  } catch(e) { errorReply(res,e); }
};

exports.updateStaff = async (req,res) => {
  try {
    const staffId=idOf(req.params.id);
    if (!staffId) throw fail(422,"Invalid staff ID");
    const {name,email,phone,password,role_id,is_active}=req.body || {};
    const roleId=idOf(role_id);
    if (!present(name) || name.trim().length>120) throw fail(422,"Enter a valid name");
    if (!present(email) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length>150) throw fail(422,"Enter a valid email");
    if (!roleId) throw fail(422,"Select a role");
    if (password != null && password!=="" && (typeof password!=="string" || password.length<8 || password.length>128)) throw fail(422,"Password must contain 8–128 characters");
    const [target]=await db.query(`SELECT a.id,r.role_code FROM tbl_admin a
      JOIN tbl_roles r ON r.id=a.role_id WHERE a.id=?`,[staffId]);
    if (!target.length) throw fail(404,"Staff not found");
    if (target[0].role_code==="super_admin") throw fail(403,"Super Admin account cannot be edited here");
    const [roles]=await db.query("SELECT role_code FROM tbl_roles WHERE id=? AND is_active=1",[roleId]);
    if (!roles.length || roles[0].role_code==="super_admin") throw fail(422,"Cannot assign Super Admin role");
    const args=[roleId,name.trim(),email.trim().toLowerCase(),present(phone)?phone.trim():null,
      is_active===false || is_active===0 ? 0:1];
    let sql="UPDATE tbl_admin SET role_id=?,name=?,email=?,phone=?,is_active=?";
    if (password) { sql+=",password=?"; args.push(await bcrypt.hash(password,12)); }
    sql+=" WHERE id=?";args.push(staffId);
    await db.query(sql,args);
    res.json({success:true,message:"Staff updated"});
  } catch(e) {errorReply(res,e);}
};

exports.listRoles = async (_req,res) => {
  try {
    const [roles]=await db.query(`SELECT r.id,r.role_name,r.role_code,r.description,r.is_active,
      COUNT(a.id) AS staff_count FROM tbl_roles r LEFT JOIN tbl_admin a ON a.role_id=r.id
      GROUP BY r.id ORDER BY r.id`);
    res.json({success:true,roles});
  } catch(e){errorReply(res,e);}
};

exports.createRole = async(req,res) => {
  try {
    const { role_name,role_code,description }=req.body || {};
    if(!present(role_name)||role_name.length>100) throw fail(422,"Role name required");
    if(!present(role_code)|| !/^[a-z][a-z0-9_]{1,49}$/.test(role_code)) throw fail(422,"Role code must use lowercase letters, numbers or underscores");
    if(role_code==="super_admin") throw fail(403,"Reserved role code");
    const [result]=await db.query(`INSERT INTO tbl_roles(role_name,role_code,description,is_active)
      VALUES (?,?,?,1)`,[role_name.trim(),role_code,description?.trim()||null]);
    res.status(201).json({success:true,id:result.insertId});
  } catch(e){errorReply(res,e);}
};
exports.updateRole = async(req,res) => {
  try {
    const id=idOf(req.params.id);
    const {role_name,description,is_active}=req.body || {};
    if(!id || !present(role_name) || role_name.length>100) throw fail(422,"Invalid role");
    const [rows]=await db.query("SELECT role_code FROM tbl_roles WHERE id=?",[id]);
    if(!rows.length) throw fail(404,"Role not found");
    if(rows[0].role_code==="super_admin") throw fail(403,"Super Admin role is protected");
    await db.query(`UPDATE tbl_roles SET role_name=?,description=?,is_active=? WHERE id=?`,
      [role_name.trim(),description?.trim()||null,is_active===false||is_active===0?0:1,id]);
    res.json({success:true});
  } catch(e){errorReply(res,e);}
};

exports.getPermissionMatrix = async(req,res) => {
  try {
    const roleId=idOf(req.params.id);
    if(!roleId) throw fail(422,"Invalid role ID");
    const [[role]]=await db.query("SELECT id,role_name,role_code FROM tbl_roles WHERE id=?",[roleId]);
    if(!role) throw fail(404,"Role not found");
    const [modules]=await db.query(`SELECT m.id,m.module_name,m.module_key,m.route,m.sort_order,
      COALESCE(p.can_view,0) AS can_view,COALESCE(p.can_add,0) AS can_add,
      COALESCE(p.can_edit,0) AS can_edit,COALESCE(p.can_delete,0) AS can_delete,
      COALESCE(p.can_status,0) AS can_status
      FROM tbl_admin_modules m LEFT JOIN tbl_role_permissions p ON p.module_id=m.id AND p.role_id=?
      WHERE m.is_active=1 ORDER BY m.sort_order,m.id`,[roleId]);
    res.json({success:true,role,modules});
  } catch(e){errorReply(res,e);}
};

exports.savePermissionMatrix = async(req,res) => {
  let conn;
  try {
    const roleId=idOf(req.params.id);
    if(!roleId) throw fail(422,"Invalid role ID");
    const entries=req.body?.permissions;
    if(!Array.isArray(entries) || entries.length>200) throw fail(422,"Invalid permissions array");
    const ids=entries.map(e=>idOf(e?.module_id));
    if(ids.some(id=>!id)||new Set(ids).size!==ids.length) throw fail(422,"Invalid or duplicate module ID");
    conn=await db.getConnection();await conn.beginTransaction();
    const [[role]]=await conn.query("SELECT role_code FROM tbl_roles WHERE id=? AND is_active=1 FOR UPDATE",[roleId]);
    if(!role) throw fail(404,"Role not found or inactive");
    if(role.role_code==="super_admin") throw fail(403,"Super Admin permissions are protected");
    const [active]=await conn.query("SELECT id FROM tbl_admin_modules WHERE is_active=1");
    const allowed=new Set(active.map(x=>Number(x.id)));
    if(ids.some(id=>!allowed.has(id))) throw fail(422,"Unknown or inactive module");
    // An explicitly submitted matrix replaces this role's permissions, including unchecked rows.
    await conn.query("DELETE FROM tbl_role_permissions WHERE role_id=?",[roleId]);
    for(const entry of entries){
      const values=FLAGS.map(k=>entry[k]===true || entry[k]===1 ? 1:0);
      if(!values.some(Boolean)) continue;
      await conn.query(`INSERT INTO tbl_role_permissions
        (role_id,module_id,${FLAGS.join(",")}) VALUES (?,?,?,?,?,?,?)`,[roleId,idOf(entry.module_id),...values]);
    }
    await conn.commit();
    res.json({success:true,message:"Permissions saved. Staff must refresh/relogin to receive updated access."});
  }catch(e){if(conn) await conn.rollback().catch(()=>{});errorReply(res,e);}
  finally{if(conn) conn.release();}
};
