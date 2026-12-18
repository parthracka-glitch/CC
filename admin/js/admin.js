/* ==========================================================================
   Owner Admin Panel Logic (Supabase Connected) — The Car Castle, Goa
   ========================================================================== */

(function () {
  const CATEGORY_LABELS = {
    hatchbacks: "Hatchbacks",
    sedans: "Sedans",
    suvs: "SUVs",
    premium: "Premium Cars"
  };

  const ROLE_VIEWS = {
    owner: ["dashboard", "cars", "enquiries", "blog", "seo", "keywords", "landing", "analytics", "agency", "handover", "settings"],
    marketing_agency: ["dashboard", "seo", "keywords", "landing", "analytics", "handover"],
    seo_specialist: ["dashboard", "seo", "keywords", "handover"],
    ad_specialist: ["dashboard", "landing", "analytics", "handover"],
    content_manager: ["dashboard", "cars", "blog", "handover"]
  };

  let resolveAuthCtx;
  window.CarCastleAuthContext = new Promise((resolve) => {
    resolveAuthCtx = resolve;
  });

  let currentAdmin = null;
  let currentAllowedViews = [];
  let allVehicles = [];
  let allEnquiries = [];
  let activeEnquiryStatusFilter = "All";
  let currentEnquiryPage = 1;
  let totalEnquiryPages = 1;
  const ENQUIRIES_PER_PAGE = 15;

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function statusBadgeHTML(status) {
    const cls = String(status || "New").toLowerCase();
    return `<span class="status-pill status-pill--${cls}">${escapeHTML(status)}</span>`;
  }

  function formatDisplayDate(isoOrTs) {
    if (!isoOrTs) return "—";
    const d = new Date(
      String(isoOrTs).includes("T") || String(isoOrTs).includes(" ")
        ? String(isoOrTs).replace(" ", "T")
        : `${isoOrTs}T00:00:00`
    );
    if (Number.isNaN(d.getTime())) return String(isoOrTs);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function showGlobalStatus(msg, isError = false) {
    const el = document.getElementById("adm-global-status");
    if (!el) return;
    el.style.color = isError ? "#B91C1C" : "#16A36A";
    el.textContent = msg;
    if (msg) {
      setTimeout(() => {
        if (el.textContent === msg) el.textContent = "";
      }, 4500);
    }
  }

  function getSb() {
    return window.CarCastleSupabase?.getClient() || null;
  }

  function switchView(viewName) {
    if (!currentAllowedViews.includes(viewName)) return;
    ["dashboard", "cars", "enquiries", "blog", "seo", "keywords", "landing", "analytics", "agency", "handover", "settings"].forEach((v) => {
      const sec = document.getElementById(`view-${v}`);
      if (sec) sec.hidden = v !== viewName;
    });
    document.querySelectorAll(".adm-nav__item[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === viewName);
    });
    document.getElementById("adm-sidebar")?.classList.remove("is-open");
  }

  function applyRoleVisibility(allowedViews) {
    document.querySelectorAll(".adm-nav__item[data-view]").forEach((btn) => {
      btn.hidden = !allowedViews.includes(btn.getAttribute("data-view"));
    });
    document.querySelectorAll("[data-jump-view]").forEach((el) => {
      el.hidden = !allowedViews.includes(el.getAttribute("data-jump-view"));
    });
    document.querySelectorAll("[data-role-widget]").forEach((el) => {
      el.hidden = !allowedViews.includes(el.getAttribute("data-role-widget"));
    });
    if (!allowedViews.includes("cars")) {
      document.querySelectorAll("[data-open-add-car]").forEach((el) => {
        el.hidden = true;
      });
    }
  }

  function renderAccessDenied(message) {
    const shell = document.getElementById("adm-shell");
    if (shell) shell.hidden = true;
    if (document.getElementById("adm-access-denied")) return;
    const card = document.createElement("main");
    card.id = "adm-access-denied";
    card.className = "login-body";
    card.innerHTML = `
      <div class="login-card" role="alert" style="text-align:center;">
        <img src="/assets/images/logo.png" alt="The Car Castle" style="height:56px;width:auto;margin:0 auto 1rem;" />
        <h1 style="font-family:var(--adm-display);font-size:1.4rem;color:#0B3154;margin-bottom:0.5rem;">Access Denied</h1>
        <p style="color:#B91C1C;font-size:0.92rem;line-height:1.55;margin-bottom:1.25rem;">${escapeHTML(message)}</p>
        <a href="/admin/login.html" class="adm-btn adm-btn--primary" style="display:inline-flex;justify-content:center;text-decoration:none;">Return to Login &rarr;</a>
      </div>
    `;
    document.body.appendChild(card);
  }

  async function loadVehicles() {
    const sb = getSb();
    const grid = document.getElementById("adm-cars-grid");
    if (grid) {
      grid.innerHTML = `<div class="adm-panel" style="grid-column:1/-1;text-align:center;color:#64748B;">Loading cars from Supabase...</div>`;
    }
    if (!sb) throw new Error("Supabase client not initialized.");

    const { data, error } = await sb
      .from("vehicles")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw error;

    allVehicles = (data || []).map(window.CarCastleSupabase.formatVehicleRow);

    document.getElementById("stat-total-cars").textContent = allVehicles.length;
    document.getElementById("stat-active-cars").textContent = allVehicles.filter((v) => v.available).length;

    renderDashboardRecentCars();
    renderAdminCarsGrid();

    const vehicleSelect = document.getElementById("enq-filter-vehicle");
    if (vehicleSelect) {
      vehicleSelect.innerHTML = [
        '<option value="All">All Vehicles</option>',
        ...allVehicles.map((v) => `<option value="${escapeHTML(v.name)}">${escapeHTML(v.name)}</option>`)
      ].join("");
    }
  }

  function renderDashboardRecentCars() {
    const container = document.getElementById("dash-recent-cars");
    if (!container) return;
    const recent = [...allVehicles]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);

    if (recent.length === 0) {
      container.innerHTML = `
        <div class="adm-empty-state">
          <span class="adm-empty-state__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 13l1.5-4.5A2 2 0 0 1 8.4 7h7.2a2 2 0 0 1 1.9 1.5L19 13" />
              <rect x="3" y="13" width="18" height="5" rx="2" />
              <circle cx="7" cy="18" r="1.5" />
              <circle cx="17" cy="18" r="1.5" />
            </svg>
          </span>
          <p class="adm-empty-state__title">No cars added yet</p>
          <p class="adm-empty-state__text">No cars added yet. Start by adding your first vehicle.</p>
          <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-open-add-car style="margin-top:0.35rem;">+ Add Your First Car</button>
        </div>`;
      return;
    }

    container.innerHTML = recent
      .map((v) => {
        const imgSrc = /^https?:\/\//i.test(v.image) ? v.image : `/${v.image.replace(/^\//, "")}`;
        return `
      <div class="adm-mini-car">
        <img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(v.name)}" onerror="this.onerror=null;this.src='/assets/images/cars/suv.webp';" />
        <div class="adm-mini-car__top">
          <strong class="adm-mini-car__name">${escapeHTML(v.name)}</strong>
          <span class="status-pill ${v.available ? "status-pill--active" : "status-pill--inactive"}">${v.available ? "Active" : "Inactive"}</span>
        </div>
        <div class="adm-mini-car__bottom">
          <span class="adm-mini-car__price">₹${Number(v.dailyPrice).toLocaleString("en-IN")} / day</span>
          <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-car="${escapeHTML(v.id)}">Edit</button>
        </div>
      </div>`;
      })
      .join("");
  }

  function renderAdminCarsGrid() {
    const grid = document.getElementById("adm-cars-grid");
    if (!grid) return;

    const search = (document.getElementById("car-search")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("car-filter-cat")?.value || "all";
    const avail = document.getElementById("car-filter-avail")?.value || "all";
    const sort = document.getElementById("car-sort")?.value || "default";

    let list = allVehicles.filter((v) => {
      if (cat !== "all" && v.category !== cat) return false;
      if (avail === "available" && !v.available) return false;
      if (avail === "unavailable" && v.available) return false;
      if (search) {
        const hay = `${v.name} ${v.brand} ${v.model} ${v.registrationNumber}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (sort === "price-asc") list = [...list].sort((a, b) => a.dailyPrice - b.dailyPrice);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.dailyPrice - a.dailyPrice);
    if (sort === "name-asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));

    if (list.length === 0) {
      grid.innerHTML =
        allVehicles.length === 0
          ? `<div class="adm-empty-state" style="grid-column:1/-1;">
               <p class="adm-empty-state__title">No cars added yet</p>
               <p class="adm-empty-state__text">Start by adding your first self-drive vehicle to the fleet.</p>
               <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-open-add-car>+ Add Your First Car</button>
             </div>`
          : `<div class="adm-panel" style="grid-column:1/-1;text-align:center;color:#64748B;">No cars match your filters.</div>`;
      return;
    }

    grid.innerHTML = list
      .map((v) => {
        const imgSrc = /^https?:\/\//i.test(v.image) ? v.image : `/${v.image.replace(/^\//, "")}`;
        return `
      <article class="adm-car-card">
        <div class="adm-car-card__media">
          <img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(v.name)}" onerror="this.onerror=null;this.src='/assets/images/cars/suv.webp';" />
          <span class="status-pill ${v.available ? "status-pill--active" : "status-pill--inactive"}" style="position:absolute;top:10px;right:10px;">
            ${v.available ? "Active" : "Inactive"}
          </span>
        </div>
        <div class="adm-car-card__body">
          <h3 style="font-family:var(--adm-display);font-size:1.02rem;font-weight:800;color:#0B3154;">${escapeHTML(v.name)}</h3>
          <p class="adm-car-card__meta">${escapeHTML(v.brand)} ${escapeHTML(v.model)} &bull; ${escapeHTML(v.categoryLabel)}</p>
          <p class="adm-car-card__meta">${escapeHTML(v.transmission)} &bull; ${escapeHTML(v.fuelType)} &bull; ${v.seats} Seats</p>
          <p style="font-weight:800;color:#168BCB;font-size:1rem;">₹${Number(v.dailyPrice).toLocaleString("en-IN")} / day</p>
          <div class="adm-car-card__actions">
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-car="${escapeHTML(v.id)}">Edit</button>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-car="${escapeHTML(v.id)}">
              ${v.available ? "Deactivate" : "Activate"}
            </button>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-car="${escapeHTML(v.id)}">Delete</button>
          </div>
        </div>
      </article>`;
      })
      .join("");
  }

  function formatEnquiryRow(row) {
    return {
      id: row.id,
      enquiryId: row.enquiry_code,
      customerName: row.customer_name,
      phone: row.phone,
      email: row.email || "",
      preferredCar: row.preferred_car,
      pickupDate: row.pickup_date || "",
      dropoffDate: row.dropoff_date || "",
      pickupLocation: row.pickup_location || "Goa",
      message: row.message || "",
      status: row.status || "New",
      createdAt: row.created_at
    };
  }

  async function loadEnquiries() {
    const sb = getSb();
    const tbody = document.getElementById("all-enquiries-tbody");
    if (tbody) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:1.5rem;">Loading enquiries...</td></tr>`;
    }
    if (!sb) throw new Error("Supabase client not initialized.");

    const sortOrder = document.getElementById("enq-sort")?.value || "newest";
    const { data, error } = await sb
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: sortOrder === "oldest" });
    if (error) throw error;

    const rawList = (data || []).map(formatEnquiryRow);

    // Summary counts from full dataset
    const totalCount = rawList.length;
    const newCount = rawList.filter((e) => e.status === "New").length;
    const contactedCount = rawList.filter((e) => e.status === "Contacted").length;
    const completedCount = rawList.filter((e) => e.status === "Completed").length;

    document.getElementById("stat-total-enquiries").textContent = totalCount;
    document.getElementById("cnt-all").textContent = totalCount;
    document.getElementById("cnt-new").textContent = newCount;
    document.getElementById("cnt-contacted").textContent = contactedCount;
    document.getElementById("cnt-completed").textContent = completedCount;

    const newBadge = document.getElementById("sidebar-new-badge");
    if (newBadge) {
      newBadge.textContent = newCount;
      newBadge.hidden = !newCount;
    }

    // Recent Enquiries on Dashboard (always latest 5 regardless of filters)
    const latestFive = [...rawList]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 5);
    renderDashboardRecentEnquiries(latestFive);

    // Apply filters for Enquiries table
    const search = (document.getElementById("enq-search")?.value || "").trim().toLowerCase();
    const vehicle = document.getElementById("enq-filter-vehicle")?.value || "All";
    const dropdownStatus = document.getElementById("enq-filter-status")?.value || "All";
    const status = activeEnquiryStatusFilter !== "All" ? activeEnquiryStatusFilter : dropdownStatus;
    const date = document.getElementById("enq-filter-date")?.value || "";

    allEnquiries = rawList.filter((e) => {
      if (status !== "All" && e.status !== status) return false;
      if (vehicle !== "All" && e.preferredCar !== vehicle) return false;
      if (date && !String(e.createdAt || "").startsWith(date)) return false;
      if (search) {
        const hay = `${e.customerName} ${e.phone} ${e.enquiryId} ${e.preferredCar} ${e.message}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    totalEnquiryPages = Math.max(1, Math.ceil(allEnquiries.length / ENQUIRIES_PER_PAGE));
    if (currentEnquiryPage > totalEnquiryPages) currentEnquiryPage = totalEnquiryPages;
    const startIdx = (currentEnquiryPage - 1) * ENQUIRIES_PER_PAGE;
    const pageRows = allEnquiries.slice(startIdx, startIdx + ENQUIRIES_PER_PAGE);

    const pageInfo = document.getElementById("enq-page-info");
    if (pageInfo) pageInfo.textContent = `Page ${currentEnquiryPage} of ${totalEnquiryPages}`;
    document.getElementById("enq-prev-page").disabled = currentEnquiryPage <= 1;
    document.getElementById("enq-next-page").disabled = currentEnquiryPage >= totalEnquiryPages;

    renderAllEnquiriesTable(pageRows);
  }

  function renderDashboardRecentEnquiries(rows) {
    const list = document.getElementById("dash-recent-enquiries");
    if (!list) return;
    if (rows.length === 0) {
      list.innerHTML = `
        <div class="adm-empty-state">
          <span class="adm-empty-state__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
            </svg>
          </span>
          <p class="adm-empty-state__title">No enquiries received yet</p>
          <p class="adm-empty-state__text">Customer booking and WhatsApp enquiries from the public website will appear here.</p>
        </div>`;
      return;
    }

    list.innerHTML = rows
      .map((e) => {
        const cleanPhone = String(e.phone || "").replace(/\D/g, "");
        const waDigits = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const waMsg = encodeURIComponent(
          `Hello ${e.customerName}, thank you for enquiring with The Car Castle Goa regarding ${e.preferredCar}.`
        );
        return `
      <div class="adm-recent-item">
        <div class="adm-recent-item__main">
          <span class="adm-recent-item__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </span>
          <div style="min-width:0;">
            <strong class="adm-recent-item__name">${escapeHTML(e.customerName)}</strong>
            <span class="adm-recent-item__meta">${escapeHTML(e.phone || "—")}</span>
            <span class="adm-recent-item__meta">${escapeHTML(e.preferredCar || "General Enquiry")}</span>
          </div>
        </div>
        <div class="adm-recent-item__actions">
          <span class="adm-recent-item__date">${formatDisplayDate(e.createdAt)}</span>
          <a href="https://wa.me/${waDigits}?text=${waMsg}" target="_blank" rel="noopener" class="adm-btn adm-btn--success adm-btn--sm">WhatsApp</a>
        </div>
      </div>`;
      })
      .join("");
  }

  function renderAllEnquiriesTable(rows) {
    const tbody = document.getElementById("all-enquiries-tbody");
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:1.5rem;">No enquiries found.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map((e) => {
        const cleanPhone = String(e.phone || "").replace(/\D/g, "");
        const waDigits = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const waMsg = encodeURIComponent(
          `Hello ${e.customerName}, thank you for enquiring with The Car Castle Goa regarding ${e.preferredCar}.`
        );

        return `
        <tr>
          <td><strong>${escapeHTML(e.customerName)}</strong></td>
          <td>${escapeHTML(e.phone)}</td>
          <td>${escapeHTML(e.preferredCar)}</td>
          <td style="max-width:220px;">${escapeHTML(e.message || `${e.pickupDate || ""} ${e.pickupLocation || ""}`)}</td>
          <td>${formatDisplayDate(e.createdAt)}</td>
          <td>${statusBadgeHTML(e.status)}</td>
          <td>
            <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
              <a href="https://wa.me/${waDigits}?text=${waMsg}" target="_blank" rel="noopener" class="adm-btn adm-btn--success adm-btn--sm">WhatsApp</a>
              <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-mark-status="Contacted" data-enq-id="${escapeHTML(e.id)}">Contacted</button>
              <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-mark-status="Completed" data-enq-id="${escapeHTML(e.id)}">Completed</button>
              <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-enquiry="${escapeHTML(e.id)}">Delete</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function openCarModal(car = null) {
    const modal = document.getElementById("car-modal");
    if (!modal) return;
    document.getElementById("car-modal-title").textContent = car ? `Edit ${car.name}` : "Add New Car";
    document.getElementById("car-id").value = car ? car.id : "";
    document.getElementById("car-name").value = car ? car.name : "";
    document.getElementById("car-brand").value = car ? car.brand : "";
    document.getElementById("car-model").value = car ? car.model : "";
    document.getElementById("car-category").value = car ? car.category : "suvs";
    document.getElementById("car-transmission").value = car ? car.transmission : "Manual / Auto";
    document.getElementById("car-fuel").value = car ? car.fuelType : "Petrol";
    document.getElementById("car-seats").value = car ? car.seats : 5;
    document.getElementById("car-luggage").value = car ? car.luggage : 2;
    document.getElementById("car-price").value = car ? car.dailyPrice : "";
    document.getElementById("car-available").value = car ? String(car.available) : "true";
    const mainImg = car ? car.image : "assets/images/cars/suv.webp";
    document.getElementById("car-image").value = mainImg;
    document.getElementById("car-main-preview").src = /^https?:\/\//i.test(mainImg)
      ? mainImg
      : `/${mainImg.replace(/^\//, "")}`;
    document.getElementById("car-desc").value = car ? car.description : "";
    modal.classList.add("is-open");
  }

  let allBlogPosts = [];
  const DEFAULT_BLOG_CATEGORIES = ["Goa Travel Guide", "Road Trips", "Rental Tips", "Fleet & Cars"];
  let blogCategories = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem("car_castle_blog_categories") || "[]");
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (_) {}
    return [...DEFAULT_BLOG_CATEGORIES];
  })();

  function saveBlogCategories() {
    try {
      localStorage.setItem("car_castle_blog_categories", JSON.stringify(blogCategories));
    } catch (_) {}
  }

  function renderBlogCategories() {
    const chips = document.getElementById("blog-cat-chips");
    const catSelect = document.getElementById("blog-category");
    const filterSelect = document.getElementById("blog-admin-cat-filter");
    const allCats = [...new Set([...blogCategories, ...allBlogPosts.map((p) => p.category).filter(Boolean)])];

    if (chips) {
      chips.innerHTML = allCats
        .map(
          (c) =>
            `<span class="adm-cat-chip">${escapeHTML(c)}${
              allCats.length > 1
                ? `<button type="button" data-remove-blog-cat="${escapeHTML(c)}" aria-label="Remove ${escapeHTML(c)}">&times;</button>`
                : ""
            }</span>`
        )
        .join("");
    }
    if (catSelect) {
      const prev = catSelect.value;
      catSelect.innerHTML = allCats.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
      if (prev && allCats.includes(prev)) catSelect.value = prev;
    }
    if (filterSelect) {
      const prevF = filterSelect.value || "all";
      filterSelect.innerHTML = [
        '<option value="all">All Categories</option>',
        ...allCats.map((c) => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`)
      ].join("");
      filterSelect.value = prevF;
    }
  }

  function markdownToHtmlIfNeeded(raw) {
    const str = String(raw || "").trim();
    if (!str) return "<p></p>";
    if (/<[a-z][\s\S]*>/i.test(str)) return str;
    return str
      .split(/\r?\n\r?\n/)
      .map((block) => {
        const b = block.trim();
        if (b.startsWith("### ")) return `<h3>${escapeHTML(b.slice(4))}</h3>`;
        if (b.startsWith("## ")) return `<h2>${escapeHTML(b.slice(3))}</h2>`;
        return `<p>${escapeHTML(b).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\n/g, "<br/>")}</p>`;
      })
      .join("");
  }

  async function loadBlogPosts() {
    const sb = getSb();
    const tbody = document.getElementById("adm-blog-tbody");
    if (!sb || !tbody) return;
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748B;padding:1.5rem;">Loading blog posts...</td></tr>`;
    const { data, error } = await sb
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    allBlogPosts = data || [];
    renderBlogCategories();
    renderBlogTable();
  }

  function renderBlogTable() {
    const tbody = document.getElementById("adm-blog-tbody");
    if (!tbody) return;
    const q = (document.getElementById("blog-admin-search")?.value || "").trim().toLowerCase();
    const catFilter = document.getElementById("blog-admin-cat-filter")?.value || "all";
    const filter = document.getElementById("blog-admin-filter")?.value || "all";

    const rows = allBlogPosts.filter((p) => {
      if (catFilter !== "all" && p.category !== catFilter) return false;
      if (filter === "published" && !p.published) return false;
      if (filter === "draft" && p.published) return false;
      if (q) {
        const hay = `${p.title} ${p.slug} ${p.category} ${p.focus_keyword || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748B;padding:1.5rem;">No blog posts found. Click "+ New Blog Post" to create one.</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (p) => `
      <tr>
        <td><strong>${escapeHTML(p.title)}</strong></td>
        <td>${escapeHTML(p.category)}</td>
        <td><code style="font-size:0.76rem;color:#64748B;">${escapeHTML(p.slug)}</code></td>
        <td>${formatDisplayDate(p.published_at || p.created_at)}</td>
        <td><span class="status-pill ${p.published ? "status-pill--active" : "status-pill--inactive"}">${p.published ? "Published" : "Draft"}</span></td>
        <td>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
            <a href="/blog-post.html?slug=${encodeURIComponent(p.slug)}" target="_blank" rel="noopener" class="adm-btn adm-btn--outline adm-btn--sm">View</a>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-blog="${escapeHTML(p.id)}">Edit</button>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-blog="${escapeHTML(p.id)}">${p.published ? "Unpublish" : "Publish"}</button>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-blog="${escapeHTML(p.id)}">Delete</button>
          </div>
        </td>
      </tr>`
      )
      .join("");
  }

  function openBlogModal(post = null) {
    const modal = document.getElementById("blog-modal");
    if (!modal) return;
    renderBlogCategories();
    document.getElementById("blog-modal-title").textContent = post ? `Edit: ${post.title}` : "New Blog Post";
    document.getElementById("blog-id").value = post ? post.id : "";
    document.getElementById("blog-title").value = post ? post.title : "";
    document.getElementById("blog-slug").value = post ? post.slug : "";
    if (post?.category) document.getElementById("blog-category").value = post.category;
    document.getElementById("blog-author").value = post ? (post.author_name || "The Car Castle Goa") : "The Car Castle Goa";
    document.getElementById("blog-published").value = post ? String(Boolean(post.published)) : "true";
    document.getElementById("blog-cover").value = post ? post.cover_image : "assets/images/banners/twilight-road.webp";
    document.getElementById("blog-image-alt").value = post ? (post.image_alt || "") : "";
    document.getElementById("blog-excerpt").value = post ? post.excerpt : "";
    document.getElementById("blog-rte-editor").innerHTML = post ? markdownToHtmlIfNeeded(post.content) : "<p></p>";
    document.getElementById("blog-focus-keyword").value = post ? (post.focus_keyword || "") : "";
    document.getElementById("blog-secondary-keywords").value = post ? (post.secondary_keywords || "") : "";
    document.getElementById("blog-meta-title").value = post ? post.meta_title : "";
    document.getElementById("blog-meta-desc").value = post ? post.meta_description : "";
    document.getElementById("blog-canonical-url").value = post ? (post.canonical_url || "") : "";
    modal.classList.add("is-open");
  }

  async function loadSettings() {
    const sb = getSb();
    if (!sb) return;
    const { data: s } = await sb.from("settings").select("*").eq("key", "global").maybeSingle();
    if (s) {
      document.getElementById("set-business-name").value = s.business_name || "";
      document.getElementById("set-contact-phone").value = s.contact_phone || "";
      document.getElementById("set-whatsapp").value = s.whatsapp_number || "";
      document.getElementById("set-email").value = s.email || "";
      document.getElementById("set-address").value = s.address || "";
    }
    if (currentAdmin) {
      document.getElementById("set-admin-name").value = currentAdmin.user_metadata?.name || "Owner";
      document.getElementById("set-admin-email").value = currentAdmin.email || "";
    }
  }

  function bindUIEvents() {
    document.getElementById("adm-current-date").textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    document.addEventListener("click", (e) => {
      const navBtn = e.target.closest("[data-view]");
      if (navBtn) {
        switchView(navBtn.getAttribute("data-view"));
        return;
      }
      const jump = e.target.closest("[data-jump-view]");
      if (jump) {
        const dd = document.getElementById("adm-profile-dropdown");
        if (dd) dd.hidden = true;
        switchView(jump.getAttribute("data-jump-view"));
      }
      if (e.target.closest("[data-open-add-car]") && currentAllowedViews.includes("cars")) {
        openCarModal(null);
      }
      const dashEdit = e.target.closest("#dash-recent-cars [data-edit-car]");
      if (dashEdit && currentAllowedViews.includes("cars")) {
        const car = allVehicles.find((v) => String(v.id) === String(dashEdit.getAttribute("data-edit-car")));
        if (car) openCarModal(car);
      }
    });

    document.getElementById("adm-menu-btn")?.addEventListener("click", () => {
      document.getElementById("adm-sidebar")?.classList.toggle("is-open");
    });

    document.getElementById("adm-profile-btn")?.addEventListener("click", () => {
      const dd = document.getElementById("adm-profile-dropdown");
      if (dd) dd.hidden = !dd.hidden;
    });

    const doLogout = async () => {
      const sb = getSb();
      if (sb) await sb.auth.signOut();
      window.location.href = "/admin/login.html";
    };
    document.getElementById("adm-logout-btn")?.addEventListener("click", doLogout);
    document.getElementById("adm-dropdown-logout")?.addEventListener("click", doLogout);

    // Enquiries Actions
    document.addEventListener("click", async (e) => {
      const sb = getSb();
      const statusBtn = e.target.closest("[data-mark-status]");
      if (statusBtn && sb) {
        const id = statusBtn.getAttribute("data-enq-id");
        const status = statusBtn.getAttribute("data-mark-status");
        try {
          const { error } = await sb.from("enquiries").update({ status }).eq("id", id);
          if (error) throw error;
          showGlobalStatus(`Enquiry marked as ${status}.`);
          await loadEnquiries();
        } catch (err) {
          showGlobalStatus(err.message, true);
        }
        return;
      }

      const delBtn = e.target.closest("[data-delete-enquiry]");
      if (delBtn && sb) {
        if (!confirm("Delete this WhatsApp enquiry?")) return;
        try {
          const { error } = await sb.from("enquiries").delete().eq("id", delBtn.getAttribute("data-delete-enquiry"));
          if (error) throw error;
          showGlobalStatus("Enquiry deleted.");
          await loadEnquiries();
        } catch (err) {
          showGlobalStatus(err.message, true);
        }
      }
    });

    document.getElementById("refresh-enquiries-btn")?.addEventListener("click", () => loadEnquiries().catch((err) => showGlobalStatus(err.message, true)));
    document.getElementById("enq-prev-page")?.addEventListener("click", () => {
      if (currentEnquiryPage > 1) { currentEnquiryPage -= 1; loadEnquiries(); }
    });
    document.getElementById("enq-next-page")?.addEventListener("click", () => {
      if (currentEnquiryPage < totalEnquiryPages) { currentEnquiryPage += 1; loadEnquiries(); }
    });

    document.getElementById("enq-status-tabs")?.addEventListener("click", (e) => {
      const tab = e.target.closest(".adm-filter-tab");
      if (!tab) return;
      activeEnquiryStatusFilter = tab.getAttribute("data-status") || "All";
      document.querySelectorAll("#enq-status-tabs .adm-filter-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
      currentEnquiryPage = 1;
      loadEnquiries();
    });

    ["enq-search", "enq-filter-vehicle", "enq-filter-status", "enq-filter-date", "enq-sort"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => { currentEnquiryPage = 1; loadEnquiries(); });
      document.getElementById(id)?.addEventListener("change", () => { currentEnquiryPage = 1; loadEnquiries(); });
    });

    ["car-search", "car-filter-cat", "car-filter-avail", "car-sort"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", renderAdminCarsGrid);
      document.getElementById(id)?.addEventListener("change", renderAdminCarsGrid);
    });

    // Cars Modal & CRUD
    document.getElementById("add-car-btn")?.addEventListener("click", () => openCarModal(null));
    document.querySelectorAll("[data-close-car-modal]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("car-modal")?.classList.remove("is-open"));
    });

    document.getElementById("car-image")?.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      if (val) {
        document.getElementById("car-main-preview").src = /^https?:\/\//i.test(val)
          ? val
          : `/${val.replace(/^\//, "")}`;
      }
    });

    document.getElementById("car-image-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      const sb = getSb();
      if (!file || !sb) return;
      const ext = (file.name.split(".").pop() || "webp").toLowerCase();
      const filePath = `cars/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from("car-images").upload(filePath, file, { upsert: true });
      if (error) {
        showGlobalStatus(`Image upload failed: ${error.message}`, true);
        return;
      }
      const { data: pub } = sb.storage.from("car-images").getPublicUrl(filePath);
      if (pub?.publicUrl) {
        document.getElementById("car-image").value = pub.publicUrl;
        document.getElementById("car-main-preview").src = pub.publicUrl;
        showGlobalStatus("Car image uploaded to Supabase Storage.");
      }
    });

    document.getElementById("car-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      if (!sb) return;
      const id = document.getElementById("car-id").value;
      const carsFeedback = document.getElementById("cars-feedback");
      const category = document.getElementById("car-category").value;
      const name = document.getElementById("car-name").value.trim();
      const dailyPrice = Number(document.getElementById("car-price").value);

      if (!name || !Number.isFinite(dailyPrice) || dailyPrice <= 0) {
        carsFeedback.style.color = "#B91C1C";
        carsFeedback.textContent = "Please enter a valid car name and daily price.";
        return;
      }

      const row = {
        name,
        brand: document.getElementById("car-brand").value.trim(),
        model: document.getElementById("car-model").value.trim(),
        category,
        category_label: CATEGORY_LABELS[category] || "SUVs",
        transmission: document.getElementById("car-transmission").value,
        fuel_type: document.getElementById("car-fuel").value,
        seats: Number(document.getElementById("car-seats").value) || 5,
        luggage: Number(document.getElementById("car-luggage").value) || 2,
        daily_price: dailyPrice,
        image: document.getElementById("car-image").value.trim() || "assets/images/cars/suv.webp",
        description: document.getElementById("car-desc").value.trim(),
        available: document.getElementById("car-available").value === "true",
        updated_at: new Date().toISOString()
      };

      try {
        if (id) {
          const { error } = await sb.from("vehicles").update(row).eq("id", id);
          if (error) throw error;
          carsFeedback.style.color = "#16A36A";
          carsFeedback.textContent = `Updated "${name}" — changes are live on the website.`;
        } else {
          const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
          row.slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
          const { error } = await sb.from("vehicles").insert(row);
          if (error) throw error;
          carsFeedback.style.color = "#16A36A";
          carsFeedback.textContent = `Added "${name}" — now live on Our Cars.`;
        }
        document.getElementById("car-modal")?.classList.remove("is-open");
        await loadVehicles();
      } catch (err) {
        carsFeedback.style.color = "#B91C1C";
        carsFeedback.textContent = err.message;
      }
    });

    document.getElementById("adm-cars-grid")?.addEventListener("click", async (e) => {
      const sb = getSb();
      if (!sb) return;
      const editBtn = e.target.closest("[data-edit-car]");
      if (editBtn) {
        const car = allVehicles.find((v) => String(v.id) === editBtn.getAttribute("data-edit-car"));
        if (car) openCarModal(car);
        return;
      }
      const toggleBtn = e.target.closest("[data-toggle-car]");
      if (toggleBtn) {
        const car = allVehicles.find((v) => String(v.id) === toggleBtn.getAttribute("data-toggle-car"));
        if (!car) return;
        const { error } = await sb
          .from("vehicles")
          .update({ available: !car.available, updated_at: new Date().toISOString() })
          .eq("id", car.id);
        if (error) return showGlobalStatus(error.message, true);
        await loadVehicles();
        return;
      }
      const delBtn = e.target.closest("[data-delete-car]");
      if (delBtn) {
        if (!confirm("Delete this car from the website?")) return;
        const { error } = await sb.from("vehicles").delete().eq("id", delBtn.getAttribute("data-delete-car"));
        if (error) return showGlobalStatus(error.message, true);
        await loadVehicles();
      }
    });

    // Blog CMS & Category Manager
    renderBlogCategories();
    document.getElementById("add-blog-btn")?.addEventListener("click", () => openBlogModal(null));
    document.querySelectorAll("[data-close-blog-modal]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("blog-modal")?.classList.remove("is-open"));
    });
    document.querySelectorAll("[data-close-preview-modal]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("blog-preview-modal")?.classList.remove("is-open"));
    });
    document.getElementById("blog-admin-search")?.addEventListener("input", renderBlogTable);
    document.getElementById("blog-admin-cat-filter")?.addEventListener("change", renderBlogTable);
    document.getElementById("blog-admin-filter")?.addEventListener("change", renderBlogTable);

    document.getElementById("add-blog-cat-btn")?.addEventListener("click", () => {
      const inp = document.getElementById("new-blog-cat-input");
      const val = (inp?.value || "").trim();
      if (!val) return;
      if (!blogCategories.includes(val)) {
        blogCategories.push(val);
        saveBlogCategories();
        renderBlogCategories();
      }
      inp.value = "";
    });

    document.getElementById("blog-cat-chips")?.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-remove-blog-cat]");
      if (!rm) return;
      const cat = rm.getAttribute("data-remove-blog-cat");
      blogCategories = blogCategories.filter((c) => c !== cat);
      saveBlogCategories();
      renderBlogCategories();
    });

    // Rich Text Editor Toolbar
    document.getElementById("blog-rte-toolbar")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-rte-cmd], [data-rte-action]");
      if (!btn) return;
      const editor = document.getElementById("blog-rte-editor");
      editor?.focus();
      const cmd = btn.getAttribute("data-rte-cmd");
      const val = btn.getAttribute("data-rte-val");
      const action = btn.getAttribute("data-rte-action");
      if (cmd) {
        document.execCommand(cmd, false, val || null);
      } else if (action === "link") {
        const url = prompt("Enter URL (e.g. https://thecarcastle.com/our-cars.html):");
        if (url) document.execCommand("createLink", false, url);
      } else if (action === "image") {
        const imgUrl = prompt("Enter Image URL:");
        if (imgUrl) document.execCommand("insertImage", false, imgUrl);
      }
    });

    document.getElementById("blog-title")?.addEventListener("input", (e) => {
      if (document.getElementById("blog-id").value) return;
      const slug = e.target.value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      document.getElementById("blog-slug").value = slug;
    });

    document.getElementById("blog-cover-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      const sb = getSb();
      if (!file || !sb) return;
      const ext = (file.name.split(".").pop() || "webp").toLowerCase();
      const filePath = `blog/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from("car-images").upload(filePath, file, { upsert: true });
      if (error) {
        showGlobalStatus(`Cover upload failed: ${error.message}`, true);
        return;
      }
      const { data: pub } = sb.storage.from("car-images").getPublicUrl(filePath);
      if (pub?.publicUrl) {
        document.getElementById("blog-cover").value = pub.publicUrl;
        showGlobalStatus("Blog cover uploaded to Supabase Storage.");
      }
    });

    // Preview Article Modal
    document.getElementById("blog-preview-btn")?.addEventListener("click", () => {
      const title = document.getElementById("blog-title").value.trim() || "Untitled Article";
      const cover = document.getElementById("blog-cover").value.trim() || "assets/images/banners/twilight-road.webp";
      const imgSrc = /^https?:\/\//i.test(cover) ? cover : `/${cover.replace(/^\//, "")}`;
      const alt = document.getElementById("blog-image-alt").value.trim() || title;
      const cat = document.getElementById("blog-category").value;
      const author = document.getElementById("blog-author").value.trim() || "The Car Castle Goa";
      const html = document.getElementById("blog-rte-editor").innerHTML;

      const body = document.getElementById("blog-preview-body");
      body.innerHTML = `
        <img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(alt)}" style="width:100%;max-height:280px;object-fit:cover;border-radius:14px;margin-bottom:1rem;" />
        <p style="font-size:0.8rem;font-weight:700;color:#168BCB;margin-bottom:0.35rem;">${escapeHTML(cat)} &bull; By ${escapeHTML(author)}</p>
        <h1 style="font-family:var(--adm-display);font-size:1.55rem;color:#0B3154;margin-bottom:0.9rem;">${escapeHTML(title)}</h1>
        <div class="adm-rte-editor" style="border:none;padding:0;max-height:none;">${html}</div>
      `;
      document.getElementById("blog-preview-modal")?.classList.add("is-open");
    });

    async function saveBlogPost(forcePublished = null) {
      const sb = getSb();
      if (!sb) return;
      const id = document.getElementById("blog-id").value;
      const fb = document.getElementById("blog-feedback");
      const title = document.getElementById("blog-title").value.trim();
      const slug = document.getElementById("blog-slug").value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const contentHtml = document.getElementById("blog-rte-editor").innerHTML.trim();

      if (!title || !slug || !contentHtml || contentHtml === "<p></p>") {
        fb.style.color = "#B91C1C";
        fb.textContent = "Title, URL slug, and article content are required.";
        return;
      }

      const isPublished = forcePublished !== null ? forcePublished : document.getElementById("blog-published").value === "true";

      const row = {
        title,
        slug,
        category: document.getElementById("blog-category").value || "Goa Travel Guide",
        author_name: document.getElementById("blog-author").value.trim() || "The Car Castle Goa",
        published: isPublished,
        published_at: isPublished ? new Date().toISOString() : null,
        cover_image: document.getElementById("blog-cover").value.trim() || "assets/images/banners/twilight-road.webp",
        image_alt: document.getElementById("blog-image-alt").value.trim(),
        excerpt: document.getElementById("blog-excerpt").value.trim(),
        content: contentHtml,
        focus_keyword: document.getElementById("blog-focus-keyword").value.trim(),
        secondary_keywords: document.getElementById("blog-secondary-keywords").value.trim(),
        meta_title: document.getElementById("blog-meta-title").value.trim() || `${title} | The Car Castle Goa`,
        meta_description: document.getElementById("blog-meta-desc").value.trim() || document.getElementById("blog-excerpt").value.trim(),
        canonical_url: document.getElementById("blog-canonical-url").value.trim() || `https://thecarcastle.com/blog/${slug}`,
        updated_at: new Date().toISOString()
      };

      try {
        if (id) {
          const { error } = await sb.from("blog_posts").update(row).eq("id", id);
          if (error) throw error;
          fb.style.color = "#16A36A";
          fb.textContent = `Updated blog post "${title}".`;
        } else {
          const { error } = await sb.from("blog_posts").insert(row);
          if (error) throw error;
          fb.style.color = "#16A36A";
          fb.textContent = isPublished ? `Published "${title}" to the website blog!` : `Saved "${title}" as draft.`;
        }
        document.getElementById("blog-modal")?.classList.remove("is-open");
        await loadBlogPosts();
      } catch (err) {
        fb.style.color = "#B91C1C";
        fb.textContent = err.message;
      }
    }

    document.getElementById("blog-save-draft-btn")?.addEventListener("click", () => saveBlogPost(false));
    document.getElementById("blog-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      saveBlogPost(null);
    });

    document.getElementById("adm-blog-tbody")?.addEventListener("click", async (e) => {
      const sb = getSb();
      if (!sb) return;
      const editBtn = e.target.closest("[data-edit-blog]");
      if (editBtn) {
        const post = allBlogPosts.find((p) => String(p.id) === editBtn.getAttribute("data-edit-blog"));
        if (post) openBlogModal(post);
        return;
      }
      const toggleBtn = e.target.closest("[data-toggle-blog]");
      if (toggleBtn) {
        const post = allBlogPosts.find((p) => String(p.id) === toggleBtn.getAttribute("data-toggle-blog"));
        if (!post) return;
        const nextPub = !post.published;
        const { error } = await sb
          .from("blog_posts")
          .update({
            published: nextPub,
            published_at: nextPub ? post.published_at || new Date().toISOString() : null,
            updated_at: new Date().toISOString()
          })
          .eq("id", post.id);
        if (error) return showGlobalStatus(error.message, true);
        await loadBlogPosts();
        return;
      }
      const delBtn = e.target.closest("[data-delete-blog]");
      if (delBtn) {
        if (!confirm("Delete this blog post permanently?")) return;
        const { error } = await sb.from("blog_posts").delete().eq("id", delBtn.getAttribute("data-delete-blog"));
        if (error) return showGlobalStatus(error.message, true);
        await loadBlogPosts();
      }
    });

    // Settings Forms
    document.getElementById("settings-business-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      if (!sb) return;
      const msg = document.getElementById("settings-save-msg");
      const { error } = await sb
        .from("settings")
        .upsert({
          key: "global",
          business_name: document.getElementById("set-business-name").value.trim(),
          contact_phone: document.getElementById("set-contact-phone").value.trim(),
          whatsapp_number: document.getElementById("set-whatsapp").value.trim(),
          email: document.getElementById("set-email").value.trim(),
          address: document.getElementById("set-address").value.trim(),
          updated_at: new Date().toISOString()
        });
      msg.style.color = error ? "#B91C1C" : "#16A36A";
      msg.textContent = error ? error.message : "Contact details saved to Supabase!";
    });

    document.getElementById("settings-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      if (!sb) return;
      const adminName = document.getElementById("set-admin-name").value.trim();
      const msg = document.getElementById("profile-save-msg");
      const { error } = await sb.auth.updateUser({ data: { name: adminName } });
      if (!error) document.getElementById("adm-profile-name").textContent = adminName;
      msg.style.color = error ? "#B91C1C" : "#16A36A";
      msg.textContent = error ? error.message : "Owner account updated!";
    });

    document.getElementById("settings-password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const sb = getSb();
      if (!sb) return;
      const msg = document.getElementById("password-save-msg");
      const newPassword = document.getElementById("set-new-pw").value;
      const { error } = await sb.auth.updateUser({ password: newPassword });
      msg.style.color = error ? "#B91C1C" : "#16A36A";
      msg.textContent = error ? error.message : "Password updated!";
      if (!error) e.target.reset();
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const sb = getSb();
    if (!sb) {
      resolveAuthCtx(null);
      renderAccessDenied("Authentication client failed to load. Please refresh or return to login.");
      return;
    }

    // 1. Verify authenticated Supabase session & active agency_users role (fail closed)
    let authCtx = null;
    try {
      const { data: sessionData, error: sessionError } = await sb.auth.getSession();
      if (sessionError || !sessionData?.session?.user) {
        resolveAuthCtx(null);
        window.location.replace("/admin/login.html");
        return;
      }

      const user = sessionData.session.user;
      const { data: ag, error: roleError } = await sb
        .from("agency_users")
        .select("role, active, name")
        .eq("id", user.id)
        .maybeSingle();

      const allowedViews = ag && ag.active === true ? ROLE_VIEWS[ag.role] : null;
      if (roleError || !ag || ag.active !== true || !Array.isArray(allowedViews)) {
        resolveAuthCtx(null);
        await sb.auth.signOut().catch(() => {});
        renderAccessDenied(
          ag && ag.active === false
            ? "Your admin or agency account has been disabled. Contact the business owner."
            : "Your account does not have an active role in The Car Castle Admin. Session signed out."
        );
        return;
      }

      currentAdmin = user;
      currentAllowedViews = allowedViews;
      const displayName = ag.name || user.user_metadata?.name || ag.role.replace(/_/g, " ");
      authCtx = { user, role: ag.role, allowedViews, displayName, roleMap: ROLE_VIEWS };

      document.getElementById("adm-profile-name").textContent = `${displayName} (${ag.role.replace(/_/g, " ")})`;
      document.getElementById("adm-profile-email").textContent = user.email || "";
      document.getElementById("adm-profile-btn").textContent = displayName.charAt(0).toUpperCase();

      applyRoleVisibility(allowedViews);
      const shell = document.getElementById("adm-shell");
      if (shell) shell.hidden = false;

      resolveAuthCtx(authCtx);
    } catch (err) {
      resolveAuthCtx(null);
      await sb.auth.signOut().catch(() => {});
      renderAccessDenied(err?.message || "Unable to verify admin permissions. Session signed out.");
      return;
    }

    // 2. Bind UI events only after verified authorization
    bindUIEvents();

    // 3. Open /admin/blog directly only if allowed for the verified role
    if (
      (window.location.pathname === "/admin/blog" || new URLSearchParams(window.location.search).get("view") === "blog") &&
      authCtx.allowedViews.includes("blog")
    ) {
      switchView("blog");
    }

    // 4. Load only permitted live Supabase modules
    const loaders = [];
    if (authCtx.allowedViews.includes("cars")) loaders.push(loadVehicles());
    if (authCtx.allowedViews.includes("enquiries")) loaders.push(loadEnquiries());
    if (authCtx.allowedViews.includes("blog")) loaders.push(loadBlogPosts());
    if (authCtx.allowedViews.includes("settings")) loaders.push(loadSettings());

    const results = await Promise.allSettled(loaders);
    const failed = results.find((r) => r.status === "rejected");
    if (failed) {
      showGlobalStatus(failed.reason?.message || "Unable to load some admin data.", true);
    }
  });
})();
