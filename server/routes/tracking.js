/* ==========================================================================
   Server-Side Meta Conversions API (CAPI) Endpoint — The Car Castle, Goa
   Keeps META_CAPI_TOKEN strictly on the backend (Render env var).
   ========================================================================== */

const express = require("express");
const crypto = require("crypto");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

const ALLOWED_EVENTS = new Set(["ViewContent", "Contact", "InitiateCheckout", "Lead"]);
const EVENT_ID_RE = /^[a-zA-Z0-9_-]{4,80}$/;

const capiLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 40,
  message: "Too many tracking requests. Please try again later."
});

function sha256(val) {
  if (!val) return undefined;
  return crypto.createHash("sha256").update(String(val).trim().toLowerCase()).digest("hex");
}

function validateSourceUrl(rawUrl) {
  if (!rawUrl) return "https://thecarcastle.com/";
  try {
    const parsed = new URL(String(rawUrl));
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    const host = parsed.hostname.toLowerCase();
    const isApproved =
      host === "thecarcastle.com" ||
      host === "www.thecarcastle.com" ||
      host.endsWith(".vercel.app") ||
      host === "localhost" ||
      host === "127.0.0.1";
    return isApproved ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function sanitizeCustomData(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const safe = {};
  if (typeof raw.vehicle_id === "string") safe.content_name = raw.vehicle_id.slice(0, 80);
  if (typeof raw.category === "string") safe.content_category = raw.category.slice(0, 60);
  if (typeof raw.value === "number" && Number.isFinite(raw.value) && raw.value >= 0) safe.value = raw.value;
  if (typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency)) safe.currency = raw.currency;
  return safe;
}

router.post("/meta-capi", capiLimiter, express.json({ limit: "16kb" }), async (req, res) => {
  if (Number(req.headers["content-length"] || 0) > 16384 || Buffer.byteLength(JSON.stringify(req.body || "")) > 16384) {
    return res.status(413).json({ error: "Payload too large." });
  }
  const b = req.body;
  if (!b || typeof b !== "object" || Array.isArray(b)) {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }

  const eventName = String(b.eventName || "");
  if (!ALLOWED_EVENTS.has(eventName)) {
    return res.status(400).json({ error: "Unsupported event name." });
  }

  const eventId = String(b.eventId || "");
  if (!EVENT_ID_RE.test(eventId)) {
    return res.status(400).json({ error: "Invalid or missing eventId." });
  }

  const nowSec = Math.floor(Date.now() / 1000);
  let eventTime = nowSec;
  if (b.eventTime !== undefined) {
    const parsedTime = Number(b.eventTime);
    if (!Number.isInteger(parsedTime) || parsedTime < nowSec - 7 * 86400 || parsedTime > nowSec + 300) {
      return res.status(400).json({ error: "Invalid eventTime." });
    }
    eventTime = parsedTime;
  }

  const eventSourceUrl = validateSourceUrl(b.eventSourceUrl);
  if (!eventSourceUrl) {
    return res.status(400).json({ error: "Invalid eventSourceUrl." });
  }

  const token = process.env.META_CAPI_TOKEN;
  const pixelId = process.env.META_PIXEL_ID;
  if (!token || !pixelId) {
    return res.status(200).json({ skipped: true, reason: "Meta CAPI not configured on server." });
  }

  try {
    const cleanPhone = b.phone ? String(b.phone).replace(/\D/g, "") : "";
    const cleanEmail = b.email ? String(b.email).trim() : "";

    const payload = {
      data: [
        {
          event_name: eventName,
          event_time: eventTime,
          event_id: eventId,
          action_source: "website",
          event_source_url: eventSourceUrl,
          user_data: {
            client_ip_address: req.ip,
            client_user_agent: String(req.headers["user-agent"] || "").slice(0, 256),
            ph: cleanPhone.length >= 7 ? [sha256(cleanPhone)] : undefined,
            em: cleanEmail.includes("@") ? [sha256(cleanEmail)] : undefined
          },
          custom_data: sanitizeCustomData(b.customData)
        }
      ]
    };

    const fbRes = await fetch(
      `https://graph.facebook.com/v19.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );
    const result = await fbRes.json();
    return res.status(fbRes.ok ? 200 : 502).json({ ok: fbRes.ok, events_received: result.events_received || 0 });
  } catch {
    return res.status(502).json({ error: "Meta CAPI upstream request failed." });
  }
});

module.exports = router;
