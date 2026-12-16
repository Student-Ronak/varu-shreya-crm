const db = require("../config/db");
const fs = require("fs");
const path = require("path");

// ==========================================
// CONFIGURATION
// ==========================================

const UPLOAD_ROOT = path.resolve(
  process.env.UPLOAD_ROOT || path.join(__dirname, "../../uploads"),
);

const vehicleUploadDir = path.join(UPLOAD_ROOT, "vehicles");

const VEHICLE_TYPES = ["sedan", "suv", "tempo_traveller", "bus", "other"];

const OWNER_TYPES = ["own", "attached", "vendor"];

// ==========================================
// HELPERS
// ==========================================

function validId(value) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function text(value, maxLength = 255) {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value)
    .trim()
    .slice(0, maxLength + 1);
}

function optionalText(value, maxLength = 255) {
  const result = text(value, maxLength);
  return result || null;
}

function normalizeRegistration(value) {
  return text(value, 30).toUpperCase().replace(/\s+/g, "");
}

function parsePositiveInteger(value, max = 999) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }

  const number = Number(value);

  if (!Number.isInteger(number) || number < 1 || number > max) {
    return { valid: false, value: null };
  }

  return { valid: true, value: number };
}

function parseModelYear(value) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }

  const year = Number(value);

  if (!Number.isInteger(year) || year < 1900 || year > 2100) {
    return { valid: false, value: null };
  }

  return { valid: true, value: year };
}

function parseDate(value) {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }

  const dateString = String(value).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return { valid: false, value: null };
  }

  const date = new Date(`${dateString}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateString
  ) {
    return { valid: false, value: null };
  }

  return { valid: true, value: dateString };
}

// Image is stored as "vehicles/filename.jpg"
function uploadedImage(req) {
  return req.file ? `vehicles/${req.file.filename}` : null;
}

// Delete only files inside uploads/vehicles.
function deleteVehicleImage(image) {
  if (!image) return;

  try {
    const normalized = String(image).replace(/\\/g, "/");
    const fileName = path.posix.basename(normalized);

    if (
      !fileName ||
      fileName === "." ||
      fileName === ".." ||
      !normalized.startsWith("vehicles/") ||
      normalized !== `vehicles/${fileName}`
    ) {
      return;
    }

    const filePath = path.join(vehicleUploadDir, fileName);

    fs.unlink(filePath, (error) => {
      if (error && error.code !== "ENOENT") {
        console.error("Vehicle image delete error:", error);
      }
    });
  } catch (error) {
    console.error("Vehicle image cleanup error:", error);
  }
}

function cleanUploadedImage(req) {
  const newImage = uploadedImage(req);

  if (newImage) {
    deleteVehicleImage(newImage);
  }
}

function validationError(req, res, message) {
  cleanUploadedImage(req);

  return res.status(400).json({
    success: false,
    message,
  });
}

// ==========================================
// VALIDATE VEHICLE FORM
// ==========================================

function validateVehicle(body) {
  const registration_number = normalizeRegistration(body.registration_number);

  const vehicle_name = text(body.vehicle_name, 150);

  const vehicle_type = text(body.vehicle_type || "other", 50);

  const owner_type = text(body.owner_type || "attached", 30);

  const owner_name = optionalText(body.owner_name, 150);

  const owner_phone = optionalText(body.owner_phone, 20);

  const seating = parsePositiveInteger(body.seating_capacity);

  const model = parseModelYear(body.model_year);

  const registration = parseDate(body.registration_expiry);

  const insurance = parseDate(body.insurance_expiry);

  const permit = parseDate(body.permit_expiry);

  if (!registration_number || registration_number.length > 30) {
    return {
      error: "Valid registration number is required",
    };
  }

  if (!vehicle_name || vehicle_name.length > 150) {
    return {
      error: "Vehicle name is required (max 150 characters)",
    };
  }

  if (!VEHICLE_TYPES.includes(vehicle_type)) {
    return {
      error: "Invalid vehicle type",
    };
  }

  if (!OWNER_TYPES.includes(owner_type)) {
    return {
      error: "Invalid ownership type",
    };
  }

  if (!seating.valid) {
    return {
      error: "Seating capacity must be between 1 and 999",
    };
  }

  if (!model.valid) {
    return {
      error: "Enter a valid model year",
    };
  }

  if (owner_name && owner_name.length > 150) {
    return {
      error: "Owner name cannot exceed 150 characters",
    };
  }

  if (owner_phone && !/^[6-9]\d{9}$/.test(owner_phone)) {
    return {
      error: "Enter a valid 10-digit owner phone number",
    };
  }

  if (!registration.valid || !insurance.valid || !permit.valid) {
    return {
      error: "Enter valid document expiry dates",
    };
  }

  return {
    data: {
      registration_number,
      vehicle_name,
      vehicle_type,
      seating_capacity: seating.value,
      owner_type,
      owner_name,
      owner_phone,
      model_year: model.value,
      registration_expiry: registration.value,
      insurance_expiry: insurance.value,
      permit_expiry: permit.value,
    },
  };
}

// ==========================================
// GET VEHICLE LIST
// GET /api/vehicles
// ==========================================

exports.getVehicles = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT
        id,
        registration_number,
        vehicle_name,
        vehicle_type,
        seating_capacity,
        owner_type,
        owner_name,
        owner_phone,
        model_year,
        registration_expiry,
        insurance_expiry,
        permit_expiry,
        image,
        is_active
      FROM tbl_vehicle
      WHERE is_active = 1
      ORDER BY id DESC
      `,
    );

    return res.status(200).json({
      success: true,
      vehicles: rows,
    });
  } catch (error) {
    console.error("Get Vehicles Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load vehicles",
    });
  }
};

// ==========================================
// GET SINGLE VEHICLE
// GET /api/vehicles/:id
// ==========================================

exports.getVehicleById = async (req, res) => {
  try {
    const vehicleId = validId(req.params.id);

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        id,
        registration_number,
        vehicle_name,
        vehicle_type,
        seating_capacity,
        owner_type,
        owner_name,
        owner_phone,
        model_year,
        registration_expiry,
        insurance_expiry,
        permit_expiry,
        image,
        is_active
      FROM tbl_vehicle
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
      `,
      [vehicleId],
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    return res.status(200).json({
      success: true,
      vehicle: rows[0],
    });
  } catch (error) {
    console.error("Get Vehicle Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load vehicle",
    });
  }
};

// ==========================================
// CREATE VEHICLE
// POST /api/vehicles
// ==========================================

exports.createVehicle = async (req, res) => {
  try {
    const validation = validateVehicle(req.body);

    if (validation.error) {
      return validationError(req, res, validation.error);
    }

    const data = validation.data;
    const image = uploadedImage(req);

    // Duplicate registration check
    const [existing] = await db.query(
      `
      SELECT id
      FROM tbl_vehicle
      WHERE registration_number = ?
      LIMIT 1
      `,
      [data.registration_number],
    );

    if (existing.length) {
      cleanUploadedImage(req);

      return res.status(409).json({
        success: false,
        message: "Vehicle registration number already exists",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO tbl_vehicle
      (
        registration_number,
        vehicle_name,
        vehicle_type,
        seating_capacity,
        owner_type,
        owner_name,
        owner_phone,
        model_year,
        registration_expiry,
        insurance_expiry,
        permit_expiry,
        image,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
      [
        data.registration_number,
        data.vehicle_name,
        data.vehicle_type,
        data.seating_capacity,
        data.owner_type,
        data.owner_name,
        data.owner_phone,
        data.model_year,
        data.registration_expiry,
        data.insurance_expiry,
        data.permit_expiry,
        image,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Vehicle added successfully",
      vehicleId: result.insertId,
      vehicle: {
        id: result.insertId,
        ...data,
        image,
        is_active: 1,
      },
    });
  } catch (error) {
    cleanUploadedImage(req);

    console.error("Create Vehicle Error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Vehicle registration number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add vehicle",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ==========================================
// UPDATE VEHICLE
// PUT /api/vehicles/:id
// ==========================================

exports.updateVehicle = async (req, res) => {
  try {
    const vehicleId = validId(req.params.id);

    if (!vehicleId) {
      return validationError(req, res, "Invalid vehicle ID");
    }

    const validation = validateVehicle(req.body);

    if (validation.error) {
      return validationError(req, res, validation.error);
    }

    const data = validation.data;

    // Find existing vehicle
    const [existingRows] = await db.query(
      `
      SELECT id, image
      FROM tbl_vehicle
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
      `,
      [vehicleId],
    );

    if (!existingRows.length) {
      cleanUploadedImage(req);

      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    // Check registration number uniqueness
    const [duplicates] = await db.query(
      `
      SELECT id
      FROM tbl_vehicle
      WHERE registration_number = ?
        AND id != ?
      LIMIT 1
      `,
      [data.registration_number, vehicleId],
    );

    if (duplicates.length) {
      cleanUploadedImage(req);

      return res.status(409).json({
        success: false,
        message: "Vehicle registration number already exists",
      });
    }

    const oldImage = existingRows[0].image;
    const newImage = uploadedImage(req);

    // Preserve existing image if no replacement uploaded
    const finalImage = newImage || oldImage || null;

    await db.query(
      `
      UPDATE tbl_vehicle
      SET
        registration_number = ?,
        vehicle_name = ?,
        vehicle_type = ?,
        seating_capacity = ?,
        owner_type = ?,
        owner_name = ?,
        owner_phone = ?,
        model_year = ?,
        registration_expiry = ?,
        insurance_expiry = ?,
        permit_expiry = ?,
        image = ?
      WHERE id = ?
        AND is_active = 1
      `,
      [
        data.registration_number,
        data.vehicle_name,
        data.vehicle_type,
        data.seating_capacity,
        data.owner_type,
        data.owner_name,
        data.owner_phone,
        data.model_year,
        data.registration_expiry,
        data.insurance_expiry,
        data.permit_expiry,
        finalImage,
        vehicleId,
      ],
    );

    // Remove old image only after successful DB update
    if (newImage && oldImage && newImage !== oldImage) {
      deleteVehicleImage(oldImage);
    }

    return res.status(200).json({
      success: true,
      message: "Vehicle updated successfully",
      vehicleId,
      vehicle: {
        id: vehicleId,
        ...data,
        image: finalImage,
        is_active: 1,
      },
    });
  } catch (error) {
    cleanUploadedImage(req);

    console.error("Update Vehicle Error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Vehicle registration number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update vehicle",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// ==========================================
// DEACTIVATE VEHICLE
// DELETE /api/vehicles/:id
// ==========================================

exports.deleteVehicle = async (req, res) => {
  try {
    const vehicleId = validId(req.params.id);

    if (!vehicleId) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle ID",
      });
    }

    const [rows] = await db.query(
      `
      SELECT id
      FROM tbl_vehicle
      WHERE id = ?
        AND is_active = 1
      LIMIT 1
      `,
      [vehicleId],
    );

    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    // Soft delete: keeps booking history and image
    await db.query(
      `
      UPDATE tbl_vehicle
      SET is_active = 0
      WHERE id = ?
      `,
      [vehicleId],
    );

    return res.status(200).json({
      success: true,
      message: "Vehicle deactivated successfully",
    });
  } catch (error) {
    console.error("Deactivate Vehicle Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to deactivate vehicle",
    });
  }
};
