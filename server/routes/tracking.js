/* ==========================================================================
   Server-Side Meta Conversions API (CAPI) Endpoint — The Car Castle, Goa
   Keeps META_CAPI_TOKEN strictly on the backend (Render env var).
   ========================================================================== */

const express = require("express");
const crypto = require("crypto");

const router = express.Router();

function sha256(val) {
  if (!val) return undefined;
  return crypto.createHash("sha256").update(String(val).trim().toLowerCase()).digest("hex");
}

router.post("/meta-capi", async (req, res) => {
  const token = process.env.META_CAPI_TOKEN;
  const pixelId = process.env.META_PIXEL_ID;
  if (!token || !pixelId) {
    return res.status(200).json({ skipped: true, reason: "META_CAPI_TOKEN or META_PIXEL_ID not configured on server." });
  }

  try {
    const b = req.body || {};
    const eventName = String(b.eventName || "Lead");
    const eventId = String(b.eventId || `srv-${Date.now()}`);
    const payload = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: eventId,
          action_source: "website",
          event_source_url: String(b.eventSourceUrl || "https://thecarcastle.com/"),
          user_data: {
            client_ip_address: req.ip,
            client_user_agent: req.headers["user-agent"] || "",
            ph: b.phone ? [sha256(String(b.phone).replace(/\D/g, ""))] : undefined,
            em: b.email ? [sha256(b.email)] : undefined
          },
          custom_data: b.customData || {}
        }
      ]
    };

    const fbRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await fbRes.json();
    res.status(fbRes.ok ? 200 : 502).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
