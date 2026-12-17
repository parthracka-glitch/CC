/* ==========================================================================
   Unified Marketing Tracking & Attribution — The Car Castle, Goa
   Supports GTM, GA4, Google Ads, Meta Pixel + CAPI deduplication, and
   real-time attribution capture into Supabase marketing_events.
   ========================================================================== */

(function () {
  const UTM_KEY = "car_castle_utm_attribution";
  const SENT_EVENTS = new Set();

  function captureUTMs() {
    const params = new URLSearchParams(window.location.search);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];
    const found = {};
    keys.forEach((k) => {
      const v = params.get(k);
      if (v) found[k] = v.trim();
    });
    if (Object.keys(found).length > 0) {
      found.landing_page = window.location.pathname;
      try {
        sessionStorage.setItem(UTM_KEY, JSON.stringify(found));
      } catch (_) {}
      return found;
    }
    try {
      return JSON.parse(sessionStorage.getItem(UTM_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function getAttribution() {
    return captureUTMs();
  }

  function makeEventId(name) {
    return `${name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function injectScriptOnce(id, src, inlineCode = "") {
    if (document.getElementById(id)) return;
    const s = document.createElement("script");
    s.id = id;
    if (src) {
      s.async = true;
      s.src = src;
    } else {
      s.textContent = inlineCode;
    }
    document.head.appendChild(s);
  }

  async function initTracking() {
    captureUTMs();
    const sb = window.CarCastleSupabase?.getClient();
    if (!sb) return;

    let cfg = null;
    try {
      const { data } = await sb.from("tracking_settings").select("*").eq("key", "global").maybeSingle();
      cfg = data;
    } catch (_) {
      return;
    }
    if (!cfg) return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    if (cfg.gtm_id) {
      injectScriptOnce(
        "cc-gtm",
        null,
        `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.gtm_id}');`
      );
    }

    if (cfg.ga4_id) {
      injectScriptOnce("cc-ga4-src", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.ga4_id)}`);
      window.gtag("js", new Date());
      window.gtag("config", cfg.ga4_id);
      if (cfg.google_ads_id) window.gtag("config", cfg.google_ads_id);
    } else if (cfg.google_ads_id) {
      injectScriptOnce("cc-gads-src", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cfg.google_ads_id)}`);
      window.gtag("js", new Date());
      window.gtag("config", cfg.google_ads_id);
    }

    if (cfg.meta_pixel_id) {
      injectScriptOnce(
        "cc-fb-pixel",
        null,
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${cfg.meta_pixel_id}');fbq('track','PageView');`
      );
    }

    window.__CC_TRACKING_CFG = cfg;
    trackEvent("page_view", { page_url: window.location.pathname });
  }

  async function trackEvent(eventName, meta = {}, dedupeKey = "") {
    if (dedupeKey && SENT_EVENTS.has(dedupeKey)) return;
    if (dedupeKey) SENT_EVENTS.add(dedupeKey);

    const eventId = makeEventId(eventName);
    const utm = getAttribution();
    const cfg = window.__CC_TRACKING_CFG || {};

    // 1. Push to GTM dataLayer & GA4
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, event_id: eventId, ...utm, ...meta });
    if (typeof window.gtag === "function" && cfg.ga4_id) {
      window.gtag("event", eventName, { event_id: eventId, ...meta });
    }
    if (typeof window.gtag === "function" && eventName === "generate_lead" && cfg.google_ads_id && cfg.google_ads_conversion_label) {
      window.gtag("event", "conversion", {
        send_to: `${cfg.google_ads_id}/${cfg.google_ads_conversion_label}`,
        transaction_id: eventId
      });
    }

    // 2. Meta Pixel with eventID for deduplication
    if (typeof window.fbq === "function" && cfg.meta_pixel_id) {
      const fbMap = {
        view_vehicle: "ViewContent",
        whatsapp_click: "Contact",
        phone_click: "Contact",
        form_start: "InitiateCheckout",
        generate_lead: "Lead"
      };
      if (fbMap[eventName]) {
        window.fbq("track", fbMap[eventName], { content_name: meta.vehicle_id || "Goa Self-Drive" }, { eventID: eventId });
      }
    }

    // 3. Log to Supabase marketing_events
    try {
      const sb = window.CarCastleSupabase?.getClient();
      if (sb) {
        await sb.from("marketing_events").insert({
          event_id: eventId,
          event_name: eventName,
          page_url: meta.page_url || window.location.pathname,
          utm_source: utm.utm_source || "",
          utm_medium: utm.utm_medium || "",
          utm_campaign: utm.utm_campaign || "",
          utm_content: utm.utm_content || "",
          vehicle_id: String(meta.vehicle_id || ""),
          enquiry_id: String(meta.enquiry_id || "")
        });
      }
    } catch (_) {
      // Never block user interaction on analytics error
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTracking();

    // Auto-track WhatsApp & Phone clicks across the site
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href]");
      if (!link) return;
      const href = link.getAttribute("href") || "";
      if (href.includes("wa.me/")) {
        trackEvent("whatsapp_click", { page_url: window.location.pathname });
      } else if (href.startsWith("tel:")) {
        trackEvent("phone_click", { page_url: window.location.pathname });
      }
    });
  });

  window.CarCastleTracking = {
    getAttribution,
    trackEvent
  };
})();
