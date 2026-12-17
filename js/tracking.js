/* ==========================================================================
   Unified Marketing Tracking, Meta CAPI Deduplication & Consent Management
   The Car Castle, Goa
   ========================================================================== */

(function () {
  const UTM_KEY = "car_castle_utm_attribution";
  const CONSENT_KEY = "car_castle_cookie_consent";
  const SENT_EVENTS = new Set();

  const FB_EVENT_MAP = {
    view_vehicle: "ViewContent",
    whatsapp_click: "Contact",
    phone_click: "Contact",
    form_start: "InitiateCheckout",
    generate_lead: "Lead"
  };

  let trackingCfg = null;
  let scriptsLoaded = false;

  function getConsent() {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        return {
          essential: true,
          analytics: Boolean(parsed.analytics),
          marketing: Boolean(parsed.marketing),
          updatedAt: parsed.updatedAt || ""
        };
      }
    } catch (_) {}
    return null;
  }

  function saveConsent({ analytics, marketing }) {
    const state = {
      essential: true,
      analytics: Boolean(analytics),
      marketing: Boolean(marketing),
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify(state));
    } catch (_) {}

    // Handle GA4 consent withdrawal cleanly
    if (trackingCfg?.ga4_id) {
      window[`ga-disable-${trackingCfg.ga4_id}`] = !state.analytics;
    }

    if (state.analytics || state.marketing) {
      loadOptionalScripts(state);
    }
    return state;
  }

  function hasAnalyticsConsent() {
    const c = getConsent();
    if (c) return c.analytics;
    return trackingCfg ? !trackingCfg.consent_required : false;
  }

  function hasMarketingConsent() {
    const c = getConsent();
    if (c) return c.marketing;
    return trackingCfg ? !trackingCfg.consent_required : false;
  }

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

  function loadOptionalScripts(consentState) {
    if (!trackingCfg) return;
    const allowAnalytics = Boolean(consentState?.analytics);
    const allowMarketing = Boolean(consentState?.marketing);

    if (!allowAnalytics && !allowMarketing) return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

    if (allowAnalytics && trackingCfg.gtm_id) {
      injectScriptOnce(
        "cc-gtm",
        null,
        `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${trackingCfg.gtm_id}');`
      );
    }

    if (allowAnalytics && trackingCfg.ga4_id) {
      window[`ga-disable-${trackingCfg.ga4_id}`] = false;
      injectScriptOnce("cc-ga4-src", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trackingCfg.ga4_id)}`);
      window.gtag("js", new Date());
      window.gtag("config", trackingCfg.ga4_id);
      if (allowMarketing && trackingCfg.google_ads_id) {
        window.gtag("config", trackingCfg.google_ads_id);
      }
    } else if (allowMarketing && trackingCfg.google_ads_id) {
      injectScriptOnce("cc-gads-src", `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trackingCfg.google_ads_id)}`);
      window.gtag("js", new Date());
      window.gtag("config", trackingCfg.google_ads_id);
    }

    if (allowMarketing && trackingCfg.meta_pixel_id) {
      injectScriptOnce(
        "cc-fb-pixel",
        null,
        `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${trackingCfg.meta_pixel_id}');fbq('track','PageView');`
      );
    }

    scriptsLoaded = true;
  }

  function dispatchMetaCapi(fbEventName, eventId, meta = {}) {
    if (!trackingCfg?.capi_enabled || !hasMarketingConsent()) return;
    try {
      fetch("/api/tracking/meta-capi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          eventName: fbEventName,
          eventId,
          eventTime: Math.floor(Date.now() / 1000),
          eventSourceUrl: window.location.href,
          customData: {
            vehicle_id: meta.vehicle_name || meta.vehicle_id || undefined,
            category: meta.category || undefined
          }
        })
      }).catch(() => {});
    } catch (_) {}
  }

  async function trackEvent(eventName, meta = {}, dedupeKey = "") {
    if (dedupeKey && SENT_EVENTS.has(dedupeKey)) return null;
    if (dedupeKey) SENT_EVENTS.add(dedupeKey);

    const eventId = makeEventId(eventName);
    const utm = getAttribution();
    const cfg = trackingCfg || {};
    const allowAnalytics = hasAnalyticsConsent();
    const allowMarketing = hasMarketingConsent();

    // 1. GTM / GA4 (only with analytics consent)
    if (allowAnalytics) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: eventName, event_id: eventId, ...utm, ...meta });
      if (typeof window.gtag === "function" && cfg.ga4_id) {
        window.gtag("event", eventName, { event_id: eventId, ...meta });
      }
    }

    // 2. Google Ads conversion (only generate_lead with marketing consent)
    if (
      allowMarketing &&
      typeof window.gtag === "function" &&
      eventName === "generate_lead" &&
      cfg.google_ads_id &&
      cfg.google_ads_conversion_label
    ) {
      window.gtag("event", "conversion", {
        send_to: `${cfg.google_ads_id}/${cfg.google_ads_conversion_label}`,
        transaction_id: eventId
      });
    }

    // 3. Meta Pixel + Server CAPI deduplication (only with marketing consent)
    const fbEventName = FB_EVENT_MAP[eventName];
    if (allowMarketing && fbEventName) {
      if (typeof window.fbq === "function" && cfg.meta_pixel_id) {
        window.fbq(
          "track",
          fbEventName,
          { content_name: meta.vehicle_name || meta.vehicle_id || "Goa Self-Drive" },
          { eventID: eventId }
        );
      }
      dispatchMetaCapi(fbEventName, eventId, meta);
    }

    // 4. First-party attribution log to Supabase marketing_events (only with analytics consent)
    if (allowAnalytics) {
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
      } catch (_) {}
    }

    return eventId;
  }

  // =========================================================================
  // COOKIE CONSENT BANNER & PREFERENCES MODAL
  // =========================================================================
  function injectConsentUI() {
    if (document.getElementById("cc-consent-root")) return;

    const style = document.createElement("style");
    style.textContent = `
      .cc-consent-pill { position:fixed; bottom:16px; left:16px; z-index:85; background:#08294C; color:#FFF; border:1px solid rgba(255,255,255,0.2); border-radius:999px; padding:0.42rem 0.85rem; font-size:0.74rem; font-weight:600; cursor:pointer; box-shadow:0 6px 18px rgba(0,0,0,0.22); }
      .cc-consent-banner { position:fixed; bottom:16px; left:16px; right:16px; max-width:540px; z-index:95; background:#FFFFFF; color:#08294C; border:1px solid rgba(8,41,76,0.14); border-radius:16px; padding:1.15rem 1.25rem; box-shadow:0 18px 42px rgba(8,41,76,0.22); font-family:Inter,sans-serif; }
      .cc-consent-banner[hidden] { display:none; }
      .cc-consent-actions { display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.85rem; }
      .cc-cbtn { padding:0.5rem 0.95rem; border-radius:999px; font-size:0.8rem; font-weight:700; cursor:pointer; border:1px solid rgba(8,41,76,0.2); background:#FFF; color:#08294C; }
      .cc-cbtn--primary { background:#08294C; color:#FFF; border-color:#08294C; }
      .cc-cbtn--lime { background:#D5F52F; color:#08294C; border-color:#D5F52F; }
      .cc-consent-prefs { margin-top:0.85rem; padding-top:0.75rem; border-top:1px solid rgba(8,41,76,0.1); display:flex; flex-direction:column; gap:0.45rem; font-size:0.82rem; }
      .cc-consent-prefs[hidden] { display:none; }
      .cc-consent-row { display:flex; align-items:center; justify-content:space-between; gap:0.5rem; }
      @media (max-width: 640px) { .cc-consent-banner { left:10px; right:10px; bottom:10px; } .cc-consent-pill { left:10px; bottom:10px; } }
    `;
    document.head.appendChild(style);

    const root = document.createElement("div");
    root.id = "cc-consent-root";
    root.innerHTML = `
      <button type="button" class="cc-consent-pill" id="cc-reopen-consent" aria-label="Cookie Preferences">Cookies</button>
      <div class="cc-consent-banner" id="cc-consent-banner" role="dialog" aria-label="Cookie Consent" hidden>
        <strong style="font-size:0.94rem;display:block;margin-bottom:0.3rem;">Cookie &amp; Privacy Preferences</strong>
        <p style="font-size:0.82rem;color:#475569;line-height:1.5;margin:0;">
          We use essential cookies for core vehicle browsing and enquiries. Optional analytics and advertising cookies help us improve Goa travel guides and ads.
        </p>
        <div class="cc-consent-prefs" id="cc-consent-prefs" hidden>
          <label class="cc-consent-row"><span><strong>Essential</strong> (Always active)</span><input type="checkbox" checked disabled /></label>
          <label class="cc-consent-row"><span><strong>Analytics</strong> (GA4 / GTM)</span><input type="checkbox" id="cc-chk-analytics" /></label>
          <label class="cc-consent-row"><span><strong>Advertising</strong> (Google Ads / Meta)</span><input type="checkbox" id="cc-chk-marketing" /></label>
        </div>
        <div class="cc-consent-actions">
          <button type="button" class="cc-cbtn cc-cbtn--lime" id="cc-accept-all">Accept All</button>
          <button type="button" class="cc-cbtn" id="cc-reject-opt">Reject Optional</button>
          <button type="button" class="cc-cbtn cc-cbtn--primary" id="cc-custom-btn">Customise</button>
          <button type="button" class="cc-cbtn cc-cbtn--primary" id="cc-save-prefs" hidden>Save Preferences</button>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    const banner = document.getElementById("cc-consent-banner");
    const prefs = document.getElementById("cc-consent-prefs");
    const chkA = document.getElementById("cc-chk-analytics");
    const chkM = document.getElementById("cc-chk-marketing");
    const customBtn = document.getElementById("cc-custom-btn");
    const saveBtn = document.getElementById("cc-save-prefs");

    const openBanner = (showCustom = false) => {
      const curr = getConsent() || { analytics: false, marketing: false };
      chkA.checked = curr.analytics;
      chkM.checked = curr.marketing;
      prefs.hidden = !showCustom;
      saveBtn.hidden = !showCustom;
      customBtn.hidden = showCustom;
      banner.hidden = false;
    };

    document.getElementById("cc-reopen-consent").addEventListener("click", () => openBanner(true));
    customBtn.addEventListener("click", () => openBanner(true));

    document.getElementById("cc-accept-all").addEventListener("click", () => {
      saveConsent({ analytics: true, marketing: true });
      banner.hidden = true;
      trackEvent("page_view", { page_url: window.location.pathname }, "page_view:initial");
    });

    document.getElementById("cc-reject-opt").addEventListener("click", () => {
      saveConsent({ analytics: false, marketing: false });
      banner.hidden = true;
    });

    saveBtn.addEventListener("click", () => {
      const st = saveConsent({ analytics: chkA.checked, marketing: chkM.checked });
      banner.hidden = true;
      if (st.analytics || st.marketing) {
        trackEvent("page_view", { page_url: window.location.pathname }, "page_view:initial");
      }
    });

    const existing = getConsent();
    if (!existing && trackingCfg?.consent_required) {
      openBanner(false);
    }
  }

  async function initTracking() {
    captureUTMs();
    const sb = window.CarCastleSupabase?.getClient();
    if (sb) {
      try {
        const { data } = await sb.from("tracking_settings").select("*").eq("key", "global").maybeSingle();
        trackingCfg = data;
      } catch (_) {}
    }

    injectConsentUI();

    const stored = getConsent();
    if (stored) {
      loadOptionalScripts(stored);
      if (stored.analytics || stored.marketing) {
        trackEvent("page_view", { page_url: window.location.pathname }, "page_view:initial");
      }
    } else if (trackingCfg && !trackingCfg.consent_required) {
      loadOptionalScripts({ analytics: true, marketing: true });
      trackEvent("page_view", { page_url: window.location.pathname }, "page_view:initial");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTracking();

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
    getConsent,
    saveConsent,
    openConsentPreferences: () => document.getElementById("cc-reopen-consent")?.click(),
    trackEvent
  };
})();
