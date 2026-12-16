/* ==========================================================================
   Admin Auth API Routes (MongoDB Atlas) — The Car Castle, Goa
   ========================================================================== */

const express = require("express");
const bcrypt = require("bcryptjs");
const AdminUser = require("../models/AdminUser");
const { SESSION_COOKIE, signToken, requireAdminAPI } = require("../middleware/auth");

const router = express.Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password, remember } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await AdminUser.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || user.status !== "active" || !bcrypt.compareSync(String(password), user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const maxAgeMs = remember ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const token = signToken({
      id: String(user._id),
      adminId: user.adminId,
      name: user.name,
      email: user.email,
      role: user.role,
      exp: Date.now() + maxAgeMs
    });

    res.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: maxAgeMs
    });

    res.json({
      ok: true,
      admin: { id: String(user._id), adminId: user.adminId, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: "Authentication error: " + err.message });
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

router.get("/me", requireAdminAPI, async (req, res) => {
  try {
    const user = await AdminUser.findById(req.admin.id).select("adminId name email role status");
    if (!user || user.status !== "active") {
      return res.status(401).json({ error: "Session no longer valid." });
    }
    res.json({
      admin: { id: String(user._id), adminId: user.adminId, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/forgot-password", (req, res) => {
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: "Please enter your admin email." });
  }
  res.json({
    ok: true,
    message: "Password changes can be performed in Settings -> Admin Profile after signing in."
  });
});

module.exports = router;
