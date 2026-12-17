/* ==========================================================================
   Blog Management API Routes (MongoDB Atlas) — The Car Castle, Goa
   Reuses existing requireAdminAPI authentication middleware.
   ========================================================================== */

const express = require("express");
const BlogPost = require("../models/BlogPost");
const { requireAdminAPI } = require("../middleware/auth");

const router = express.Router();

function cleanSlug(input) {
  return String(input || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Public: GET /api/blog (published posts only unless authenticated admin passes ?all=true)
router.get("/", async (req, res) => {
  try {
    const filter = req.query.all === "true" ? {} : { published: true };
    if (req.query.category && req.query.category !== "All") {
      filter.category = String(req.query.category);
    }
    const posts = await BlogPost.find(filter).sort({ publishedAt: -1, createdAt: -1 });
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch blog posts: " + err.message });
  }
});

// Public: GET /api/blog/:slug
router.get("/:slug", async (req, res) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, published: true });
    if (!post) return res.status(404).json({ error: "Article not found." });
    res.json({ post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: POST /api/blog
router.post("/", requireAdminAPI, async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.title || !b.content) {
      return res.status(400).json({ error: "Blog title and content are required." });
    }
    const slug = cleanSlug(b.slug || b.title);
    if (!slug) return res.status(400).json({ error: "A valid URL slug is required." });

    const existing = await BlogPost.findOne({ slug });
    if (existing) return res.status(409).json({ error: `Slug "${slug}" already exists.` });

    const published = Boolean(b.published);
    const created = await BlogPost.create({
      title: String(b.title).trim(),
      slug,
      excerpt: String(b.excerpt || "").trim(),
      content: String(b.content),
      coverImage: String(b.coverImage || "assets/images/banners/twilight-road.webp").trim(),
      imageAlt: String(b.imageAlt || "").trim(),
      category: String(b.category || "Goa Travel Guide").trim(),
      authorName: String(b.authorName || "The Car Castle Goa").trim(),
      focusKeyword: String(b.focusKeyword || "").trim(),
      secondaryKeywords: String(b.secondaryKeywords || "").trim(),
      metaTitle: String(b.metaTitle || "").trim(),
      metaDescription: String(b.metaDescription || "").trim(),
      canonicalUrl: String(b.canonicalUrl || "").trim(),
      published,
      publishedAt: published ? new Date() : null
    });
    res.status(201).json({ post: created });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: PUT /api/blog/:id
router.put("/:id", requireAdminAPI, async (req, res) => {
  try {
    const b = req.body || {};
    const post = await BlogPost.findById(req.params.id);
    if (!post) return res.status(404).json({ error: "Blog post not found." });

    if (b.title !== undefined) post.title = String(b.title).trim();
    if (b.slug !== undefined) post.slug = cleanSlug(b.slug);
    if (b.excerpt !== undefined) post.excerpt = String(b.excerpt).trim();
    if (b.content !== undefined) post.content = String(b.content);
    if (b.coverImage !== undefined) post.coverImage = String(b.coverImage).trim();
    if (b.imageAlt !== undefined) post.imageAlt = String(b.imageAlt).trim();
    if (b.category !== undefined) post.category = String(b.category).trim();
    if (b.authorName !== undefined) post.authorName = String(b.authorName).trim();
    if (b.focusKeyword !== undefined) post.focusKeyword = String(b.focusKeyword).trim();
    if (b.secondaryKeywords !== undefined) post.secondaryKeywords = String(b.secondaryKeywords).trim();
    if (b.metaTitle !== undefined) post.metaTitle = String(b.metaTitle).trim();
    if (b.metaDescription !== undefined) post.metaDescription = String(b.metaDescription).trim();
    if (b.canonicalUrl !== undefined) post.canonicalUrl = String(b.canonicalUrl).trim();
    if (b.published !== undefined) {
      post.published = Boolean(b.published);
      post.publishedAt = post.published ? post.publishedAt || new Date() : null;
    }

    await post.save();
    res.json({ post });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: DELETE /api/blog/:id
router.delete("/:id", requireAdminAPI, async (req, res) => {
  try {
    const deleted = await BlogPost.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Blog post not found." });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
