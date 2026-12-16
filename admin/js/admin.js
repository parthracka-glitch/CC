/* ==========================================================================
   Owner Admin Panel Logic — The Car Castle, Goa
   ========================================================================== */

(function () {
  let currentAdmin = null;
  let allVehicles = [];
  let allEnquiries = [];
  let activeEnquiryStatusFilter = "All";
  let currentEnquiryPage = 1;
  let totalEnquiryPages = 1;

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
    const d = new Date(isoOrTs.includes("T") || isoOrTs.includes(" ") ? isoOrTs.replace(" ", "T") : `${isoOrTs}T00:00:00`);
    if (Number.isNaN(d.getTime())) return isoOrTs;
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

  async function api(url, options = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    if (res.status === 401) {
      window.location.href = "/admin/login.html";
      throw new Error("Unauthorized");
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  function switchView(viewName) {
    ["dashboard", "cars", "enquiries", "settings"].forEach((v) => {
      const sec = document.getElementById(`view-${v}`);
      if (sec) sec.hidden = v !== viewName;
    });
    document.querySelectorAll(".adm-nav__item[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-view") === viewName);
    });
    document.getElementById("adm-sidebar")?.classList.remove("is-open");
  }

  async function loadVehicles() {
    const grid = document.getElementById("adm-cars-grid");
    if (grid) grid.innerHTML = `<div class="adm-panel" style="grid-column:1/-1;text-align:center;color:#64748B;">Loading cars...</div>`;
    const data = await api("/api/vehicles");
    allVehicles = data.vehicles || [];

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
      .map(
        (v) => `
      <div class="adm-mini-car">
        <img src="/${escapeHTML(v.image.replace(/^\//, ""))}" alt="${escapeHTML(v.name)}" onerror="this.onerror=null;this.src='/assets/images/cars/suv.webp';" />
        <div class="adm-mini-car__top">
          <strong class="adm-mini-car__name">${escapeHTML(v.name)}</strong>
          <span class="status-pill ${v.available ? "status-pill--active" : "status-pill--inactive"}">${v.available ? "Active" : "Inactive"}</span>
        </div>
        <div class="adm-mini-car__bottom">
          <span class="adm-mini-car__price">₹${Number(v.dailyPrice).toLocaleString("en-IN")} / day</span>
          <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-car="${v.id}">Edit</button>
        </div>
      </div>`
      )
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
        const hay = `${v.name} ${v.brand} ${v.model}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (sort === "price-asc") list = [...list].sort((a, b) => a.dailyPrice - b.dailyPrice);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.dailyPrice - a.dailyPrice);
    if (sort === "name-asc") list = [...list].sort((a, b) => a.name.localeCompare(b.name));

    if (list.length === 0) {
      grid.innerHTML = `<div class="adm-panel" style="grid-column:1/-1;text-align:center;color:#64748B;">No cars match your filters.</div>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (v) => `
      <article class="adm-car-card">
        <div class="adm-car-card__media">
          <img src="/${escapeHTML(v.image.replace(/^\//, ""))}" alt="${escapeHTML(v.name)}" onerror="this.onerror=null;this.src='/assets/images/cars/suv.webp';" />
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
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-car="${v.id}">Edit</button>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-car="${v.id}">
              ${v.available ? "Deactivate" : "Activate"}
            </button>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-car="${v.id}">Delete</button>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  async function loadEnquiries() {
    const tbody = document.getElementById("all-enquiries-tbody");
    if (tbody) tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:#64748B;padding:1.5rem;">Loading enquiries...</td></tr>`;

    const search = document.getElementById("enq-search")?.value.trim() || "";
    const vehicle = document.getElementById("enq-filter-vehicle")?.value || "All";
    const dropdownStatus = document.getElementById("enq-filter-status")?.value || "All";
    const status = activeEnquiryStatusFilter !== "All" ? activeEnquiryStatusFilter : dropdownStatus;
    const date = document.getElementById("enq-filter-date")?.value || "";
    const sort = document.getElementById("enq-sort")?.value || "newest";

    const params = new URLSearchParams({ status, vehicle, date, sort, search, page: String(currentEnquiryPage), limit: "15" });
    const data = await api(`/api/enquiries?${params.toString()}`);
    allEnquiries = data.enquiries || [];
    const s = data.summary || {};
    const pg = data.pagination || { page: 1, totalPages: 1 };
    currentEnquiryPage = pg.page;
    totalEnquiryPages = pg.totalPages;

    document.getElementById("stat-total-enquiries").textContent = s.total ?? 0;
    document.getElementById("cnt-all").textContent = s.total ?? 0;
    document.getElementById("cnt-new").textContent = s.newCount ?? 0;
    document.getElementById("cnt-contacted").textContent = s.contactedCount ?? 0;
    const completedTotal = allEnquiries.filter((e) => e.status === "Completed").length;
    document.getElementById("cnt-completed").textContent = completedTotal;

    const newBadge = document.getElementById("sidebar-new-badge");
    if (newBadge) {
      newBadge.textContent = s.newCount ?? 0;
      newBadge.hidden = !s.newCount;
    }

    const pageInfo = document.getElementById("enq-page-info");
    if (pageInfo) pageInfo.textContent = `Page ${pg.page} of ${pg.totalPages}`;
    document.getElementById("enq-prev-page").disabled = pg.page <= 1;
    document.getElementById("enq-next-page").disabled = pg.page >= pg.totalPages;

    renderDashboardRecentEnquiries(allEnquiries.slice(0, 5));
    renderAllEnquiriesTable(allEnquiries);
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
              <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-mark-status="Contacted" data-enq-id="${e.id}">Contacted</button>
              <button type="button" class="adm-btn adm-btn--primary adm-btn--sm" data-mark-status="Completed" data-enq-id="${e.id}">Completed</button>
              <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-enquiry="${e.id}">Delete</button>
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
    document.getElementById("car-main-preview").src = `/${mainImg.replace(/^\//, "")}`;
    document.getElementById("car-desc").value = car ? car.description : "";
    modal.classList.add("is-open");
  }

  async function loadSettings() {
    const data = await api("/api/settings");
    const s = data.settings || {};
    document.getElementById("set-business-name").value = s.businessName || "";
    document.getElementById("set-contact-phone").value = s.contactPhone || "";
    document.getElementById("set-whatsapp").value = s.whatsappNumber || "";
    document.getElementById("set-email").value = s.email || "";
    document.getElementById("set-address").value = s.address || "";
    if (currentAdmin) {
      document.getElementById("set-admin-name").value = currentAdmin.name || "";
      document.getElementById("set-admin-email").value = currentAdmin.email || "";
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    try {
      const me = await api("/api/admin/me");
      currentAdmin = me.admin;
      document.getElementById("adm-profile-name").textContent = currentAdmin.name || "Owner";
      document.getElementById("adm-profile-email").textContent = currentAdmin.email || "";
      document.getElementById("adm-profile-btn").textContent = (currentAdmin.name || "O").charAt(0).toUpperCase();
    } catch (err) {
      showGlobalStatus(
        "Backend API is not running on this port. Stop the static server and run 'npm start' with MONGO_URL in .env to load live MongoDB data.",
        true
      );
      return;
    }

    document.getElementById("adm-current-date").textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    try {
      await Promise.all([loadVehicles(), loadEnquiries(), loadSettings()]);
    } catch (err) {
      showGlobalStatus(err.message, true);
    }

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
    });

    document.addEventListener("click", (e) => {
      const jump = e.target.closest("[data-jump-view]");
      if (jump) {
        document.getElementById("adm-profile-dropdown").hidden = true;
        switchView(jump.getAttribute("data-jump-view"));
      }
    });

    document.getElementById("adm-menu-btn")?.addEventListener("click", () => {
      document.getElementById("adm-sidebar")?.classList.toggle("is-open");
    });

    document.getElementById("adm-profile-btn")?.addEventListener("click", () => {
      const dd = document.getElementById("adm-profile-dropdown");
      dd.hidden = !dd.hidden;
    });

    const doLogout = async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      window.location.href = "/admin/login.html";
    };
    document.getElementById("adm-logout-btn")?.addEventListener("click", doLogout);
    document.getElementById("adm-dropdown-logout")?.addEventListener("click", doLogout);

    // Enquiries Actions
    document.addEventListener("click", async (e) => {
      const statusBtn = e.target.closest("[data-mark-status]");
      if (statusBtn) {
        const id = statusBtn.getAttribute("data-enq-id");
        const status = statusBtn.getAttribute("data-mark-status");
        try {
          await api(`/api/enquiries/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
          showGlobalStatus(`Enquiry marked as ${status}.`);
          await loadEnquiries();
        } catch (err) {
          showGlobalStatus(err.message, true);
        }
        return;
      }
      const delBtn = e.target.closest("[data-delete-enquiry]");
      if (delBtn) {
        if (!confirm("Delete this WhatsApp enquiry?")) return;
        try {
          await api(`/api/enquiries/${delBtn.getAttribute("data-delete-enquiry")}`, { method: "DELETE" });
          showGlobalStatus("Enquiry deleted.");
          await loadEnquiries();
        } catch (err) {
          showGlobalStatus(err.message, true);
        }
      }
    });

    document.getElementById("refresh-enquiries-btn")?.addEventListener("click", loadEnquiries);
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

    // Cars CRUD
    document.getElementById("add-car-btn")?.addEventListener("click", () => openCarModal(null));
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-add-car]")) {
        openCarModal(null);
      }
      const dashEdit = e.target.closest("#dash-recent-cars [data-edit-car]");
      if (dashEdit) {
        const car = allVehicles.find((v) => String(v.id) === String(dashEdit.getAttribute("data-edit-car")));
        if (car) openCarModal(car);
      }
    });
    document.querySelectorAll("[data-close-car-modal]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("car-modal")?.classList.remove("is-open"));
    });

    document.getElementById("car-image")?.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      if (val) document.getElementById("car-main-preview").src = `/${val.replace(/^\//, "")}`;
    });

    document.getElementById("car-image-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/vehicles/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.path) {
        document.getElementById("car-image").value = data.path;
        document.getElementById("car-main-preview").src = `/${data.path}`;
      }
    });

    document.getElementById("car-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("car-id").value;
      const carsFeedback = document.getElementById("cars-feedback");
      const payload = {
        name: document.getElementById("car-name").value,
        brand: document.getElementById("car-brand").value,
        model: document.getElementById("car-model").value,
        category: document.getElementById("car-category").value,
        transmission: document.getElementById("car-transmission").value,
        fuelType: document.getElementById("car-fuel").value,
        seats: Number(document.getElementById("car-seats").value) || 5,
        luggage: Number(document.getElementById("car-luggage").value) || 2,
        dailyPrice: Number(document.getElementById("car-price").value),
        image: document.getElementById("car-image").value,
        description: document.getElementById("car-desc").value,
        available: document.getElementById("car-available").value === "true"
      };

      try {
        if (id) {
          await api(`/api/vehicles/${id}`, { method: "PUT", body: JSON.stringify(payload) });
          carsFeedback.style.color = "#16A36A";
          carsFeedback.textContent = `Updated "${payload.name}" — changes are live on the website.`;
        } else {
          await api("/api/vehicles", { method: "POST", body: JSON.stringify(payload) });
          carsFeedback.style.color = "#16A36A";
          carsFeedback.textContent = `Added "${payload.name}" — now live on Our Cars.`;
        }
        document.getElementById("car-modal")?.classList.remove("is-open");
        await loadVehicles();
      } catch (err) {
        carsFeedback.style.color = "#B91C1C";
        carsFeedback.textContent = err.message;
      }
    });

    document.getElementById("adm-cars-grid")?.addEventListener("click", async (e) => {
      const editBtn = e.target.closest("[data-edit-car]");
      if (editBtn) {
        const car = allVehicles.find((v) => String(v.id) === editBtn.getAttribute("data-edit-car"));
        openCarModal(car);
        return;
      }
      const toggleBtn = e.target.closest("[data-toggle-car]");
      if (toggleBtn) {
        const car = allVehicles.find((v) => String(v.id) === toggleBtn.getAttribute("data-toggle-car"));
        if (!car) return;
        await api(`/api/vehicles/${car.id}`, { method: "PUT", body: JSON.stringify({ available: !car.available }) });
        await loadVehicles();
        return;
      }
      const delBtn = e.target.closest("[data-delete-car]");
      if (delBtn) {
        if (!confirm("Delete this car from the website?")) return;
        await api(`/api/vehicles/${delBtn.getAttribute("data-delete-car")}`, { method: "DELETE" });
        await loadVehicles();
      }
    });

    // Settings Forms
    document.getElementById("settings-business-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await api("/api/settings", {
        method: "PUT",
        body: JSON.stringify({
          businessName: document.getElementById("set-business-name").value,
          contactPhone: document.getElementById("set-contact-phone").value,
          whatsappNumber: document.getElementById("set-whatsapp").value,
          email: document.getElementById("set-email").value,
          address: document.getElementById("set-address").value
        })
      });
      const msg = document.getElementById("settings-save-msg");
      msg.style.color = "#16A36A";
      msg.textContent = "Contact details saved!";
    });

    document.getElementById("settings-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const adminName = document.getElementById("set-admin-name").value.trim();
      const adminEmail = document.getElementById("set-admin-email").value.trim();
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ adminName, adminEmail }) });
      document.getElementById("adm-profile-name").textContent = adminName;
      const msg = document.getElementById("profile-save-msg");
      msg.style.color = "#16A36A";
      msg.textContent = "Owner account updated!";
    });

    document.getElementById("settings-password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const msg = document.getElementById("password-save-msg");
      try {
        await api("/api/settings/password", {
          method: "PUT",
          body: JSON.stringify({
            currentPassword: document.getElementById("set-curr-pw").value,
            newPassword: document.getElementById("set-new-pw").value
          })
        });
        msg.style.color = "#16A36A";
        msg.textContent = "Password updated!";
        e.target.reset();
      } catch (err) {
        msg.style.color = "#B91C1C";
        msg.textContent = err.message;
      }
    });
  });
})();
