/* ==========================================================================
   Agency Digital Marketing Modules — The Car Castle, Goa
   Handles Role-Based Access, Audit Logs, SEO/Indexing, Keywords,
   Campaign Landing Pages, Tracking/Analytics, and Handover Docs.
   ========================================================================== */

(function () {
  const ROLE_VIEWS = {
    owner: ["dashboard", "cars", "enquiries", "blog", "seo", "keywords", "landing", "analytics", "agency", "handover", "settings"],
    marketing_agency: ["dashboard", "seo", "keywords", "landing", "analytics", "handover"],
    seo_specialist: ["dashboard", "seo", "keywords", "handover"],
    ad_specialist: ["dashboard", "landing", "analytics", "handover"],
    content_manager: ["dashboard", "cars", "blog", "handover"]
  };

  let currentRole = "owner";
  let currentUser = null;
  let seoRows = [];
  let redirectRows = [];
  let keywordRows = [];
  let landingRows = [];

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getSb() {
    return window.CarCastleSupabase?.getClient() || null;
  }

  async function logAudit(action, entityType = "", entityId = "", details = {}) {
    const sb = getSb();
    if (!sb || !currentUser) return;
    try {
      await sb.from("audit_logs").insert({
        actor_id: currentUser.id,
        actor_email: currentUser.email || "",
        actor_role: currentRole,
        action,
        entity_type: entityType,
        entity_id: String(entityId || ""),
        details
      });
    } catch (_) {}
  }

  async function initRolePermissions() {
    const sb = getSb();
    if (!sb) return;
    const { data: sessionData } = await sb.auth.getSession();
    currentUser = sessionData?.session?.user || null;
    if (!currentUser) return;

    const { data: ag } = await sb
      .from("agency_users")
      .select("role, active")
      .eq("id", currentUser.id)
      .maybeSingle();

    if (ag && ag.active === false) {
      await sb.auth.signOut();
      window.location.href = "/admin/login.html";
      return;
    }

    currentRole = ag?.role || "owner";
    const allowed = ROLE_VIEWS[currentRole] || ROLE_VIEWS.owner;

    document.querySelectorAll(".adm-nav__item[data-view]").forEach((btn) => {
      const v = btn.getAttribute("data-view");
      btn.hidden = !allowed.includes(v);
    });

    const profileName = document.getElementById("adm-profile-name");
    if (profileName) {
      profileName.textContent = `${profileName.textContent} (${currentRole.replace("_", " ")})`;
    }
  }

  // =========================================================================
  // SEO & INDEXING + REDIRECTS
  // =========================================================================
  async function loadSeoAndRedirects() {
    const sb = getSb();
    if (!sb) return;

    const [{ data: seo }, { data: redir }, { data: posts }] = await Promise.all([
      sb.from("seo_metadata").select("*").order("target_url"),
      sb.from("seo_redirects").select("*").order("created_at", { ascending: false }),
      sb.from("blog_posts").select("title, meta_title, meta_description, published")
    ]);

    seoRows = seo || [];
    redirectRows = redir || [];

    const seoTbody = document.getElementById("adm-seo-tbody");
    if (seoTbody) {
      seoTbody.innerHTML = seoRows.length
        ? seoRows
            .map(
              (r) => `
          <tr>
            <td><strong>${esc(r.page_key)}</strong><br/><code style="font-size:0.74rem;color:#64748B;">${esc(r.target_url)}</code></td>
            <td style="max-width:240px;">${esc(r.meta_title || "—")}</td>
            <td><code>${esc(r.robots_directive)}</code></td>
            <td>${r.include_in_sitemap ? "Included" : "Excluded"}</td>
            <td><span class="status-pill ${r.seo_status === "optimised" ? "status-pill--active" : "status-pill--contacted"}">${esc(r.seo_status)}</span></td>
            <td>
              <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-seo="${esc(r.id)}">Edit</button>
            </td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="6" style="text-align:center;color:#64748B;">No SEO entries yet.</td></tr>`;
    }

    const redirTbody = document.getElementById("adm-redirects-tbody");
    if (redirTbody) {
      redirTbody.innerHTML = redirectRows.length
        ? redirectRows
            .map(
              (r) => `
          <tr>
            <td><code>${esc(r.source_path)}</code></td>
            <td>${esc(r.destination_url)}</td>
            <td>${r.status_code}</td>
            <td><button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-del-redir="${esc(r.id)}">Delete</button></td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="4" style="text-align:center;color:#64748B;">No redirects configured.</td></tr>`;
    }

    // Duplicate metadata check
    const health = document.getElementById("seo-health-box");
    if (health) {
      const titles = [...seoRows.map((x) => x.meta_title), ...(posts || []).map((p) => p.meta_title)].filter(Boolean);
      const dupTitles = titles.filter((t, i) => titles.indexOf(t) !== i);
      const missingDesc = (posts || []).filter((p) => p.published && !p.meta_description).length;
      health.innerHTML = `
        <p><strong>Pages Tracked:</strong> ${seoRows.length} &bull; <strong>Published Articles:</strong> ${(posts || []).filter((p) => p.published).length}</p>
        <p style="margin-top:0.35rem;color:${dupTitles.length ? "#B91C1C" : "#16A36A"};font-weight:600;">
          ${dupTitles.length ? `Warning: ${dupTitles.length} duplicate meta title(s) detected.` : "No duplicate meta titles detected."}
          ${missingDesc ? ` (${missingDesc} published article(s) missing meta description.)` : ""}
        </p>`;
    }
  }

  // =========================================================================
  // KEYWORD RESEARCH & MAPPING
  // =========================================================================
  async function loadKeywords() {
    const sb = getSb();
    if (!sb) return;
    const { data } = await sb.from("keywords").select("*").order("updated_at", { ascending: false });
    keywordRows = data || [];

    const tbody = document.getElementById("adm-kw-tbody");
    const dupWarn = document.getElementById("kw-dup-warning");

    // Detect duplicate primary keywords on same target URL
    const primaryTargets = {};
    let dupMsgs = [];
    keywordRows.forEach((k) => {
      if (k.classification === "primary") {
        primaryTargets[k.target_url] = (primaryTargets[k.target_url] || 0) + 1;
        if (primaryTargets[k.target_url] === 2) {
          dupMsgs.push(`Multiple primary keywords mapped to ${k.target_url}`);
        }
      }
    });
    if (dupWarn) dupWarn.textContent = dupMsgs.join(" • ");

    if (tbody) {
      tbody.innerHTML = keywordRows.length
        ? keywordRows
            .map(
              (k) => `
          <tr>
            <td><strong>${esc(k.keyword)}</strong></td>
            <td>${esc(k.classification)} / ${esc(k.search_intent)}</td>
            <td>${esc(k.group_name)}</td>
            <td><code>${esc(k.target_url)}</code></td>
            <td>${k.search_volume ?? "—"} / ${k.keyword_difficulty ?? "—"} / ${k.current_ranking ?? "—"}</td>
            <td><span class="status-pill status-pill--new">${esc(k.priority)}</span></td>
            <td><button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-del-kw="${esc(k.id)}">Delete</button></td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="7" style="text-align:center;color:#64748B;">No keywords mapped yet. Add keywords or import a verified CSV.</td></tr>`;
    }
  }

  // =========================================================================
  // CAMPAIGN LANDING PAGES
  // =========================================================================
  async function loadLandingPages() {
    const sb = getSb();
    if (!sb) return;
    const { data } = await sb.from("landing_pages").select("*").order("created_at", { ascending: false });
    landingRows = data || [];
    const tbody = document.getElementById("adm-lp-tbody");
    if (tbody) {
      tbody.innerHTML = landingRows.length
        ? landingRows
            .map(
              (lp) => `
          <tr>
            <td><strong>${esc(lp.title)}</strong></td>
            <td><code>/lp/${esc(lp.slug)}</code></td>
            <td>Variant ${esc(lp.variant_label)}</td>
            <td><span class="status-pill ${lp.published ? "status-pill--active" : "status-pill--inactive"}">${lp.published ? "Published" : "Draft"}</span></td>
            <td>
              <div style="display:flex;gap:0.35rem;">
                <a href="/lp/${encodeURIComponent(lp.slug)}" target="_blank" rel="noopener" class="adm-btn adm-btn--outline adm-btn--sm">Open</a>
                <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-lp="${esc(lp.id)}">${lp.published ? "Unpublish" : "Publish"}</button>
                <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-del-lp="${esc(lp.id)}">Delete</button>
              </div>
            </td>
          </tr>`
            )
            .join("")
        : `<tr><td colspan="5" style="text-align:center;color:#64748B;">No campaign landing pages created yet.</td></tr>`;
    }
  }

  // =========================================================================
  // TRACKING & MARKETING ANALYTICS
  // =========================================================================
  async function loadTrackingAndAnalytics() {
    const sb = getSb();
    if (!sb) return;

    const [{ data: trk }, { data: evs }, { data: enqSummary }] = await Promise.all([
      sb.from("tracking_settings").select("*").eq("key", "global").maybeSingle(),
      sb.from("marketing_events").select("*").order("created_at", { ascending: false }).limit(500),
      sb.rpc("get_marketing_enquiry_summary")
    ]);

    if (trk) {
      document.getElementById("trk-gtm").value = trk.gtm_id || "";
      document.getElementById("trk-ga4").value = trk.ga4_id || "";
      document.getElementById("trk-gads").value = trk.google_ads_id || "";
      document.getElementById("trk-gads-lbl").value = trk.google_ads_conversion_label || "";
      document.getElementById("trk-gsc").value = trk.gsc_verification || "";
      document.getElementById("trk-pixel").value = trk.meta_pixel_id || "";
      const capiChk = document.getElementById("trk-capi-enabled");
      if (capiChk) capiChk.checked = Boolean(trk.capi_enabled);
      const consentChk = document.getElementById("trk-consent-required");
      if (consentChk) consentChk.checked = Boolean(trk.consent_required);
    }

    const events = evs || [];
    const summaryRows = enqSummary || [];
    const pageViews = events.filter((e) => e.event_name === "page_view").length;
    const contactClicks = events.filter((e) => e.event_name === "whatsapp_click" || e.event_name === "phone_click").length;
    const totalLeads = summaryRows.reduce((acc, r) => acc + Number(r.total_enquiries || 0), 0);
    const confirmedBookings = summaryRows.reduce((acc, r) => acc + Number(r.confirmed_count || 0), 0);

    document.getElementById("an-pageviews").textContent = pageViews;
    document.getElementById("an-wa-clicks").textContent = contactClicks;
    document.getElementById("an-leads").textContent = `${totalLeads} / ${confirmedBookings}`;

    const bySource = {};
    events.forEach((e) => {
      const key = `${e.utm_source || "direct"} / ${e.utm_campaign || "none"}`;
      bySource[key] = bySource[key] || { events: 0, enquiries: 0 };
      bySource[key].events += 1;
    });
    summaryRows.forEach((q) => {
      const key = `${q.utm_source || "direct"} / ${q.utm_campaign || "none"}`;
      bySource[key] = bySource[key] || { events: 0, enquiries: 0 };
      bySource[key].enquiries += Number(q.total_enquiries || 0);
    });

    const srcTbody = document.getElementById("an-source-tbody");
    if (srcTbody) {
      const entries = Object.entries(bySource);
      srcTbody.innerHTML = entries.length
        ? entries.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${v.events}</td><td>${v.enquiries}</td></tr>`).join("")
        : `<tr><td colspan="3" style="text-align:center;color:#64748B;">No attributed events recorded yet.</td></tr>`;
    }
  }

  // =========================================================================
  // AGENCY ACCESS & AUDIT LOGS
  // =========================================================================
  async function loadAgencyAndAudit() {
    const sb = getSb();
    if (!sb) return;
    const [{ data: users }, { data: logs }] = await Promise.all([
      sb.from("agency_users").select("*").order("created_at", { ascending: false }),
      sb.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(25)
    ]);

    const tbody = document.getElementById("adm-agency-tbody");
    if (tbody) {
      tbody.innerHTML = (users || [])
        .map(
          (u) => `
        <tr>
          <td><strong>${esc(u.name)}</strong></td>
          <td>${esc(u.email)}</td>
          <td><code>${esc(u.role)}</code></td>
          <td><span class="status-pill ${u.active ? "status-pill--active" : "status-pill--inactive"}">${u.active ? "Active" : "Disabled"}</span></td>
          <td>${u.role !== "owner" ? `<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-ag="${esc(u.id)}" data-ag-active="${u.active}">${u.active ? "Disable" : "Enable"}</button>` : "—"}</td>
        </tr>`
        )
        .join("");
    }

    const logBox = document.getElementById("adm-audit-list");
    if (logBox) {
      logBox.innerHTML = (logs || []).length
        ? logs
            .map(
              (l) => `
          <div class="adm-recent-item">
            <div><strong>${esc(l.action)}</strong> <span style="font-size:0.78rem;color:#64748B;">(${esc(l.actor_email)} &bull; ${esc(l.actor_role)})</span></div>
            <span style="font-size:0.72rem;color:#64748B;">${new Date(l.created_at).toLocaleString("en-IN")}</span>
          </div>`
            )
            .join("")
        : `<p style="color:#64748B;font-size:0.86rem;">No audit events recorded yet.</p>`;
    }
  }

  // =========================================================================
  // AGENCY HANDOVER DOCUMENTATION
  // =========================================================================
  function renderHandoverDocs() {
    const box = document.getElementById("handover-doc-body");
    if (!box) return;
    box.innerHTML = `
      <h2 class="adm-panel__title" style="margin-bottom:0.85rem;">The Car Castle Goa — Agency Technical Handover</h2>
      <div style="display:grid;gap:1rem;font-size:0.88rem;line-height:1.65;color:#334155;">
        <div><strong>Domain &amp; Hosting:</strong> Frontend on Vercel (<code>https://thecarcastle.com</code>) &bull; Express SSR/CAPI on Render &bull; Active DB/Auth/Storage on Supabase.</div>
        <div><strong>Public URLs:</strong> <code>/</code>, <code>/our-cars.html</code>, <code>/blog</code>, <code>/blog/:slug</code>, <code>/lp/:slug</code>, <code>/sitemap.xml</code>, <code>/robots.txt</code>.</div>
        <div><strong>Landing Pages Active:</strong> ${landingRows.filter((l) => l.published).map((l) => `<code>/lp/${esc(l.slug)}</code>`).join(", ") || "None published yet"}</div>
        <div><strong>Tracked Events:</strong> <code>page_view</code>, <code>view_vehicle</code>, <code>whatsapp_click</code>, <code>phone_click</code>, <code>form_start</code>, <code>generate_lead</code> (with unique <code>event_id</code> for Meta Pixel + CAPI deduplication).</div>
        <div><strong>Required Agency Accounts:</strong> Vercel, Render, Google Tag Manager, Google Analytics 4, Google Ads, Google Search Console, Meta Business Manager (Pixel + CAPI token on Render).</div>
      </div>`;
  }

  function bindAgencyEvents() {
    document.getElementById("add-seo-btn")?.addEventListener("click", async () => {
      const sb = getSb();
      const pageKey = prompt("Page key (e.g. north-goa-cars):");
      const targetUrl = prompt("Target URL path (e.g. /lp/north-goa-cars):");
      const metaTitle = prompt("Meta Title:");
      const metaDesc = prompt("Meta Description:");
      if (!sb || !pageKey || !targetUrl) return;
      await sb.from("seo_metadata").upsert({
        page_key: pageKey.trim(),
        target_url: targetUrl.trim(),
        meta_title: metaTitle || "",
        meta_description: metaDesc || "",
        canonical_url: `https://thecarcastle.com${targetUrl.trim()}`,
        seo_status: metaTitle && metaDesc ? "optimised" : "needs_review"
      });
      await logAudit("upsert_seo_metadata", "seo_metadata", pageKey);
      await loadSeoAndRedirects();
    });

    document.getElementById("adm-seo-tbody")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-edit-seo]");
      if (!btn) return;
      const row = seoRows.find((r) => r.id === btn.getAttribute("data-edit-seo"));
      if (!row) return;
      const metaTitle = prompt("Meta Title:", row.meta_title);
      if (metaTitle === null) return;
      const metaDesc = prompt("Meta Description:", row.meta_description);
      if (metaDesc === null) return;
      const robots = prompt("Robots directive (index, follow OR noindex, nofollow):", row.robots_directive);
      if (robots === null) return;
      await getSb().from("seo_metadata").update({
        meta_title: metaTitle,
        meta_description: metaDesc,
        robots_directive: robots,
        seo_status: metaTitle && metaDesc ? "optimised" : "needs_review",
        updated_at: new Date().toISOString()
      }).eq("id", row.id);
      await logAudit("update_seo_metadata", "seo_metadata", row.page_key);
      await loadSeoAndRedirects();
    });

    document.getElementById("redirect-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      let source_path = document.getElementById("redir-source").value.trim();
      const destination_url = document.getElementById("redir-dest").value.trim();
      const status_code = Number(document.getElementById("redir-code").value) || 301;
      if (!source_path.startsWith("/")) source_path = `/${source_path}`;
      if (source_path.length > 1 && source_path.endsWith("/")) source_path = source_path.slice(0, -1);

      const validDest =
        (destination_url.startsWith("/") && !destination_url.startsWith("//")) ||
        /^https:\/\/(www\.)?thecarcastle\.com(\/|$)/i.test(destination_url);
      if (!validDest) {
        alert("Destination must be a relative path (/...) or a https://thecarcastle.com URL.");
        return;
      }
      if (destination_url === source_path || destination_url === `https://thecarcastle.com${source_path}`) {
        alert("Redirect loop detected: source and destination cannot match.");
        return;
      }
      await sb.from("seo_redirects").insert({ source_path, destination_url, status_code, active: true });
      await logAudit("create_redirect", "seo_redirects", source_path);
      e.target.reset();
      await loadSeoAndRedirects();
    });

    document.getElementById("adm-redirects-tbody")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-redir]");
      if (!btn) return;
      await getSb().from("seo_redirects").delete().eq("id", btn.getAttribute("data-del-redir"));
      await loadSeoAndRedirects();
    });

    document.getElementById("add-kw-btn")?.addEventListener("click", async () => {
      const keyword = prompt("Keyword:");
      if (!keyword) return;
      const target_url = prompt("Target URL (e.g. /our-cars.html):", "/our-cars.html") || "/";
      const classification = prompt("Classification (primary or secondary):", "primary") || "primary";
      const group_name = prompt("Group Name (e.g. Self-Drive Goa):", "General") || "General";
      await getSb().from("keywords").insert({ keyword: keyword.trim(), target_url, classification, group_name });
      await logAudit("add_keyword", "keywords", keyword);
      await loadKeywords();
    });

    document.getElementById("adm-kw-tbody")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-del-kw]");
      if (!btn) return;
      await getSb().from("keywords").delete().eq("id", btn.getAttribute("data-del-kw"));
      await loadKeywords();
    });

    document.getElementById("kw-csv-export")?.addEventListener("click", () => {
      const header = "keyword,classification,search_intent,group_name,target_url,search_volume,keyword_difficulty,current_ranking,priority\n";
      const body = keywordRows
        .map((k) => `"${k.keyword}","${k.classification}","${k.search_intent}","${k.group_name}","${k.target_url}",${k.search_volume ?? ""},${k.keyword_difficulty ?? ""},${k.current_ranking ?? ""},"${k.priority}"`)
        .join("\n");
      const blob = new Blob([header + body], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "car-castle-keywords.csv";
      a.click();
    });

    document.getElementById("kw-csv-import")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const lines = text.split(/\r?\n/).slice(1).filter(Boolean);
      const rows = lines.map((line) => {
        const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
        return {
          keyword: cols[0] || "untitled",
          classification: cols[1] === "secondary" ? "secondary" : "primary",
          search_intent: cols[2] || "commercial",
          group_name: cols[3] || "Imported",
          target_url: cols[4] || "/",
          search_volume: cols[5] ? Number(cols[5]) : null,
          keyword_difficulty: cols[6] ? Number(cols[6]) : null,
          current_ranking: cols[7] ? Number(cols[7]) : null,
          priority: ["high", "medium", "low"].includes(cols[8]) ? cols[8] : "medium"
        };
      });
      if (rows.length) {
        await getSb().from("keywords").insert(rows);
        await logAudit("import_keywords_csv", "keywords", `${rows.length} rows`);
        await loadKeywords();
      }
    });

    document.getElementById("add-lp-btn")?.addEventListener("click", async () => {
      const title = prompt("Campaign Landing Page Title:");
      if (!title) return;
      const slug = (prompt("URL Slug (e.g. goa-airport-cars):", title.toLowerCase().replace(/[^a-z0-9]+/g, "-")) || "").trim();
      const hero_heading = prompt("Hero Heading:", title) || title;
      const variant_label = prompt("Variant (A or B):", "A") || "A";
      if (!slug) return;
      await getSb().from("landing_pages").insert({ title, slug, hero_heading, variant_label, published: true });
      await logAudit("create_landing_page", "landing_pages", slug);
      await loadLandingPages();
    });

    document.getElementById("adm-lp-tbody")?.addEventListener("click", async (e) => {
      const tog = e.target.closest("[data-toggle-lp]");
      if (tog) {
        const lp = landingRows.find((l) => l.id === tog.getAttribute("data-toggle-lp"));
        if (!lp) return;
        await getSb().from("landing_pages").update({ published: !lp.published }).eq("id", lp.id);
        await loadLandingPages();
        return;
      }
      const del = e.target.closest("[data-del-lp]");
      if (del && confirm("Delete this campaign landing page?")) {
        await getSb().from("landing_pages").delete().eq("id", del.getAttribute("data-del-lp"));
        await loadLandingPages();
      }
    });

    document.getElementById("tracking-settings-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("trk-save-msg");
      const { error } = await getSb().from("tracking_settings").upsert({
        key: "global",
        gtm_id: document.getElementById("trk-gtm").value.trim(),
        ga4_id: document.getElementById("trk-ga4").value.trim(),
        google_ads_id: document.getElementById("trk-gads").value.trim(),
        google_ads_conversion_label: document.getElementById("trk-gads-lbl").value.trim(),
        gsc_verification: document.getElementById("trk-gsc").value.trim(),
        meta_pixel_id: document.getElementById("trk-pixel").value.trim(),
        capi_enabled: Boolean(document.getElementById("trk-capi-enabled")?.checked),
        consent_required: Boolean(document.getElementById("trk-consent-required")?.checked),
        updated_at: new Date().toISOString()
      });
      await logAudit("update_tracking_settings", "tracking_settings", "global");
      if (msg) {
        msg.style.color = error ? "#B91C1C" : "#16A36A";
        msg.textContent = error ? error.message : "Tracking settings saved!";
      }
    });

    document.getElementById("agency-user-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await getSb().from("agency_users").upsert({
        id: document.getElementById("ag-uid").value.trim(),
        email: document.getElementById("ag-email").value.trim(),
        name: document.getElementById("ag-name").value.trim(),
        role: document.getElementById("ag-role").value,
        active: true
      });
      await logAudit("assign_agency_role", "agency_users", document.getElementById("ag-email").value.trim());
      e.target.reset();
      await loadAgencyAndAudit();
    });

    document.getElementById("adm-agency-tbody")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-toggle-ag]");
      if (!btn) return;
      const isAct = btn.getAttribute("data-ag-active") === "true";
      await getSb().from("agency_users").update({ active: !isAct }).eq("id", btn.getAttribute("data-toggle-ag"));
      await loadAgencyAndAudit();
    });

    document.getElementById("handover-export-json")?.addEventListener("click", () => {
      const report = {
        generatedAt: new Date().toISOString(),
        domain: "https://thecarcastle.com",
        sitemap: "https://thecarcastle.com/sitemap.xml",
        robots: "https://thecarcastle.com/robots.txt",
        seoPages: seoRows,
        keywords: keywordRows,
        landingPages: landingRows
      };
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "car-castle-agency-handover.json";
      a.click();
    });

    document.getElementById("handover-print-pdf")?.addEventListener("click", () => window.print());
  }

  document.addEventListener("DOMContentLoaded", async () => {
    bindAgencyEvents();
    await initRolePermissions();
    await Promise.allSettled([
      loadSeoAndRedirects(),
      loadKeywords(),
      loadLandingPages(),
      loadTrackingAndAnalytics(),
      loadAgencyAndAudit()
    ]);
    renderHandoverDocs();
  });

  window.CarCastleAudit = { log: logAudit };
})();
