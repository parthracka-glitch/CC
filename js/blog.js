/* ==========================================================================
   Public Blog Listing & Single Article SEO Logic — The Car Castle, Goa
   ========================================================================== */

(function () {
  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function estimateReadTime(text) {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 180));
  }

  function resolveImageUrl(img) {
    if (!img) return "assets/images/banners/twilight-road.webp";
    return /^https?:\/\//i.test(img) ? img : img.replace(/^\//, "");
  }

  // Safe Markdown-lite renderer for blog content (headings, bold, lists, paragraphs)
  function renderArticleMarkdown(raw) {
    const lines = String(raw || "").split(/\r?\n/);
    const out = [];
    let inUl = false;
    let inOl = false;

    const formatInline = (txt) =>
      escapeHTML(txt).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

    const closeLists = () => {
      if (inUl) { out.push("</ul>"); inUl = false; }
      if (inOl) { out.push("</ol>"); inOl = false; }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        closeLists();
        continue;
      }
      if (trimmed.startsWith("### ")) {
        closeLists();
        out.push(`<h3>${formatInline(trimmed.slice(4))}</h3>`);
      } else if (trimmed.startsWith("## ")) {
        closeLists();
        out.push(`<h2>${formatInline(trimmed.slice(3))}</h2>`);
      } else if (/^[-*]\s+/.test(trimmed)) {
        if (inOl) { out.push("</ol>"); inOl = false; }
        if (!inUl) { out.push("<ul>"); inUl = true; }
        out.push(`<li>${formatInline(trimmed.replace(/^[-*]\s+/, ""))}</li>`);
      } else if (/^\d+\.\s+/.test(trimmed)) {
        if (inUl) { out.push("</ul>"); inUl = false; }
        if (!inOl) { out.push("<ol>"); inOl = true; }
        out.push(`<li>${formatInline(trimmed.replace(/^\d+\.\s+/, ""))}</li>`);
      } else {
        closeLists();
        out.push(`<p>${formatInline(trimmed)}</p>`);
      }
    }
    closeLists();
    return out.join("\n");
  }

  function injectSeoMetadata(post) {
    const title = post.meta_title || `${post.title} | The Car Castle Goa`;
    const desc = post.meta_description || post.excerpt || "Self-drive car rental travel guide for Goa.";
    const canonicalUrl = `https://thecarcastle.com/blog-post.html?slug=${encodeURIComponent(post.slug)}`;
    const imageUrl = resolveImageUrl(post.cover_image);
    const fullImage = /^https?:\/\//i.test(imageUrl)
      ? imageUrl
      : `https://thecarcastle.com/${imageUrl}`;

    document.title = title;

    const setMeta = (selector, attr, val) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement("meta");
        if (selector.includes("property=")) {
          el.setAttribute("property", selector.match(/property="([^"]+)"/)[1]);
        } else {
          el.setAttribute("name", selector.match(/name="([^"]+)"/)[1]);
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, val);
    };

    setMeta('meta[name="description"]', "content", desc);
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", desc);
    setMeta('meta[property="og:url"]', "content", canonicalUrl);
    setMeta('meta[property="og:image"]', "content", fullImage);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // Schema.org BlogPosting + BreadcrumbList JSON-LD
    const existingLd = document.getElementById("blog-jsonld");
    if (existingLd) existingLd.remove();
    const ld = document.createElement("script");
    ld.id = "blog-jsonld";
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: post.title,
          description: desc,
          image: fullImage,
          datePublished: post.published_at || post.created_at,
          dateModified: post.updated_at || post.published_at || post.created_at,
          author: { "@type": "Organization", name: post.author_name || "The Car Castle Goa" },
          publisher: { "@type": "Organization", name: "The Car Castle – Goa" },
          mainEntityOfPage: { "@type": "WebPage", "@id": canonicalUrl }
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://thecarcastle.com/" },
            { "@type": "ListItem", position: 2, name: "Blog", item: "https://thecarcastle.com/blog.html" },
            { "@type": "ListItem", position: 3, name: post.title, item: canonicalUrl }
          ]
        }
      ]
    });
    document.head.appendChild(ld);
  }

  async function initBlogListing() {
    const grid = document.getElementById("blog-grid");
    if (!grid) return;

    const catsContainer = document.getElementById("blog-cats");
    const searchInput = document.getElementById("blog-search");
    let allPosts = [];
    let activeCat = "All";

    const render = () => {
      const q = (searchInput?.value || "").trim().toLowerCase();
      const filtered = allPosts.filter((p) => {
        if (activeCat !== "All" && p.category !== activeCat) return false;
        if (q) {
          const hay = `${p.title} ${p.excerpt} ${p.category} ${(p.tags || []).join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      if (filtered.length === 0) {
        grid.innerHTML = `<div class="blog-empty">No blog posts found matching your filter.</div>`;
        return;
      }

      grid.innerHTML = filtered
        .map((p) => {
          const url = `blog-post.html?slug=${encodeURIComponent(p.slug)}`;
          const mins = estimateReadTime(p.content);
          return `
            <article class="blog-card">
              <a href="${url}" class="blog-card__media">
                <img src="${escapeHTML(resolveImageUrl(p.cover_image))}" alt="${escapeHTML(p.title)}" loading="lazy" onerror="this.onerror=null;this.src='assets/images/banners/twilight-road.webp';" />
                <span class="blog-card__badge">${escapeHTML(p.category)}</span>
              </a>
              <div class="blog-card__body">
                <div class="blog-card__meta">
                  <span>${escapeHTML(formatDate(p.published_at || p.created_at))}</span>
                  <span>&bull;</span>
                  <span>${mins} min read</span>
                </div>
                <h2 class="blog-card__title">
                  <a href="${url}">${escapeHTML(p.title)}</a>
                </h2>
                <p class="blog-card__excerpt">${escapeHTML(p.excerpt)}</p>
                <a href="${url}" class="blog-card__link">Read Guide &rarr;</a>
              </div>
            </article>
          `;
        })
        .join("");
    };

    try {
      allPosts = await window.CarCastleSupabase?.fetchPublishedPosts();
      const categories = ["All", ...new Set(allPosts.map((p) => p.category).filter(Boolean))];
      if (catsContainer) {
        catsContainer.innerHTML = categories
          .map(
            (cat) =>
              `<button type="button" class="blog-cat-btn ${cat === "All" ? "is-active" : ""}" data-blog-cat="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`
          )
          .join("");
        catsContainer.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-blog-cat]");
          if (!btn) return;
          activeCat = btn.getAttribute("data-blog-cat") || "All";
          catsContainer.querySelectorAll(".blog-cat-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
          render();
        });
      }
      searchInput?.addEventListener("input", render);
      render();
    } catch (err) {
      grid.innerHTML = `<div class="blog-empty">Unable to load blog posts right now.</div>`;
    }
  }

  async function initBlogArticle() {
    const container = document.getElementById("article-container");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");
    if (!slug) {
      container.innerHTML = `<div class="blog-empty">Article not specified. <a href="blog.html" style="text-decoration:underline;">Browse all Goa guides</a>.</div>`;
      return;
    }

    try {
      const post = await window.CarCastleSupabase?.fetchPostBySlug(slug);
      if (!post) {
        container.innerHTML = `<div class="blog-empty">Article not found or unpublished. <a href="blog.html" style="text-decoration:underline;">Browse all Goa guides</a>.</div>`;
        return;
      }

      injectSeoMetadata(post);
      const mins = estimateReadTime(post.content);

      container.innerHTML = `
        <article class="article-card">
          <img src="${escapeHTML(resolveImageUrl(post.cover_image))}" alt="${escapeHTML(post.title)}" class="article-cover" onerror="this.onerror=null;this.src='assets/images/banners/twilight-road.webp';" />
          <div class="article-body">
            <div class="article-meta">
              <span class="article-cat">${escapeHTML(post.category)}</span>
              <span>${escapeHTML(formatDate(post.published_at || post.created_at))}</span>
              <span>&bull;</span>
              <span>${mins} min read</span>
              <span>&bull;</span>
              <span>By ${escapeHTML(post.author_name || "The Car Castle Goa")}</span>
            </div>
            <h1 class="article-title">${escapeHTML(post.title)}</h1>
            <div class="article-content">
              ${renderArticleMarkdown(post.content)}
            </div>
            <div class="article-cta">
              <div>
                <h2 style="font-size:1.15rem;margin-bottom:0.2rem;">Ready to Drive Through Goa?</h2>
                <p style="font-size:0.86rem;color:rgba(255,255,255,0.82);margin:0;">Explore our well-maintained self-drive fleet across North &amp; South Goa.</p>
              </div>
              <a href="our-cars.html" class="btn btn--lime">Explore Our Cars &rarr;</a>
            </div>
          </div>
        </article>
      `;
    } catch (err) {
      container.innerHTML = `<div class="blog-empty">Unable to load this article right now.</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBlogListing();
    initBlogArticle();
  });
})();
