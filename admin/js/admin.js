/* ==========================================================================
   Admin Dashboard Application — The Car Castle, Goa
   ========================================================================== */

(function () {
  let currentAdmin = null;
  let allVehicles = [];
  let allEnquiries = [];
  let activeEnquiryStatusFilter = "All";
  let currentEnquiryPage = 1;
  let totalEnquiryPages = 1;
  let currentGallery = [];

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

  async function loadEnquiries() {
    const search = document.getElementById("enq-search")?.value.trim() || "";
    const vehicle = document.getElementById("enq-filter-vehicle")?.value || "All";
    const dropdownStatus = document.getElementById("enq-filter-status")?.value || "All";
    const status = activeEnquiryStatusFilter !== "All" ? activeEnquiryStatusFilter : dropdownStatus;
    const date = document.getElementById("enq-filter-date")?.value || "";
    const sort = document.getElementById("enq-sort")?.value || "newest";

    const params = new URLSearchParams({
      status,
      vehicle,
      date,
      sort,
      search,
      page: String(currentEnquiryPage),
      limit: "15"
    });
    const data = await api(`/api/enquiries?${params.toString()}`);
    allEnquiries = data.enquiries || [];
    const s = data.summary || {};
    const pg = data.pagination || { page: 1, totalPages: 1 };
    currentEnquiryPage = pg.page;
    totalEnquiryPages = pg.totalPages;

    const pageInfo = document.getElementById("enq-page-info");
    if (pageInfo) pageInfo.textContent = `Page ${pg.page} of ${pg.totalPages}`;
    const prevBtn = document.getElementById("enq-prev-page");
    const nextBtn = document.getElementById("enq-next-page");
    if (prevBtn) prevBtn.disabled = pg.page <= 1;
    if (nextBtn) nextBtn.disabled = pg.page >= pg.totalPages;

    // Update Dashboard Summary Cards & Notification Badges
    document.getElementById("stat-total-enquiries").textContent = s.total ?? 0;
    document.getElementById("stat-month-enquiries").textContent = s.thisMonth ?? 0;
    document.getElementById("cnt-all").textContent = s.total ?? 0;
    document.getElementById("cnt-new").textContent = s.newCount ?? 0;
    document.getElementById("cnt-contacted").textContent = s.contactedCount ?? 0;
    document.getElementById("cnt-confirmed").textContent = s.confirmedCount ?? 0;
    document.getElementById("cnt-closed").textContent = s.closedCount ?? 0;

    const newBadge = document.getElementById("sidebar-new-badge");
    const notifCount = document.getElementById("adm-notif-count");
    if (newBadge) {
      newBadge.textContent = s.newCount ?? 0;
      newBadge.hidden = !s.newCount;
    }
    if (notifCount) {
      notifCount.textContent = s.newCount ?? 0;
      notifCount.hidden = !s.newCount;
    }

    const notifList = document.getElementById("adm-notif-list");
    if (notifList) {
      const newItems = allEnquiries.filter((e) => e.status === "New").slice(0, 5);
      notifList.innerHTML = newItems.length
        ? newItems
            .map(
              (e) =>
                `<div style="padding:0.4rem 0;border-bottom:1px solid #F1F5F9;">
                  <strong style="color:#0B2340;">${escapeHTML(e.customerName)}</strong> &bull; ${escapeHTML(e.preferredCar)}
                </div>`
            )
            .join("")
        : "<p>No unread new enquiries.</p>";
    }

    renderRecentEnquiriesTable(allEnquiries.slice(0, 5));
    renderAllEnquiriesTable(allEnquiries);
  }

  function renderRecentEnquiriesTable(rows) {
    const tbody = document.getElementById("recent-enquiries-tbody");
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;color:#7C8998;padding:1.5rem;">No enquiries received yet. Customer enquiries from the public website will appear here automatically.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map(
        (e) => `
      <tr>
        <td><strong>${escapeHTML(e.enquiryId)}</strong></td>
        <td>${escapeHTML(e.customerName)}</td>
        <td>${escapeHTML(e.phone)}</td>
        <td>${escapeHTML(e.email || "—")}</td>
        <td>${escapeHTML(e.preferredCar)}</td>
        <td>${formatDisplayDate(e.pickupDate)}</td>
        <td>${formatDisplayDate(e.dropoffDate)}</td>
        <td>${escapeHTML(e.pickupLocation)}</td>
        <td>${statusBadgeHTML(e.status)}</td>
        <td>
          <button type="button" class="adm-icon-btn" data-view-enquiry="${e.id}" title="View Details" aria-label="View Details">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </td>
      </tr>`
      )
      .join("");
  }

  function renderAllEnquiriesTable(rows) {
    const tbody = document.getElementById("all-enquiries-tbody");
    if (!tbody) return;
    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align:center;color:#7C8998;padding:1.5rem;">No matching enquiries found.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows
      .map(
        (e) => `
      <tr>
        <td><strong>${escapeHTML(e.enquiryId)}</strong></td>
        <td>${escapeHTML(e.customerName)}</td>
        <td>${escapeHTML(e.phone)}</td>
        <td>${escapeHTML(e.email || "—")}</td>
        <td>${escapeHTML(e.preferredCar)}</td>
        <td>${formatDisplayDate(e.pickupDate)}</td>
        <td>${formatDisplayDate(e.dropoffDate)}</td>
        <td>${escapeHTML(e.pickupLocation)}</td>
        <td title="${escapeHTML(e.message || "")}" style="max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(e.message || "—")}</td>
        <td>${formatDisplayDate(e.createdAt)}</td>
        <td>${statusBadgeHTML(e.status)}</td>
        <td style="display:flex;gap:0.35rem;">
          <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-view-enquiry="${e.id}">View</button>
          <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-enquiry="${e.id}">Del</button>
        </td>
      </tr>`
      )
      .join("");
  }

  function openEnquiryDrawer(id) {
    const enq = allEnquiries.find((e) => Number(e.id) === Number(id));
    const drawer = document.getElementById("enquiry-drawer");
    const body = document.getElementById("enquiry-drawer-body");
    if (!enq || !drawer || !body) return;

    const cleanPhone = String(enq.phone || "").replace(/\D/g, "");
    const waDigits = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const waText = encodeURIComponent(
      `Hello ${enq.customerName}, thank you for contacting The Car Castle Goa regarding ${enq.preferredCar} (${enq.pickupDate} to ${enq.dropoffDate}).`
    );

    body.innerHTML = `
      <div style="display:grid;gap:1.1rem;font-size:0.88rem;">
        <div>
          <strong style="color:#7C8998;font-size:0.74rem;text-transform:uppercase;">Enquiry Information</strong>
          <p style="margin-top:0.35rem;"><strong>${escapeHTML(enq.enquiryId)}</strong> &bull; Submitted ${formatDisplayDate(enq.createdAt)}</p>
          <div style="margin-top:0.5rem;">${statusBadgeHTML(enq.status)}</div>
        </div>

        <div style="border-top:1px solid #E5EAF0;padding-top:0.9rem;">
          <strong style="color:#7C8998;font-size:0.74rem;text-transform:uppercase;">Customer Information</strong>
          <p style="margin-top:0.35rem;"><strong>Name:</strong> ${escapeHTML(enq.customerName)}</p>
          <p style="display:flex;align-items:center;gap:0.5rem;">
            <span><strong>Phone:</strong> ${escapeHTML(enq.phone)}</span>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-copy-text="${escapeHTML(enq.phone)}">Copy</button>
          </p>
          <p style="display:flex;align-items:center;gap:0.5rem;">
            <span><strong>Email:</strong> ${escapeHTML(enq.email || "Not provided")}</span>
            ${enq.email ? `<button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-copy-text="${escapeHTML(enq.email)}">Copy</button>` : ""}
          </p>
        </div>

        <div style="border-top:1px solid #E5EAF0;padding-top:0.9rem;">
          <strong style="color:#7C8998;font-size:0.74rem;text-transform:uppercase;">Booking Requirements</strong>
          <p style="margin-top:0.35rem;"><strong>Preferred Car:</strong> ${escapeHTML(enq.preferredCar)}</p>
          <p><strong>Pick-up Date:</strong> ${formatDisplayDate(enq.pickupDate)}</p>
          <p><strong>Drop-off Date:</strong> ${formatDisplayDate(enq.dropoffDate)}</p>
          <p><strong>Pick-up Location:</strong> ${escapeHTML(enq.pickupLocation)}</p>
          ${enq.dropoffLocation ? `<p><strong>Drop-off Location:</strong> ${escapeHTML(enq.dropoffLocation)}</p>` : ""}
        </div>

        <div style="border-top:1px solid #E5EAF0;padding-top:0.9rem;">
          <strong style="color:#7C8998;font-size:0.74rem;text-transform:uppercase;">Customer Message</strong>
          <p style="margin-top:0.35rem;background:#F5F7FA;padding:0.75rem;border-radius:10px;">${escapeHTML(enq.message || "No additional message.")}</p>
        </div>

        <div style="border-top:1px solid #E5EAF0;padding-top:0.9rem;">
          <label for="drawer-status-select" style="font-weight:700;display:block;margin-bottom:0.4rem;">Update Status</label>
          <select id="drawer-status-select" class="adm-select" style="margin-bottom:0.85rem;">
            ${["New", "Contacted", "Confirmed", "Closed"]
              .map((st) => `<option value="${st}" ${enq.status === st ? "selected" : ""}>${st}</option>`)
              .join("")}
          </select>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
            <a href="https://wa.me/${waDigits}?text=${waText}" target="_blank" rel="noopener" class="adm-btn adm-btn--lime">
              Contact via WhatsApp
            </a>
            <a href="tel:${escapeHTML(enq.phone)}" class="adm-btn adm-btn--navy">
              Call Customer
            </a>
            <button type="button" class="adm-btn adm-btn--danger" id="drawer-delete-btn">
              Delete
            </button>
          </div>
        </div>
      </div>
    `;

    document.getElementById("drawer-status-select")?.addEventListener("change", async (e) => {
      await api(`/api/enquiries/${enq.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: e.target.value })
      });
      await loadEnquiries();
      openEnquiryDrawer(enq.id);
    });

    document.getElementById("drawer-delete-btn")?.addEventListener("click", async () => {
      if (!confirm(`Delete enquiry ${enq.enquiryId}?`)) return;
      await api(`/api/enquiries/${enq.id}`, { method: "DELETE" });
      drawer.classList.remove("is-open");
      await loadEnquiries();
    });

    drawer.classList.add("is-open");
  }

  async function loadVehicles() {
    const data = await api("/api/vehicles");
    allVehicles = data.vehicles || [];
    renderAdminCarsGrid();

    const vehicleSelect = document.getElementById("enq-filter-vehicle");
    if (vehicleSelect) {
      vehicleSelect.innerHTML = [
        '<option value="All">All Vehicles</option>',
        ...allVehicles.map((v) => `<option value="${escapeHTML(v.name)}">${escapeHTML(v.name)}</option>`)
      ].join("");
    }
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
      grid.innerHTML = `<div class="adm-panel" style="grid-column:1/-1;text-align:center;color:#7C8998;">No vehicles match your current filters.</div>`;
      return;
    }

    grid.innerHTML = list
      .map(
        (v) => `
      <article class="adm-car-card">
        <div class="adm-car-card__media">
          <img src="/${escapeHTML(v.image.replace(/^\//, ""))}" alt="${escapeHTML(v.name)}" onerror="this.onerror=null;this.src='/assets/images/cars/hatchback.webp';" />
          <span class="status-pill ${v.available ? "status-pill--confirmed" : "status-pill--closed"}" style="position:absolute;top:10px;right:10px;">
            ${v.available ? "Available" : "Unavailable"}
          </span>
        </div>
        <div class="adm-car-card__body">
          <h3 style="font-family:var(--adm-display);font-size:1.05rem;font-weight:800;color:var(--adm-navy);">${escapeHTML(v.name)}</h3>
          <p class="adm-car-card__meta">${escapeHTML(v.brand)} ${escapeHTML(v.model)} &bull; ${escapeHTML(v.categoryLabel)}</p>
          <p class="adm-car-card__meta">${escapeHTML(v.transmission)} &bull; ${escapeHTML(v.fuelType)} &bull; ${v.seats} Seats</p>
          <p style="font-weight:800;color:var(--adm-navy);font-size:1rem;">₹${Number(v.dailyPrice).toLocaleString("en-IN")}/day</p>
          <div class="adm-car-card__actions">
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-edit-car="${v.id}">Edit</button>
            <button type="button" class="adm-btn adm-btn--outline adm-btn--sm" data-toggle-car="${v.id}">
              ${v.available ? "Mark Unavailable" : "Mark Available"}
            </button>
            <a href="/our-cars.html" target="_blank" class="adm-btn adm-btn--outline adm-btn--sm">Preview</a>
            <button type="button" class="adm-btn adm-btn--danger adm-btn--sm" data-delete-car="${v.id}">Delete</button>
          </div>
        </div>
      </article>`
      )
      .join("");
  }

  function renderGalleryPreview() {
    const box = document.getElementById("car-gallery-preview");
    if (!box) return;
    box.innerHTML = currentGallery
      .map(
        (path, idx) => `
        <div style="position:relative;width:72px;height:52px;border:1px solid #E5EAF0;border-radius:8px;overflow:hidden;background:#F8FAFC;">
          <img src="/${escapeHTML(path.replace(/^\//, ""))}" alt="" style="width:100%;height:100%;object-fit:cover;" />
          <button type="button" data-remove-gallery="${idx}" style="position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;background:#0B2340;color:#fff;font-size:12px;line-height:1;" aria-label="Remove image">&times;</button>
        </div>`
      )
      .join("");
  }

  function openCarModal(car = null) {
    const modal = document.getElementById("car-modal");
    const title = document.getElementById("car-modal-title");
    if (!modal) return;

    title.textContent = car ? `Edit ${car.name}` : "Add New Car";
    document.getElementById("car-id").value = car ? car.id : "";
    document.getElementById("car-name").value = car ? car.name : "";
    document.getElementById("car-brand").value = car ? car.brand : "";
    document.getElementById("car-model").value = car ? car.model : "";
    document.getElementById("car-year").value = car ? car.year : 2024;
    document.getElementById("car-reg").value = car ? car.registrationNumber : "";
    document.getElementById("car-category").value = car ? car.category : "suvs";
    document.getElementById("car-transmission").value = car ? car.transmission : "Manual / Auto";
    document.getElementById("car-fuel").value = car ? car.fuelType : "Petrol";
    document.getElementById("car-seats").value = car ? car.seats : 5;
    document.getElementById("car-luggage").value = car ? car.luggage : 2;
    document.getElementById("car-price").value = car ? car.dailyPrice : "";
    document.getElementById("car-weekend-price").value = car && car.weekendPrice ? car.weekendPrice : "";
    const mainImg = car ? car.image : "assets/images/cars/suv.webp";
    document.getElementById("car-image").value = mainImg;
    document.getElementById("car-main-preview").src = `/${mainImg.replace(/^\//, "")}`;
    currentGallery = car && Array.isArray(car.gallery) ? [...car.gallery] : [];
    renderGalleryPreview();
    document.getElementById("car-desc").value = car ? car.description : "";
    document.getElementById("car-features").value = car ? car.features : "";
    document.getElementById("car-available").value = car ? String(car.available) : "true";

    modal.classList.add("is-open");
  }

  async function loadSettings() {
    const data = await api("/api/settings");
    const s = data.settings || {};
    document.getElementById("set-business-name").value = s.businessName || "";
    document.getElementById("set-business-logo").value = s.businessLogo || "";
    document.getElementById("set-contact-phone").value = s.contactPhone || "";
    document.getElementById("set-whatsapp").value = s.whatsappNumber || "";
    document.getElementById("set-email").value = s.email || "";
    document.getElementById("set-address").value = s.address || "";
    document.getElementById("set-ig").value = s.instagramUrl || "";
    document.getElementById("set-fb").value = s.facebookUrl || "";
    document.getElementById("set-yt").value = s.youtubeUrl || "";

    if (currentAdmin) {
      document.getElementById("set-admin-name").value = currentAdmin.name || "";
      document.getElementById("set-admin-email").value = currentAdmin.email || "";
    }
  }

  async function uploadImageFile(file) {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch("/api/vehicles/upload", { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.path;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    try {
      const me = await api("/api/admin/me");
      currentAdmin = me.admin;
      document.getElementById("adm-profile-name").textContent = currentAdmin.name;
      document.getElementById("welcome-admin-name").textContent = currentAdmin.name;
      document.getElementById("adm-avatar-initial").textContent = currentAdmin.name.charAt(0).toUpperCase();
      document.getElementById("adm-profile-email").textContent = currentAdmin.email;
    } catch {
      return;
    }

    document.getElementById("adm-current-date").textContent = new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });

    await Promise.all([loadVehicles(), loadEnquiries(), loadSettings()]);

    // Navigation & Sidebar
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
    });
    document.querySelectorAll("[data-jump-view]").forEach((el) => {
      el.addEventListener("click", () => {
        document.getElementById("adm-profile-dropdown").hidden = true;
        switchView(el.getAttribute("data-jump-view"));
      });
    });

    document.getElementById("adm-menu-btn")?.addEventListener("click", () => {
      document.getElementById("adm-sidebar")?.classList.toggle("is-open");
    });

    // Topbar dropdowns
    document.getElementById("adm-notif-btn")?.addEventListener("click", () => {
      const dd = document.getElementById("adm-notif-dropdown");
      dd.hidden = !dd.hidden;
      document.getElementById("adm-profile-dropdown").hidden = true;
    });
    document.getElementById("adm-profile-btn")?.addEventListener("click", () => {
      const dd = document.getElementById("adm-profile-dropdown");
      dd.hidden = !dd.hidden;
      document.getElementById("adm-notif-dropdown").hidden = true;
    });

    // Logout
    const doLogout = async () => {
      await fetch("/api/admin/logout", { method: "POST" });
      window.location.href = "/admin/login.html";
    };
    document.getElementById("adm-logout-btn")?.addEventListener("click", doLogout);
    document.getElementById("adm-dropdown-logout")?.addEventListener("click", doLogout);

    // Enquiries table actions
    document.addEventListener("click", async (e) => {
      const copyBtn = e.target.closest("[data-copy-text]");
      if (copyBtn) {
        const text = copyBtn.getAttribute("data-copy-text");
        if (text && navigator.clipboard) {
          await navigator.clipboard.writeText(text);
          const orig = copyBtn.textContent;
          copyBtn.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.textContent = orig;
          }, 1400);
        }
        return;
      }
      const viewBtn = e.target.closest("[data-view-enquiry]");
      if (viewBtn) {
        openEnquiryDrawer(viewBtn.getAttribute("data-view-enquiry"));
        return;
      }
      const delEnqBtn = e.target.closest("[data-delete-enquiry]");
      if (delEnqBtn) {
        const id = delEnqBtn.getAttribute("data-delete-enquiry");
        if (!confirm("Delete this enquiry?")) return;
        await api(`/api/enquiries/${id}`, { method: "DELETE" });
        await loadEnquiries();
      }
    });

    document.getElementById("refresh-enquiries-btn")?.addEventListener("click", loadEnquiries);
    document.getElementById("enq-prev-page")?.addEventListener("click", () => {
      if (currentEnquiryPage > 1) {
        currentEnquiryPage -= 1;
        loadEnquiries();
      }
    });
    document.getElementById("enq-next-page")?.addEventListener("click", () => {
      if (currentEnquiryPage < totalEnquiryPages) {
        currentEnquiryPage += 1;
        loadEnquiries();
      }
    });

    document.querySelectorAll("[data-close-enquiry-drawer]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("enquiry-drawer")?.classList.remove("is-open"));
    });

    // Enquiry filters
    document.getElementById("enq-status-tabs")?.addEventListener("click", (e) => {
      const tab = e.target.closest(".adm-filter-tab");
      if (!tab) return;
      activeEnquiryStatusFilter = tab.getAttribute("data-status") || "All";
      document.querySelectorAll("#enq-status-tabs .adm-filter-tab").forEach((t) => t.classList.toggle("is-active", t === tab));
      loadEnquiries();
    });

    ["enq-search", "enq-filter-vehicle", "enq-filter-status", "enq-filter-date", "enq-sort"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", () => {
        currentEnquiryPage = 1;
        loadEnquiries();
      });
      document.getElementById(id)?.addEventListener("change", () => {
        currentEnquiryPage = 1;
        loadEnquiries();
      });
    });

    ["car-search", "car-filter-cat", "car-filter-avail", "car-sort"].forEach((id) => {
      document.getElementById(id)?.addEventListener("input", renderAdminCarsGrid);
      document.getElementById(id)?.addEventListener("change", renderAdminCarsGrid);
    });

    // Cars CRUD
    document.getElementById("add-car-btn")?.addEventListener("click", () => openCarModal(null));
    document.querySelectorAll("[data-close-car-modal]").forEach((el) => {
      el.addEventListener("click", () => document.getElementById("car-modal")?.classList.remove("is-open"));
    });

    document.getElementById("car-image")?.addEventListener("input", (e) => {
      const val = e.target.value.trim();
      if (val) document.getElementById("car-main-preview").src = `/${val.replace(/^\//, "")}`;
    });

    document.getElementById("car-remove-main-img")?.addEventListener("click", () => {
      document.getElementById("car-image").value = "assets/images/cars/suv.webp";
      document.getElementById("car-main-preview").src = "/assets/images/cars/suv.webp";
    });

    document.getElementById("car-image-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const uploadedPath = await uploadImageFile(file);
      document.getElementById("car-image").value = uploadedPath;
      document.getElementById("car-main-preview").src = `/${uploadedPath}`;
    });

    document.getElementById("car-gallery-file")?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      for (const f of files) {
        const uploadedPath = await uploadImageFile(f);
        currentGallery.push(uploadedPath);
      }
      renderGalleryPreview();
      e.target.value = "";
    });

    document.getElementById("car-gallery-preview")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-gallery]");
      if (!btn) return;
      const idx = Number(btn.getAttribute("data-remove-gallery"));
      currentGallery.splice(idx, 1);
      renderGalleryPreview();
    });

    document.getElementById("car-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = document.getElementById("car-id").value;
      const carsFeedback = document.getElementById("cars-feedback");
      const payload = {
        name: document.getElementById("car-name").value,
        brand: document.getElementById("car-brand").value,
        model: document.getElementById("car-model").value,
        year: Number(document.getElementById("car-year").value) || 2024,
        registrationNumber: document.getElementById("car-reg").value,
        category: document.getElementById("car-category").value,
        transmission: document.getElementById("car-transmission").value,
        fuelType: document.getElementById("car-fuel").value,
        seats: Number(document.getElementById("car-seats").value) || 5,
        luggage: Number(document.getElementById("car-luggage").value) || 2,
        dailyPrice: Number(document.getElementById("car-price").value),
        weekendPrice: document.getElementById("car-weekend-price").value ? Number(document.getElementById("car-weekend-price").value) : null,
        image: document.getElementById("car-image").value,
        gallery: currentGallery,
        description: document.getElementById("car-desc").value,
        features: document.getElementById("car-features").value,
        available: document.getElementById("car-available").value === "true"
      };

      try {
        if (id) {
          await api(`/api/vehicles/${id}`, { method: "PUT", body: JSON.stringify(payload) });
          if (carsFeedback) {
            carsFeedback.style.color = "#166534";
            carsFeedback.textContent = `Updated "${payload.name}" and synced with public website.`;
          }
        } else {
          await api("/api/vehicles", { method: "POST", body: JSON.stringify(payload) });
          if (carsFeedback) {
            carsFeedback.style.color = "#166534";
            carsFeedback.textContent = `Added "${payload.name}" to the fleet and published to Our Cars.`;
          }
        }
        document.getElementById("car-modal")?.classList.remove("is-open");
        await loadVehicles();
      } catch (err) {
        if (carsFeedback) {
          carsFeedback.style.color = "#B91C1C";
          carsFeedback.textContent = err.message;
        }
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
        await api(`/api/vehicles/${car.id}`, {
          method: "PUT",
          body: JSON.stringify({ available: !car.available })
        });
        await loadVehicles();
        return;
      }
      const delBtn = e.target.closest("[data-delete-car]");
      if (delBtn) {
        if (!confirm("Delete this vehicle from the website fleet?")) return;
        await api(`/api/vehicles/${delBtn.getAttribute("data-delete-car")}`, { method: "DELETE" });
        await loadVehicles();
      }
    });

    // Settings Forms
    document.getElementById("set-logo-file")?.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      document.getElementById("set-business-logo").value = await uploadImageFile(file);
    });

    document.getElementById("settings-business-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      await api("/api/settings", {
        method: "PUT",
        body: JSON.stringify({
          businessName: document.getElementById("set-business-name").value,
          businessLogo: document.getElementById("set-business-logo").value,
          contactPhone: document.getElementById("set-contact-phone").value,
          whatsappNumber: document.getElementById("set-whatsapp").value,
          email: document.getElementById("set-email").value,
          address: document.getElementById("set-address").value,
          instagramUrl: document.getElementById("set-ig").value,
          facebookUrl: document.getElementById("set-fb").value,
          youtubeUrl: document.getElementById("set-yt").value
        })
      });
      const msg = document.getElementById("settings-save-msg");
      msg.style.color = "#166534";
      msg.textContent = "Business settings saved!";
    });

    document.getElementById("settings-profile-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const adminName = document.getElementById("set-admin-name").value.trim();
      const adminEmail = document.getElementById("set-admin-email").value.trim();
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ adminName, adminEmail }) });
      document.getElementById("adm-profile-name").textContent = adminName;
      document.getElementById("welcome-admin-name").textContent = adminName;
      const msg = document.getElementById("profile-save-msg");
      msg.style.color = "#166534";
      msg.textContent = "Profile updated!";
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
        msg.style.color = "#166534";
        msg.textContent = "Password updated successfully!";
        e.target.reset();
      } catch (err) {
        msg.style.color = "#B91C1C";
        msg.textContent = err.message;
      }
    });
  });
})();
