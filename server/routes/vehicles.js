/* ==========================================================================
   Vehicles & Image Upload API Routes (MongoDB Atlas) — The Car Castle, Goa
   ========================================================================== */

const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const Vehicle = require("../models/Vehicle");
const { requireAdminAPI } = require("../middleware/auth");

const router = express.Router();

const UPLOAD_DIR = path.join(__dirname, "..", "..", "assets", "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || ".webp").toLowerCase();
    const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".webp", ".svg"];
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, allowed.includes(ext));
  }
});

const CATEGORY_LABELS = {
  hatchbacks: "Hatchbacks",
  sedans: "Sedans",
  suvs: "SUVs",
  premium: "Premium Cars"
};

function formatVehicle(doc) {
  return {
    id: String(doc._id),
    vehicleId: doc.vehicleId,
    slug: doc.slug,
    name: doc.name,
    brand: doc.brand,
    model: doc.model,
    year: doc.year,
    registrationNumber: doc.registrationNumber,
    category: doc.category,
    categoryLabel: doc.categoryLabel,
    transmission: doc.transmission,
    fuelType: doc.fuelType,
    seats: doc.seats,
    luggage: doc.luggage,
    dailyPrice: doc.dailyPrice,
    weekendPrice: doc.weekendPrice,
    pricePerDay: doc.dailyPrice,
    priceLabel: `From ₹${Number(doc.dailyPrice).toLocaleString("en-IN")}/day`,
    image: doc.image,
    gallery: doc.gallery || [],
    description: doc.description,
    features: doc.features,
    available: Boolean(doc.available),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

// Public: GET /api/vehicles
router.get("/", async (req, res) => {
  try {
    const filter = {};
    if (req.query.available === "true") filter.available = true;
    if (req.query.category && req.query.category !== "all") {
      filter.category = String(req.query.category).toLowerCase();
    }
    const docs = await Vehicle.find(filter).sort({ createdAt: 1 });
    res.json({ vehicles: docs.map(formatVehicle) });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch vehicles: " + err.message });
  }
});

// Public: GET /api/vehicles/:id
router.get("/:id", async (req, res) => {
  try {
    const param = req.params.id;
    const query = param.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: param }
      : { $or: [{ slug: param }, { vehicleId: param }] };
    const doc = await Vehicle.findOne(query);
    if (!doc) return res.status(404).json({ error: "Vehicle not found." });
    res.json({ vehicle: formatVehicle(doc) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: POST /api/vehicles/upload
router.post("/upload", requireAdminAPI, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Valid image file (.jpg, .png, .webp) is required." });
  }
  res.json({ path: `assets/uploads/${req.file.filename}` });
});

// Admin: POST /api/vehicles
router.post("/", requireAdminAPI, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.name || !b.dailyPrice || !b.category) {
      return res.status(400).json({ error: "Vehicle name, category, and daily price are required." });
    }

    const dailyPrice = Number(b.dailyPrice);
    if (!Number.isFinite(dailyPrice) || dailyPrice <= 0) {
      return res.status(400).json({ error: "Daily price must be a positive number." });
    }

    const cleanName = String(b.name).trim();
    const cleanReg = String(b.registrationNumber || "").trim();
    const dupQuery = cleanReg
      ? { $or: [{ name: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }, { registrationNumber: new RegExp(`^${cleanReg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") }] }
      : { name: new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };

    const duplicate = await Vehicle.findOne(dupQuery);
    if (duplicate) {
      return res.status(409).json({
        error: `A vehicle named "${duplicate.name}"${cleanReg ? " or with this registration number" : ""} already exists.`
      });
    }

    const category = String(b.category).toLowerCase();
    const categoryLabel = CATEGORY_LABELS[category] || b.categoryLabel || "SUVs";
    const baseSlug = String(b.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const suffix = Date.now().toString(36).slice(-4);

    const created = await Vehicle.create({
      vehicleId: `VEH-${Date.now().toString().slice(-5)}`,
      slug: `${baseSlug}-${suffix}`,
      name: String(b.name).trim(),
      brand: String(b.brand || "").trim(),
      model: String(b.model || "").trim(),
      year: Number(b.year) || 2024,
      registrationNumber: String(b.registrationNumber || "").trim(),
      category,
      categoryLabel,
      transmission: String(b.transmission || "Manual / Auto"),
      fuelType: String(b.fuelType || "Petrol"),
      seats: Number(b.seats) || 5,
      luggage: Number(b.luggage) || 2,
      dailyPrice,
      weekendPrice: b.weekendPrice ? Number(b.weekendPrice) : null,
      image: String(b.image || "assets/images/cars/suv.webp"),
      gallery: Array.isArray(b.gallery) ? b.gallery : [],
      description: String(b.description || "").trim(),
      features: String(b.features || "").trim(),
      available: b.available === false ? false : true
    });

    res.status(201).json({ vehicle: formatVehicle(created) });
  } catch (err) {
    res.status(500).json({ error: "Failed to add vehicle: " + err.message });
  }
});

// Admin: PUT /api/vehicles/:id
router.put("/:id", requireAdminAPI, async (req, res) => {
  try {
    const doc = await Vehicle.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Vehicle not found." });

    const b = req.body || {};
    if (b.name !== undefined) doc.name = String(b.name).trim();
    if (b.brand !== undefined) doc.brand = String(b.brand).trim();
    if (b.model !== undefined) doc.model = String(b.model).trim();
    if (b.year !== undefined) doc.year = Number(b.year);
    if (b.registrationNumber !== undefined) doc.registrationNumber = String(b.registrationNumber).trim();
    if (b.category !== undefined) {
      doc.category = String(b.category).toLowerCase();
      doc.categoryLabel = CATEGORY_LABELS[doc.category] || doc.categoryLabel;
    }
    if (b.transmission !== undefined) doc.transmission = String(b.transmission);
    if (b.fuelType !== undefined) doc.fuelType = String(b.fuelType);
    if (b.seats !== undefined) doc.seats = Number(b.seats);
    if (b.luggage !== undefined) doc.luggage = Number(b.luggage);
    if (b.dailyPrice !== undefined) doc.dailyPrice = Number(b.dailyPrice);
    if (b.weekendPrice !== undefined) doc.weekendPrice = b.weekendPrice ? Number(b.weekendPrice) : null;
    if (b.image !== undefined) doc.image = String(b.image);
    if (b.gallery !== undefined && Array.isArray(b.gallery)) doc.gallery = b.gallery;
    if (b.description !== undefined) doc.description = String(b.description).trim();
    if (b.features !== undefined) doc.features = String(b.features).trim();
    if (b.available !== undefined) doc.available = Boolean(b.available);

    await doc.save();
    res.json({ vehicle: formatVehicle(doc) });
  } catch (err) {
    res.status(500).json({ error: "Failed to update vehicle: " + err.message });
  }
});

// Admin: DELETE /api/vehicles/:id
router.delete("/:id", requireAdminAPI, async (req, res) => {
  try {
    const deleted = await Vehicle.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Vehicle not found." });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete vehicle: " + err.message });
  }
});

module.exports = router;
