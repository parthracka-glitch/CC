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
  "https://thecarcastle.com,https://www.thecarcastle.com,https://cc-eight-lilac.vercel.app"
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

async function fetchSupabaseTable(table, query = "") {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_KEY }
  });
  if (!res.ok) return [];
  return res.json();
}

async function fetchSupabaseBlogPosts(slug = null) {
  const filter = slug
    ? `slug=eq.${encodeURIComponent(slug)}&published=eq.true`
    : "published=eq.true&order=published_at.desc";
  return fetchSupabaseTable("blog_posts", `${filter}&select=*`);
}

function normalizeRoutePath(p) {
  let clean = String(p || "/").trim();
  if (!clean.startsWith("/")) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
  return clean;
}

const CORE_PROTECTED_PATHS = new Set([
  "/", "/index.html", "/our-cars.html", "/blog", "/blog.html",
  "/sitemap.xml", "/blog-sitemap.xml", "/robots.txt", "/healthz"
]);

// Dynamic 301 / 302 SEO Redirect Manager Middleware
app.use(async (req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/") || req.path.startsWith("/admin")) {
    return next();
  }
  const reqNorm = normalizeRoutePath(req.path);
  if (CORE_PROTECTED_PATHS.has(reqNorm)) return next();

  try {
    const redirs = await fetchSupabaseTable("seo_redirects", "active=eq.true&select=source_path,destination_url,status_code");
    const match = (redirs || []).find((r) => normalizeRoutePath(r.source_path) === reqNorm);
    if (!match) return next();

    const dest = String(match.destination_url || "").trim();
    const isSafeRel = dest.startsWith("/") && !dest.startsWith("//");
    const isSafeProd = /^https:\/\/(www\.)?thecarcastle\.com(\/|$)/i.test(dest);
    if (!isSafeRel && !isSafeProd) return next();

    const destPath = isSafeRel ? normalizeRoutePath(dest.split("?")[0]) : normalizeRoutePath(new URL(dest).pathname);
    if (destPath === reqNorm) return next(); // Prevent loop

    const code = match.status_code === 302 ? 302 : 301;
    return res.redirect(code, dest);
  } catch {
    return next();
  }
});

function toCanonicalProdUrl(urlOrPath) {
  const raw = String(urlOrPath || "").trim();
  if (/^https:\/\/(www\.)?thecarcastle\.com(\/|$)/i.test(raw)) {
    return `${PROD_ORIGIN}${normalizeRoutePath(new URL(raw).pathname)}`;
  }
  return `${PROD_ORIGIN}${normalizeRoutePath(raw)}`;
}

// Dynamic Blog XML Sitemap & Main Sitemap
app.get("/blog-sitemap.xml", async (_req, res) => {
  try {
    const [posts, seoPages] = await Promise.all([
      fetchSupabaseBlogPosts(),
      fetchSupabaseTable("seo_metadata", "select=target_url,robots_directive,include_in_sitemap")
    ]);
    const excluded = new Set(
      (seoPages || [])
        .filter((s) => s.include_in_sitemap === false || String(s.robots_directive || "").toLowerCase().includes("noindex"))
        .map((s) => normalizeRoutePath(s.target_url))
    );
    const urls = (posts || [])
      .filter((p) => !excluded.has(normalizeRoutePath(`/blog/${p.slug}`)))
      .map((p) => {
        const lastmod = (p.updated_at || p.published_at || p.created_at || "").slice(0, 10);
        return `  <url>\n    <loc>${PROD_ORIGIN}/blog/${encodeURIComponent(p.slug)}</loc>${
          lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""
        }\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      })
      .join("\n");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  } catch {
    res.status(500).send("Unable to generate blog sitemap.");
  }
});

app.get("/sitemap.xml", async (_req, res) => {
  try {
    const [posts, landingPages, seoPages] = await Promise.all([
      fetchSupabaseBlogPosts(),
      fetchSupabaseTable("landing_pages", "published=eq.true&select=slug,canonical_url,updated_at"),
      fetchSupabaseTable("seo_metadata", "select=target_url,canonical_url,robots_directive,include_in_sitemap,updated_at")
    ]);

    const excludedPaths = new Set(["/blog-post.html", "/landing.html", "/blog.html", "/index.html"]);
    const seoCanonicalByPath = new Map();
    (seoPages || []).forEach((s) => {
      const normTarget = normalizeRoutePath(s.target_url);
      const isNoindex = String(s.robots_directive || "").toLowerCase().includes("noindex");
      if (isNoindex || s.include_in_sitemap === false) {
        excludedPaths.add(normTarget);
      } else if (s.canonical_url && /^https:\/\/(www\.)?thecarcastle\.com(\/|$)/i.test(s.canonical_url)) {
        seoCanonicalByPath.set(normTarget, toCanonicalProdUrl(s.canonical_url));
      }
    });

    const seen = new Set();
    const entries = [];
    const addEntry = (pathOrUrl, changefreq, priority, lastmod = "") => {
      const rawPath = String(pathOrUrl || "").startsWith("http")
        ? normalizeRoutePath(new URL(pathOrUrl).pathname)
        : normalizeRoutePath(pathOrUrl);
      if (excludedPaths.has(rawPath)) return;
      if (/^\/(admin|login)/i.test(rawPath)) return;
      const loc = seoCanonicalByPath.get(rawPath) || toCanonicalProdUrl(pathOrUrl);
      if (/\/(admin|login)/i.test(loc) || seen.has(loc)) return;
      seen.add(loc);
      entries.push(
        `  <url>\n    <loc>${escHtml(loc)}</loc>${
          lastmod ? `\n    <lastmod>${escHtml(lastmod)}</lastmod>` : ""
        }\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`
      );
    };

    addEntry("/", "weekly", "1.0");
    addEntry("/our-cars.html", "weekly", "0.9");
    addEntry("/blog", "daily", "0.85");

    (seoPages || []).forEach((s) => {
      if (s.include_in_sitemap !== true) return;
      if (String(s.robots_directive || "").toLowerCase().includes("noindex")) return;
      const p = String(s.target_url || "");
      if (!p.startsWith("/")) return;
      addEntry(p, "weekly", "0.8", (s.updated_at || "").slice(0, 10));
    });

    (posts || []).forEach((p) => {
      const lastmod = (p.updated_at || p.published_at || p.created_at || "").slice(0, 10);
      addEntry(`/blog/${encodeURIComponent(p.slug)}`, "monthly", "0.8", lastmod);
    });

    (landingPages || []).forEach((lp) => {
      const normLp = `/lp/${encodeURIComponent(lp.slug)}`;
      if (excludedPaths.has(normalizeRoutePath(normLp))) return;
      const target = lp.canonical_url && /^https:\/\/(www\.)?thecarcastle\.com(\/|$)/i.test(lp.canonical_url)
        ? lp.canonical_url
        : normLp;
      addEntry(target, "weekly", "0.75", (lp.updated_at || "").slice(0, 10));
    });

    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
    res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>`);
  } catch {
    res.sendFile(path.join(__dirname, "fallback-sitemap.xml"));
  }
});

async function sendWithSeoOverrides(res, fileName, targetUrl) {
  try {
    let html = fs.readFileSync(path.join(ROOT_DIR, fileName), "utf8");
    const rows = await fetchSupabaseTable("seo_metadata", `target_url=eq.${encodeURIComponent(targetUrl)}&select=*`);
    const seo = rows?.[0];
    if (seo) {
      if (seo.meta_title) {
        const t = escHtml(seo.meta_title);
        html = html
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`)
          .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escHtml(seo.og_title || seo.meta_title)}" />`);
      }
      if (seo.meta_description) {
        const d = escHtml(seo.meta_description);
        html = html
          .replace(/<meta[\s\S]*?name="description"[\s\S]*?content="[^"]*"[\s\S]*?\/>/, `<meta name="description" content="${d}" />`)
          .replace(/<meta[\s\S]*?property="og:description"[\s\S]*?content="[^"]*"[\s\S]*?\/>/, `<meta property="og:description" content="${escHtml(seo.og_description || seo.meta_description)}" />`);
      }
      if (seo.canonical_url && /^https:\/\/(www\.)?thecarcastle\.com/i.test(seo.canonical_url)) {
        html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${escHtml(seo.canonical_url)}" />`);
      }
    }
    return res.send(html);
  } catch {
    return res.sendFile(path.join(ROOT_DIR, fileName));
  }
}

// Clean public blog & landing routes (/blog, /blog/:slug, /lp/:slug)
app.get(["/", "/index.html"], (_req, res) => sendWithSeoOverrides(res, "index.html", "/"));
app.get("/our-cars.html", (_req, res) => sendWithSeoOverrides(res, "our-cars.html", "/our-cars.html"));
app.get("/lp/:slug", async (req, res) => {
  try {
    const pages = await fetchSupabaseTable(
      "landing_pages",
      `slug=eq.${encodeURIComponent(req.params.slug)}&published=eq.true&select=*`
    );
    const page = pages?.[0];
    const tpl = fs.readFileSync(path.join(ROOT_DIR, "landing.html"), "utf8");
    if (!page) {
      const notFoundHtml = tpl
        .replace(/<title>[\s\S]*?<\/title>/, "<title>404 – Campaign Not Found | The Car Castle Goa</title>")
        .replace("</head>", '  <meta name="robots" content="noindex, nofollow" />\n</head>');
      return res.status(404).send(notFoundHtml);
    }

    const title = escHtml(page.meta_title || `${page.title} | The Car Castle Goa`);
    const desc = escHtml(page.meta_description || page.hero_subheading || "Self-drive car rental offer in Goa.");
    const canonical = escHtml(page.canonical_url || `${PROD_ORIGIN}/lp/${encodeURIComponent(page.slug)}`);
    const img = /^https?:\/\//i.test(page.hero_image || "")
      ? page.hero_image
      : `${PROD_ORIGIN}/${String(page.hero_image || "assets/images/hero/hero-coastal-suv.webp").replace(/^\//, "")}`;

    const ssrHtml = tpl
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
      .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${desc}" />`)
      .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${canonical}" />`)
      .replace(
        "</head>",
        `  <meta property="og:type" content="website" />\n  <meta property="og:title" content="${title}" />\n  <meta property="og:description" content="${desc}" />\n  <meta property="og:url" content="${canonical}" />\n  <meta property="og:image" content="${escHtml(img)}" />\n</head>`
      );

    return res.send(ssrHtml);
  } catch {
    return res.sendFile(path.join(ROOT_DIR, "landing.html"));
  }
});
app.get("/blog", (_req, res) => sendWithSeoOverrides(res, "blog.html", "/blog"));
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
