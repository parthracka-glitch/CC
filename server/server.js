/* ==========================================================================
   Express Application Entry Point (MongoDB Atlas) — The Car Castle, Goa
   Serves both the public website and the protected Admin Dashboard + REST API.
   ========================================================================== */

require("dotenv").config();
const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");

const { connectDB } = require("./config/db");
const { seedIfEmpty } = require("./seed");
const { requireAdminPage } = require("./middleware/auth");
const { createRateLimiter } = require("./middleware/rateLimit");

const authRoutes = require("./routes/auth");
const vehicleRoutes = require("./routes/vehicles");
const enquiryRoutes = require("./routes/enquiries");
const settingsRoutes = require("./routes/settings");
const blogRoutes = require("./routes/blog");

const app = express();
const PORT = process.env.PORT || 8123;
const ROOT_DIR = path.join(__dirname, "..");

// Security headers & CORS
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  const allowedOrigin = process.env.CORS_ORIGIN;
  if (allowedOrigin && req.headers.origin === allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: "Too many login attempts. Please wait 15 minutes."
});
const enquiryLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: "Too many enquiry submissions. Please try again shortly."
});

// API Routes
app.use("/api/admin/login", loginLimiter);
app.use("/api/auth/login", loginLimiter);
app.use("/api/admin", authRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.post("/api/enquiries", enquiryLimiter);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/blog", blogRoutes);

// Clean public blog routes (/blog and /blog/:slug)
app.get("/blog", (_req, res) => res.sendFile(path.join(ROOT_DIR, "blog.html")));
app.get("/blog/:slug", (_req, res) => res.sendFile(path.join(ROOT_DIR, "blog-post.html")));

// Protect Admin HTML routes before serving static /admin files
app.get("/admin/blog", requireAdminPage, (_req, res) =>
  res.sendFile(path.join(ROOT_DIR, "admin", "index.html"))
);
app.use("/admin", requireAdminPage, express.static(path.join(ROOT_DIR, "admin")));

// Serve public static website
app.use(express.static(ROOT_DIR));

async function startServer() {
  try {
    await connectDB();
    await seedIfEmpty();
    app.listen(PORT, () => {
      console.log(`The Car Castle server running at http://localhost:${PORT}`);
      console.log(`Admin Dashboard available at http://localhost:${PORT}/admin/`);
    });
  } catch (err) {
    console.error("FATAL: Server startup aborted because MongoDB Atlas is unavailable.");
    console.error(err.message);
    process.exit(1);
  }
}

startServer();
