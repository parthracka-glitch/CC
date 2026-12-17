/* ==========================================================================
   Dynamic Campaign Landing Page Renderer — The Car Castle, Goa
   ========================================================================== */

(function () {
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const BLOCKED_TAGS = new Set([
    "SCRIPT", "IFRAME", "OBJECT", "EMBED", "APPLET", "FRAME", "FRAMESET",
    "FORM", "INPUT", "TEXTAREA", "SELECT", "BUTTON", "LINK", "META", "BASE", "STYLE", "SVG", "MATH"
  ]);
  const ALLOWED_ATTRS = new Set(["href", "src", "alt", "title", "class", "target", "rel", "width", "height"]);

  function isSafeUrl(raw, allowContactProtocols = false) {
    if (!raw) return false;
    try {
      const parsed = new URL(String(raw).trim(), window.location.origin);
      const p = parsed.protocol.toLowerCase();
      if (p === "http:" || p === "https:") return true;
      if (allowContactProtocols && (p === "tel:" || p === "mailto:")) return true;
      return false;
    } catch {
      return false;
    }
  }

  function sanitizeLandingHtml(rawHtml) {
    if (!rawHtml) return "";
    const parser = new DOMParser();
    const doc = parser.parseFromString(String(rawHtml), "text/html");

    const walk = (node) => {
      const children = Array.from(node.children || []);
      for (const el of children) {
        if (BLOCKED_TAGS.has(el.tagName)) {
          el.remove();
          continue;
        }
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on") || !ALLOWED_ATTRS.has(name)) {
            el.removeAttribute(attr.name);
            continue;
          }
          if (name === "href" && !isSafeUrl(attr.value, true)) {
            el.removeAttribute("href");
          } else if (name === "src" && !isSafeUrl(attr.value, false)) {
            el.removeAttribute("src");
          }
        }
        if (el.tagName === "A" && el.getAttribute("target") === "_blank") {
          el.setAttribute("rel", "noopener noreferrer");
        }
        walk(el);
      }
    };

    walk(doc.body);
    return doc.body.innerHTML;
  }

  function getSlug() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("slug")) return params.get("slug");
    const m = window.location.pathname.match(/^\/lp\/([^/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : "";
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const root = document.getElementById("lp-root");
    const sb = window.CarCastleSupabase?.getClient();
    const slug = getSlug();

    if (!root || !sb || !slug) {
      if (root) root.innerHTML = `<div class="container" style="padding:4rem 1rem;text-align:center;"><h1>Page Not Found</h1><p style="margin-top:0.5rem;"><a href="/our-cars.html" style="text-decoration:underline;">Browse Our Cars</a></p></div>`;
      return;
    }

    const { data: page, error } = await sb
      .from("landing_pages")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();

    if (error || !page) {
      document.title = "404 – Campaign Not Found | The Car Castle Goa";
      root.innerHTML = `<div class="container" style="padding:4rem 1rem;text-align:center;"><h1>404 – Campaign Page Not Found</h1><p style="margin-top:0.5rem;"><a href="/our-cars.html" style="text-decoration:underline;">Explore Our Goa Fleet</a></p></div>`;
      return;
    }

    document.title = page.meta_title || `${page.title} | The Car Castle Goa`;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && page.meta_description) descMeta.setAttribute("content", page.meta_description);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", page.canonical_url || `https://thecarcastle.com/lp/${page.slug}`);

    let vehicles = [];
    if (Array.isArray(page.selected_vehicle_ids) && page.selected_vehicle_ids.length > 0) {
      const { data: vRows } = await sb
        .from("vehicles")
        .select("*")
        .in("id", page.selected_vehicle_ids)
        .eq("available", true);
      vehicles = (vRows || []).map(window.CarCastleSupabase.formatVehicleRow);
    }

    const waDigits = String(page.whatsapp_number || "918767286682").replace(/\D/g, "");
    const phoneDigits = String(page.phone_number || "918767286682").replace(/\D/g, "");
    const heroImg = /^https?:\/\//i.test(page.hero_image || "") ? page.hero_image : `/${String(page.hero_image || "assets/images/hero/hero-coastal-suv.webp").replace(/^\//, "")}`;

    root.innerHTML = `
      <section style="background:linear-gradient(120deg,#08294C 0%,#0E3764 100%);color:#FFF;padding:3.5rem 0;">
        <div class="container" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:2rem;align-items:center;">
          <div>
            <span style="display:inline-block;padding:0.25rem 0.75rem;border-radius:999px;background:rgba(213,245,47,0.18);color:#D5F52F;font-size:0.75rem;font-weight:700;margin-bottom:0.85rem;">GOA SELF-DRIVE CAMPAIGN &bull; VARIANT ${esc(page.variant_label || "A")}</span>
            <h1 style="font-family:var(--font-display);font-size:clamp(2rem,4vw,3rem);line-height:1.15;margin-bottom:0.85rem;">${esc(page.hero_heading)}</h1>
            <p style="font-size:1rem;color:rgba(255,255,255,0.85);line-height:1.6;margin-bottom:1.5rem;">${esc(page.hero_subheading)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
              <a href="https://wa.me/${waDigits}?text=${encodeURIComponent(`Hello The Car Castle Goa! Enquiring from ${page.title}`)}" target="_blank" rel="noopener" class="btn btn--lime">${esc(page.cta_text || "Book on WhatsApp")} &rarr;</a>
              <a href="tel:+${phoneDigits}" class="btn btn--outline-light">Call Us</a>
            </div>
          </div>
          <div>
            <img src="${esc(heroImg)}" alt="${esc(page.hero_heading)}" style="width:100%;border-radius:18px;max-height:320px;object-fit:cover;" />
          </div>
        </div>
      </section>

      ${page.body_html ? `<section class="container" style="padding:2.5rem 1rem;"><div style="background:#FFF;border-radius:18px;padding:2rem;line-height:1.7;">${sanitizeLandingHtml(page.body_html)}</div></section>` : ""}

      ${
        vehicles.length > 0
          ? `<section class="container" style="padding:1.5rem 1rem 3rem;">
               <h2 style="font-family:var(--font-display);font-size:1.65rem;margin-bottom:1.25rem;">Featured Cars for This Offer</h2>
               <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1.25rem;">
                 ${vehicles
                   .map(
                     (v) => `
                   <article style="background:#FFF;border-radius:16px;padding:1.1rem;border:1px solid rgba(8,41,76,0.08);box-shadow:0 8px 20px rgba(8,41,76,0.05);">
                     <img src="${esc(/^https?:\/\//i.test(v.image) ? v.image : `/${v.image.replace(/^\//, "")}`)}" alt="${esc(v.name)}" style="width:100%;height:140px;object-fit:contain;margin-bottom:0.75rem;" />
                     <h3 style="font-family:var(--font-display);font-size:1.08rem;margin-bottom:0.3rem;">${esc(v.name)}</h3>
                     <p style="font-size:0.82rem;color:#667585;margin-bottom:0.65rem;">${v.seats} Seats &bull; ${esc(v.transmission)} &bull; ${esc(v.fuelType)}</p>
                     <div style="display:flex;align-items:center;justify-content:space-between;">
                       <strong style="color:#08294C;">${esc(v.priceLabel)}</strong>
                       <a href="https://wa.me/${waDigits}?text=${encodeURIComponent(`Hello The Car Castle Goa! I want to enquire about ${v.name} (${v.priceLabel}).`)}" target="_blank" rel="noopener" class="btn btn--lime btn--sm">Enquire &rarr;</a>
                     </div>
                   </article>`
                   )
                   .join("")}
               </div>
             </section>`
          : ""
      }
    `;
  });
})();
