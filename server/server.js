/* ==========================================================================
   Express Application Entry Point (MongoDB Atlas) — The Car Castle, Goa
   Serves both the public website and the protected Admin Dashboard + REST API.
   ========================================================================== */

require("dotenv").config();
const express = require("express");
const fs = require("fs");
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
const trackingRoutes = require("./routes/tracking");

const app = express();
const PORT = process.env.PORT || 8123;
const ROOT_DIR = path.join(__dirname, "..");

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

const ALLOWED_ORIGINS = (
  process.env.CORS_ORIGIN ||
  "https://thecarcastle.com,https://www.thecarcastle.com"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

// Security headers & explicit multi-origin CORS (no wildcard)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  const reqOrigin = req.headers.origin;
  if (reqOrigin && ALLOWED_ORIGINS.includes(reqOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", reqOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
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

// Block crawlers on /admin and /api routes
app.use(["/admin", "/api"], (_req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  next();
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
app.use("/api/tracking", trackingRoutes);

const PROD_ORIGIN = "https://thecarcastle.com";
const SUPABASE_URL = "https://scociaoahftnjodcltom.supabase.co";
const SUPABASE_KEY = "sb_publishable_H7Q72iMtJbRQVz366el3zw__KXYhsQ3";

function escHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function fetchSupabaseBlogPosts(slug = null) {
  const filter = slug
    ? `slug=eq.${encodeURIComponent(slug)}&published=eq.true`
    : "published=eq.true&order=published_at.desc";
  const res = await fetch(`${SUPABASE_URL}/rest/v1/blog_posts?${filter}&select=*`, {
    headers: { apikey: SUPABASE_KEY }
  });
  if (!res.ok) return [];
  return res.json();
}

// Dynamic Blog XML Sitemap & Main Sitemap
app.get("/blog-sitemap.xml", async (_req, res) => {
  try {
    const posts = await fetchSupabaseBlogPosts();
    const urls = (posts || [])
      .map((p) => {
        const lastmod = (p.updated_at || p.published_at || p.created_at || "").slice(0, 10);
        return `  <url>\n    <loc>${PROD_ORIGIN}/blog/${encodeURIComponent(p.slug)}</loc>${
          lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""
        }\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      })
      .join("\n");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  } catch {
    res.status(500).send("Unable to generate blog sitemap.");
  }
});

app.get("/sitemap.xml", async (_req, res) => {
  try {
    const posts = await fetchSupabaseBlogPosts();
    const staticUrls = [
      `  <url>\n    <loc>${PROD_ORIGIN}/</loc>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>`,
      `  <url>\n    <loc>${PROD_ORIGIN}/our-cars.html</loc>\n    <changefreq>weekly</changefreq>\n    <priority>0.9</priority>\n  </url>`,
      `  <url>\n    <loc>${PROD_ORIGIN}/blog</loc>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>`
    ];
    const postUrls = (posts || []).map((p) => {
      const lastmod = (p.updated_at || p.published_at || p.created_at || "").slice(0, 10);
      return `  <url>\n    <loc>${PROD_ORIGIN}/blog/${encodeURIComponent(p.slug)}</loc>${
        lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""
      }\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
    });
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...staticUrls, ...postUrls].join("\n")}\n</urlset>`);
  } catch {
    res.sendFile(path.join(ROOT_DIR, "sitemap.xml"));
  }
});

// Clean public blog & landing routes (/blog, /blog/:slug, /lp/:slug)
app.get("/lp/:slug", (_req, res) => res.sendFile(path.join(ROOT_DIR, "landing.html")));
app.get("/blog", (_req, res) => res.sendFile(path.join(ROOT_DIR, "blog.html")));
app.get("/blog/:slug", async (req, res) => {
  try {
    const posts = await fetchSupabaseBlogPosts(req.params.slug);
    const post = posts?.[0];
    const tpl = fs.readFileSync(path.join(ROOT_DIR, "blog-post.html"), "utf8");
    if (!post) {
      const notFoundHtml = tpl
        .replace(/<title>[\s\S]*?<\/title>/, "<title>404 – Article Not Found | The Car Castle Goa</title>")
        .replace(
          "</head>",
          '  <meta name="robots" content="noindex, nofollow" />\n</head>'
        )
        .replace(
          '<div id="article-container">',
          '<div id="article-container" data-ssr-slug="__404__"><div class="blog-empty"><h1>404 – Article Not Found</h1><p style="margin-top:0.5rem;">This article does not exist or is unpublished. <a href="/blog" style="text-decoration:underline;">Browse all Goa guides</a>.</p></div>'
        );
      return res.status(404).send(notFoundHtml);
    }

    const title = escHtml(post.meta_title || `${post.title} | The Car Castle Goa`);
    const desc = escHtml(post.meta_description || post.excerpt || "Self-drive car rental travel guide for Goa.");
    const canonical = `${PROD_ORIGIN}/blog/${encodeURIComponent(post.slug)}`;
    const img = /^https?:\/\//i.test(post.cover_image || "")
      ? post.cover_image
      : `${PROD_ORIGIN}/${String(post.cover_image || "assets/images/banners/twilight-road.webp").replace(/^\//, "")}`;
    const ldJson = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: post.title,
          description: post.meta_description || post.excerpt || "",
          image: img,
          datePublished: post.published_at || post.created_at,
          dateModified: post.updated_at || post.published_at || post.created_at,
          author: { "@type": "Organization", name: post.author_name || "The Car Castle Goa" },
          publisher: { "@type": "Organization", name: "The Car Castle – Goa" },
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical }
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${PROD_ORIGIN}/` },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${PROD_ORIGIN}/blog` },
            { "@type": "ListItem", position: 3, name: post.title, item: canonical }
          ]
        }
      ]
    });

    const ssrHtml = tpl
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${desc}" />`)
      .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
      .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${title}" />`)
      .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${desc}" />`)
      .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonical}" />`)
      .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${escHtml(img)}" />`)
      .replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${title}" />`)
      .replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${desc}" />`)
      .replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${escHtml(img)}" />`)
      .replace("</head>", `  <script id="blog-jsonld" type="application/ld+json">${ldJson}</script>\n</head>`)
      .replace(
        '<div id="article-container">',
        `<div id="article-container" data-ssr-slug="${escHtml(post.slug)}"><article class="article-card"><img src="${escHtml(img)}" alt="${escHtml(post.image_alt || post.title)}" class="article-cover" /><div class="article-body"><h1 class="article-title">${escHtml(post.title)}</h1><div class="article-content">${post.content}</div></div></article>`
      );

    return res.send(ssrHtml);
  } catch {
    return res.sendFile(path.join(ROOT_DIR, "blog-post.html"));
  }
});

// Protect Admin HTML routes before serving static /admin files
app.get("/admin/blog", requireAdminPage, (_req, res) =>
  res.sendFile(path.join(ROOT_DIR, "admin", "index.html"))
);
app.use("/admin", requireAdminPage, express.static(path.join(ROOT_DIR, "admin")));

// Health check for Render
app.get("/healthz", (_req, res) => {
  res.json({ ok: true, service: "the-car-castle-goa", timestamp: new Date().toISOString() });
});

// Serve public static website
app.use(express.static(ROOT_DIR));

async function startServer() {
  const mongoUrl = process.env.MONGO_URL;
  const hasMongo = Boolean(mongoUrl && !mongoUrl.includes("YOUR_ROTATED_MONGODB_ATLAS_CONNECTION_STRING"));

  if (hasMongo) {
    try {
      await connectDB();
      await seedIfEmpty();
    } catch (err) {
      console.error("FATAL: Server startup aborted because MongoDB Atlas connection failed.");
      console.error(err.message);
      process.exit(1);
    }
  } else {
    console.log("MongoDB Atlas standby mode (MONGO_URL not set); serving SSR blog, sitemaps, and Supabase-backed site.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Car Castle server listening on 0.0.0.0:${PORT}`);
  });
}

startServer();
