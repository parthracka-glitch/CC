/* ==========================================================================
   Enquiries API Routes (MongoDB Atlas) — The Car Castle, Goa
   ========================================================================== */

const express = require("express");
const Enquiry = require("../models/Enquiry");
const { requireAdminAPI } = require("../middleware/auth");

const router = express.Router();
const VALID_STATUSES = ["New", "Contacted", "Completed", "Confirmed", "Closed"];

function formatEnquiry(doc) {
  return {
    id: String(doc._id),
    enquiryId: doc.enquiryId,
    customerName: doc.customerName,
    phone: doc.phone,
    email: doc.email,
    preferredCar: doc.preferredCar,
    pickupDate: doc.pickupDate,
    dropoffDate: doc.dropoffDate,
    pickupLocation: doc.pickupLocation,
    dropoffLocation: doc.dropoffLocation,
    message: doc.message,
    status: doc.status,
    createdAt: doc.submittedAt
  };
}

// Public: POST /api/enquiries
router.post("/", async (req, res) => {
  try {
    const b = req.body || {};
    const customerName = String(b.customerName || "").trim();
    const phone = String(b.phone || "").trim();
    const preferredCar = String(b.preferredCar || "").trim();

    if (!customerName || phone.replace(/\D/g, "").length < 7 || !preferredCar) {
      return res.status(400).json({
        error: "Customer name, valid phone number, and preferred vehicle are required."
      });
    }

    // Prevent accidental double-click duplicate submissions within 60 seconds
    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
    const recentDup = await Enquiry.findOne({
      phone,
      preferredCar,
      pickupDate: String(b.pickupDate || ""),
      submittedAt: { $gte: sixtySecondsAgo }
    });
    if (recentDup) {
      return res.status(200).json({ enquiry: formatEnquiry(recentDup), duplicate: true });
    }

    const code = `ENQ-${Date.now().toString().slice(-6)}`;
    const created = await Enquiry.create({
      enquiryId: code,
      customerName,
      phone,
      email: String(b.email || "").trim().toLowerCase(),
      preferredCar,
      pickupDate: String(b.pickupDate || ""),
      dropoffDate: String(b.dropoffDate || ""),
      pickupLocation: String(b.pickupLocation || "Goa").trim(),
      dropoffLocation: String(b.dropoffLocation || "").trim(),
      message: String(b.message || "").trim(),
      status: "New"
    });

    res.status(201).json({ enquiry: formatEnquiry(created) });
  } catch (err) {
    res.status(500).json({ error: "Failed to save enquiry: " + err.message });
  }
});

// Admin: GET /api/enquiries
router.get("/", requireAdminAPI, async (req, res) => {
  try {
    const { search, status, vehicle, date, sort } = req.query;
    const filter = {};

    if (status && status !== "All") filter.status = status;
    if (vehicle && vehicle !== "All") {
      filter.preferredCar = { $regex: vehicle, $options: "i" };
    }
    if (date) {
      const dayStart = new Date(`${date}T00:00:00.000Z`);
      const dayEnd = new Date(`${date}T23:59:59.999Z`);
      filter.submittedAt = { $gte: dayStart, $lte: dayEnd };
    }
    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), "i");
      filter.$or = [{ customerName: rx }, { phone: rx }, { enquiryId: rx }];
    }

    const sortDir = sort === "oldest" ? 1 : -1;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const totalFiltered = await Enquiry.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));

    const docs = await Enquiry.find(filter)
      .sort({ submittedAt: sortDir })
      .skip((page - 1) * limit)
      .limit(limit);

    // Summary counts from actual MongoDB records
    const allDocs = await Enquiry.find({}).select("status submittedAt");
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const summary = {
      total: allDocs.length,
      thisMonth: allDocs.filter((d) => new Date(d.submittedAt) >= monthStart).length,
      newCount: allDocs.filter((d) => d.status === "New").length,
      contactedCount: allDocs.filter((d) => d.status === "Contacted").length,
      confirmedCount: allDocs.filter((d) => d.status === "Confirmed").length,
      closedCount: allDocs.filter((d) => d.status === "Closed").length
    };

    res.json({
      enquiries: docs.map(formatEnquiry),
      summary,
      pagination: { page, limit, totalFiltered, totalPages }
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch enquiries: " + err.message });
  }
});

// Admin: GET /api/enquiries/:id
router.get("/:id", requireAdminAPI, async (req, res) => {
  try {
    const doc = await Enquiry.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Enquiry not found." });
    res.json({ enquiry: formatEnquiry(doc) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function updateEnquiryHandler(req, res) {
  try {
    const { status } = req.body || {};
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid enquiry status." });
    }
    const updated = await Enquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ error: "Enquiry not found." });
    res.json({ enquiry: formatEnquiry(updated) });
  } catch (err) {
    res.status(500).json({ error: "Failed to update enquiry: " + err.message });
  }
}

// Admin: PUT /api/enquiries/:id & PUT /api/enquiries/:id/status
router.put("/:id", requireAdminAPI, updateEnquiryHandler);
router.put("/:id/status", requireAdminAPI, updateEnquiryHandler);

// Admin: DELETE /api/enquiries/:id
router.delete("/:id", requireAdminAPI, async (req, res) => {
  try {
    const deleted = await Enquiry.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Enquiry not found." });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete enquiry: " + err.message });
  }
});

module.exports = router;
