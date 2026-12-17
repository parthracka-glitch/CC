/* ==========================================================================
   Public Blog Listing & Single Article SEO Logic — The Car Castle, Goa
   ========================================================================== */

(function () {
  const PAGE_SIZE = 6;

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
    if (!img) return "/assets/images/banners/twilight-road.webp";
    return /^https?:\/\//i.test(img) ? img : `/${img.replace(/^\//, "")}`;
  }

  function buildPostUrl(slug) {
    return `blog-post.html?slug=${encodeURIComponent(slug)}`;
  }

  function getRequestedSlug() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("slug")) return params.get("slug");
    const match = window.location.pathname.match(/^\/blog\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  // Render rich HTML from RTE or Markdown-lite from seeded posts
  function renderArticleMarkdown(raw) {
    const str = String(raw || "").trim();
    if (/<(p|h2|h3|ul|ol|div|strong|em|a|img)\b/i.test(str)) {
      return str.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
    }
    const lines = str.split(/\r?\n/);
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

  function renderBlogCard(p) {
    const url = buildPostUrl(p.slug);
    const mins = estimateReadTime(p.content);
    return `
      <article class="blog-card">
        <a href="${url}" class="blog-card__media">
          <img src="${escapeHTML(resolveImageUrl(p.cover_image))}" alt="${escapeHTML(p.title)}" loading="lazy" onerror="this.onerror=null;this.src='/assets/images/banners/twilight-road.webp';" />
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
          <a href="${url}" class="blog-card__link">Read More &rarr;</a>
        </div>
      </article>
    `;
  }

  const PROD_ORIGIN = "https://thecarcastle.com";

  function getSafeCanonicalUrl(post) {
    const fallback = `${PROD_ORIGIN}/blog/${encodeURIComponent(post.slug)}`;
    const raw = String(post.canonical_url || "").trim();
    if (!raw) return fallback;
    try {
      const parsed = new URL(raw);
      if (parsed.hostname === "thecarcastle.com" || parsed.hostname === "www.thecarcastle.com") {
        return raw;
      }
    } catch (_) {}
    return fallback;
  }

  function setMetaTag(attrName, attrVal, content) {
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setRelLink(rel, href) {
    let el = document.querySelector(`link[rel="${rel}"]`);
    if (!href) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("link");
      el.rel = rel;
      document.head.appendChild(el);
    }
    el.href = href;
  }

  function injectSeoMetadata(post) {
    const title = post.meta_title || `${post.title} | The Car Castle Goa`;
    const desc = post.meta_description || post.excerpt || "Self-drive car rental travel guide for Goa.";
    const canonicalUrl = getSafeCanonicalUrl(post);
    const imageUrl = resolveImageUrl(post.cover_image);
    const fullImage = /^https?:\/\//i.test(imageUrl)
      ? imageUrl
      : `${PROD_ORIGIN}${imageUrl}`;

    document.title = title;

    setMetaTag("name", "description", desc);
    setMetaTag("property", "og:type", "article");
    setMetaTag("property", "og:title", title);
    setMetaTag("property", "og:description", desc);
    setMetaTag("property", "og:url", canonicalUrl);
    setMetaTag("property", "og:image", fullImage);
    if (post.published_at) setMetaTag("property", "article:published_time", post.published_at);
    if (post.updated_at) setMetaTag("property", "article:modified_time", post.updated_at);
    if (post.category) setMetaTag("property", "article:section", post.category);

    setMetaTag("name", "twitter:card", "summary_large_image");
    setMetaTag("name", "twitter:title", title);
    setMetaTag("name", "twitter:description", desc);
    setMetaTag("name", "twitter:image", fullImage);

    setRelLink("canonical", canonicalUrl);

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
            { "@type": "ListItem", position: 1, name: "Home", item: `${PROD_ORIGIN}/` },
            { "@type": "ListItem", position: 2, name: "Blog", item: `${PROD_ORIGIN}/blog` },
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

    const featuredEl = document.getElementById("blog-featured");
    const catsContainer = document.getElementById("blog-cats");
    const searchInput = document.getElementById("blog-search");
    const loadMoreWrap = document.getElementById("blog-load-more-wrap");
    const loadMoreBtn = document.getElementById("blog-load-more-btn");

    let allPosts = [];
    let activeCat = "All";
    let visibleCount = PAGE_SIZE;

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
        if (featuredEl) featuredEl.innerHTML = "";
        grid.innerHTML = `<div class="blog-empty">No blog posts found matching your filter.</div>`;
        if (loadMoreWrap) loadMoreWrap.hidden = true;
        return;
      }

      // Featured article (first matching item when on default view without search)
      const [featured, ...rest] = filtered;
      if (featuredEl && featured && !q && activeCat === "All") {
        const fUrl = buildPostUrl(featured.slug);
        const fMins = estimateReadTime(featured.content);
        featuredEl.innerHTML = `
          <article class="blog-featured">
            <a href="${fUrl}" class="blog-featured__media">
              <img src="${escapeHTML(resolveImageUrl(featured.cover_image))}" alt="${escapeHTML(featured.title)}" onerror="this.onerror=null;this.src='/assets/images/banners/twilight-road.webp';" />
            </a>
            <div class="blog-featured__body">
              <span class="blog-featured__tag">Featured Guide &bull; ${escapeHTML(featured.category)}</span>
              <div class="blog-card__meta">
                <span>${escapeHTML(formatDate(featured.published_at || featured.created_at))}</span>
                <span>&bull;</span>
                <span>${fMins} min read</span>
              </div>
              <h2 class="blog-featured__title"><a href="${fUrl}">${escapeHTML(featured.title)}</a></h2>
              <p class="blog-featured__excerpt">${escapeHTML(featured.excerpt)}</p>
              <div>
                <a href="${fUrl}" class="btn btn--lime">Read More &rarr;</a>
              </div>
            </div>
          </article>
        `;
      } else if (featuredEl) {
        featuredEl.innerHTML = "";
      }

      const gridSource = !q && activeCat === "All" ? rest : filtered;
      const visibleRows = gridSource.slice(0, visibleCount);
      grid.innerHTML = visibleRows.map(renderBlogCard).join("");

      if (loadMoreWrap) {
        loadMoreWrap.hidden = visibleRows.length >= gridSource.length;
      }

      // Pagination SEO links (rel="prev" / rel="next")
      const currentPage = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
      const hasNext = visibleRows.length < gridSource.length;
      setRelLink("prev", currentPage > 1 ? `${PROD_ORIGIN}/blog?page=${currentPage - 1}` : null);
      setRelLink("next", hasNext ? `${PROD_ORIGIN}/blog?page=${currentPage + 1}` : null);
    };

    loadMoreBtn?.addEventListener("click", () => {
      visibleCount += PAGE_SIZE;
      render();
    });

    try {
      allPosts = (await window.CarCastleSupabase?.fetchPublishedPosts()) || [];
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
          visibleCount = PAGE_SIZE;
          catsContainer.querySelectorAll(".blog-cat-btn").forEach((b) => b.classList.toggle("is-active", b === btn));
          render();
        });
      }
      searchInput?.addEventListener("input", () => {
        visibleCount = PAGE_SIZE;
        render();
      });
      render();
    } catch (err) {
      grid.innerHTML = `<div class="blog-empty">Unable to load blog posts right now.</div>`;
    }
  }

  async function initBlogArticle() {
    const container = document.getElementById("article-container");
    if (!container) return;

    const breadcrumbs = document.getElementById("article-breadcrumbs");
    const relatedSec = document.getElementById("related-section");
    const relatedGrid = document.getElementById("related-articles-grid");

    const slug = getRequestedSlug();
    if (!slug) {
      setMetaTag("name", "robots", "noindex, nofollow");
      document.title = "404 – Article Not Found | The Car Castle Goa";
      container.innerHTML = `<div class="blog-empty"><h1>404 – Article Not Found</h1><p style="margin-top:0.5rem;"><a href="/blog" style="text-decoration:underline;">Browse all Goa guides</a></p></div>`;
      return;
    }

    // Skip duplicate client render if Express SSR already hydrated this exact slug
    if (container.getAttribute("data-ssr-slug") === slug) {
      return;
    }

    try {
      const post = await window.CarCastleSupabase?.fetchPostBySlug(slug);
      if (!post) {
        setMetaTag("name", "robots", "noindex, nofollow");
        document.title = "404 – Article Not Found | The Car Castle Goa";
        container.innerHTML = `<div class="blog-empty"><h1>404 – Article Not Found</h1><p style="margin-top:0.5rem;">This article does not exist or is no longer published. <a href="/blog" style="text-decoration:underline;">Browse all Goa guides</a>.</p></div>`;
        return;
      }

      injectSeoMetadata(post);
      const mins = estimateReadTime(post.content);

      if (breadcrumbs) {
        breadcrumbs.innerHTML = `
          <a href="/index.html">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/blog.html">Blog</a>
          <span aria-hidden="true">/</span>
          <span>${escapeHTML(post.category)}</span>
          <span aria-hidden="true">/</span>
          <span style="color:#08294C;font-weight:700;">${escapeHTML(post.title)}</span>
        `;
      }

      container.innerHTML = `
        <article class="article-card">
          <img src="${escapeHTML(resolveImageUrl(post.cover_image))}" alt="${escapeHTML(post.image_alt || post.title)}" class="article-cover" onerror="this.onerror=null;this.src='/assets/images/banners/twilight-road.webp';" />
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

            <div class="article-internal-links">
              <h3>Explore Self-Drive Cars for This Trip</h3>
              <div class="article-internal-chips">
                <a href="/our-cars.html?category=hatchbacks" class="article-internal-chip">Hatchbacks in Goa</a>
                <a href="/our-cars.html?category=sedans" class="article-internal-chip">Sedans for Highway Drives</a>
                <a href="/our-cars.html?category=suvs" class="article-internal-chip">SUVs &amp; 7-Seaters</a>
                <a href="/our-cars.html?category=premium" class="article-internal-chip">Premium &amp; Luxury Cars</a>
                <a href="/index.html#goa-drives" class="article-internal-chip">Goa Iconic Spots</a>
              </div>
            </div>

            <div class="article-cta">
              <div>
                <h2 style="font-size:1.2rem;margin-bottom:0.25rem;color:#FFFFFF;">Ready to Hit the Roads of Goa?</h2>
                <p style="font-size:0.88rem;color:rgba(255,255,255,0.84);margin:0;">Book your self-drive car with transparent pricing and 24&times;7 support.</p>
              </div>
              <a href="/our-cars.html" class="btn btn--lime">Book Your Car Now &rarr;</a>
            </div>
          </div>
        </article>
      `;

      // Load Related Articles dynamically
      const allPosts = (await window.CarCastleSupabase?.fetchPublishedPosts()) || [];
      const related = allPosts
        .filter((p) => p.slug !== post.slug)
        .sort((a, b) => (a.category === post.category ? -1 : 1) - (b.category === post.category ? -1 : 1))
        .slice(0, 3);

      if (related.length > 0 && relatedSec && relatedGrid) {
        relatedGrid.innerHTML = related.map(renderBlogCard).join("");
        relatedSec.hidden = false;
      }
    } catch (err) {
      container.innerHTML = `<div class="blog-empty">Unable to load this article right now.</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initBlogListing();
    initBlogArticle();
  });
})();
