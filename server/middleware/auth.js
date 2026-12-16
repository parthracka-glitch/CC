/* ==========================================================================
   Admin Session Authentication Middleware — The Car Castle, Goa
   Uses HMAC-SHA256 signed HTTP-only cookies.
   ========================================================================== */

const crypto = require("crypto");

const SESSION_COOKIE = "carcastle_admin_session";
const SESSION_SECRET = process.env.SESSION_SECRET || "car-castle-goa-local-session-secret-2026";

function signToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function requireAdminAPI(req, res, next) {
  const token = req.cookies?.[SESSION_COOKIE];
  const session = verifyToken(token);
  if (!session) {
    return res.status(401).json({ error: "Unauthorized. Please log in." });
  }
  req.admin = session;
  next();
}

function requireAdminPage(req, res, next) {
  // Allow login page & static assets inside /admin/css, /admin/js
  if (
    req.path === "/login.html" ||
    req.path.startsWith("/css/") ||
    req.path.startsWith("/js/")
  ) {
    return next();
  }
  const token = req.cookies?.[SESSION_COOKIE];
  const session = verifyToken(token);
  if (!session) {
    return res.redirect("/admin/login.html");
  }
  next();
}

module.exports = {
  SESSION_COOKIE,
  signToken,
  verifyToken,
  requireAdminAPI,
  requireAdminPage
};
