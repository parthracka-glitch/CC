/* ==========================================================================
   Settings API Routes (MongoDB Atlas) — The Car Castle, Goa
   ========================================================================== */

const express = require("express");
const bcrypt = require("bcryptjs");
const Setting = require("../models/Setting");
const AdminUser = require("../models/AdminUser");
const { requireAdminAPI } = require("../middleware/auth");

const router = express.Router();

// Public + Admin: GET /api/settings
router.get("/", async (_req, res) => {
  try {
    const doc = (await Setting.findOne({ key: "global" })) || {};
    res.json({
      settings: {
        businessName: doc.businessName || "The Car Castle",
        businessLogo: doc.businessLogo || "",
        contactPhone: doc.contactPhone || "+91 87672 86682",
        whatsappNumber: doc.whatsappNumber || "+91 87672 86682",
        email: doc.email || "info@thecarcastle.com",
        address: doc.address || "Goa, India",
        instagramUrl: doc.instagramUrl || "",
        facebookUrl: doc.facebookUrl || "",
        youtubeUrl: doc.youtubeUrl || ""
      }
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load settings: " + err.message });
  }
});

// Admin: PUT /api/settings
router.put("/", requireAdminAPI, async (req, res) => {
  try {
    const b = req.body || {};
    const update = {};
    [
      "businessName",
      "businessLogo",
      "contactPhone",
      "whatsappNumber",
      "email",
      "address",
      "instagramUrl",
      "facebookUrl",
      "youtubeUrl"
    ].forEach((k) => {
      if (b[k] !== undefined) update[k] = String(b[k]).trim();
    });

    const doc = await Setting.findOneAndUpdate(
      { key: "global" },
      { $set: update },
      { upsert: true, new: true }
    );

    if (b.adminName || b.adminEmail) {
      const adminUpdate = {};
      if (b.adminName) adminUpdate.name = String(b.adminName).trim();
      if (b.adminEmail) adminUpdate.email = String(b.adminEmail).trim().toLowerCase();
      await AdminUser.findByIdAndUpdate(req.admin.id, { $set: adminUpdate });
    }

    res.json({ ok: true, settings: doc });
  } catch (err) {
    res.status(500).json({ error: "Failed to save settings: " + err.message });
  }
});

// Admin: PUT /api/settings/password
router.put("/password", requireAdminAPI, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        error: "Current password and a new password (min 6 characters) are required."
      });
    }

    const admin = await AdminUser.findById(req.admin.id);
    if (!admin || !bcrypt.compareSync(String(currentPassword), admin.passwordHash)) {
      return res.status(401).json({ error: "Current password is incorrect." });
    }

    admin.passwordHash = bcrypt.hashSync(String(newPassword), 10);
    await admin.save();
    res.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
