/* ==========================================================================
   Dynamic SEO Metadata & Client Redirect Runtime — The Car Castle, Goa
   Applies seo_metadata overrides & seo_redirects from Supabase without
   creating duplicate meta tags or overwriting defaults unnecessarily.
   ========================================================================== */

(function () {
  const PROD_ORIGIN = "https://thecarcastle.com";
  const CORE_PATHS = new Set(["/", "/index.html", "/our-cars.html", "/blog", "/blog.html"]);

  function normalizePath(p) {
    let clean = String(p || "/").trim();
    if (!clean.startsWith("/")) clean = `/${clean}`;
    if (clean.length > 1 && clean.endsWith("/")) clean = clean.slice(0, -1);
    if (clean === "/index.html") return "/";
    if (clean === "/blog.html") return "/blog";
    return clean;
  }

  function isSafeDestination(dest, currentNormPath) {
    if (!dest) return null;
    const raw = String(dest).trim();
    if (raw.startsWith("//")) return null;
    try {
      const parsed = new URL(raw, window.location.origin);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      const isSameOrigin = parsed.origin === window.location.origin;
      const isProd = parsed.hostname === "thecarcastle.com" || parsed.hostname === "www.thecarcastle.com";
      if (!isSameOrigin && !isProd) return null;
      if (normalizePath(parsed.pathname) === currentNormPath) return null; // Prevent loop
      return isSameOrigin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : parsed.toString();
    } catch {
      return null;
    }
  }

  function setMeta(attrName, attrVal, content) {
    if (!content) return;
    let el = document.querySelector(`meta[${attrName}="${attrVal}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrVal);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  }

  function setCanonical(rawUrl) {
    if (!rawUrl) return;
    try {
      const parsed = new URL(String(rawUrl).trim());
      if (parsed.hostname !== "thecarcastle.com" && parsed.hostname !== "www.thecarcastle.com") return;
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.appendChild(link);
      }
      link.href = parsed.toString();
    } catch (_) {}
  }

  async function applyDynamicSeo() {
    const sb = window.CarCastleSupabase?.getClient();
    if (!sb) return;

    const currentNorm = normalizePath(window.location.pathname);

    // 1. Check active redirects (fallback for static Vercel hosting)
    if (!CORE_PATHS.has(currentNorm)) {
      try {
        const { data: redirs } = await sb
          .from("seo_redirects")
          .select("source_path, destination_url")
          .eq("active", true);
        const match = (redirs || []).find((r) => normalizePath(r.source_path) === currentNorm);
        if (match) {
          const safeDest = isSafeDestination(match.destination_url, currentNorm);
          if (safeDest) {
            window.location.replace(safeDest);
            return;
          }
        }
      } catch (_) {}
    }

    // 2. Apply seo_metadata overrides for current page
    try {
      const candidates = [currentNorm];
      if (currentNorm === "/") candidates.push("/index.html");
      if (currentNorm === "/blog") candidates.push("/blog.html");

      const { data: rows } = await sb
        .from("seo_metadata")
        .select("*")
        .in("target_url", candidates)
        .limit(1);

      const seo = rows?.[0];
      if (!seo) return;

      if (seo.meta_title) {
        document.title = seo.meta_title;
        setMeta("property", "og:title", seo.og_title || seo.meta_title);
        setMeta("name", "twitter:title", seo.og_title || seo.meta_title);
      }
      if (seo.meta_description) {
        setMeta("name", "description", seo.meta_description);
        setMeta("property", "og:description", seo.og_description || seo.meta_description);
        setMeta("name", "twitter:description", seo.og_description || seo.meta_description);
      }
      if (seo.og_image) {
        const fullImg = /^https?:\/\//i.test(seo.og_image)
          ? seo.og_image
          : `${PROD_ORIGIN}/${seo.og_image.replace(/^\//, "")}`;
        setMeta("property", "og:image", fullImg);
        setMeta("name", "twitter:image", fullImg);
      }
      if (seo.canonical_url) {
        setCanonical(seo.canonical_url);
      }
      if (seo.h1_override) {
        const h1 = document.querySelector("h1");
        if (h1) h1.textContent = seo.h1_override;
      }
      if (seo.robots_directive && seo.robots_directive.toLowerCase().includes("noindex")) {
        setMeta("name", "robots", seo.robots_directive);
      }
    } catch (_) {}
  }

  document.addEventListener("DOMContentLoaded", applyDynamicSeo);
})();
