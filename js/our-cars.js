/* ==========================================================================
   Our Cars Page Logic — Category Filtering, 20-Card Grid & Vehicle Modal
   ========================================================================== */

(function () {
  if (!document.body.classList.contains("page-our-cars")) return;

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createFleetItemCard(car) {
    const safeName = escapeHTML(car.name);
    const safeId = escapeHTML(car.id);
    const safeImage = escapeHTML(car.image);
    const priceMarkup = escapeHTML(car.priceLabel).replace(/(₹[\d,]+\/day)/, "<strong>$1</strong>");

    const transText = car.transmission ? escapeHTML(car.transmission.split("/")[0].trim()) : "";
    const transChip = transText
      ? `<span class="spec-chip" title="Transmission">
           <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
             <circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><circle cx="12" cy="18" r="2" />
             <path d="M6 8v4h12V8M12 12v4" />
           </svg>
           <span>${transText}</span>
         </span>`
      : "";

    return `
      <article class="fleet-item-card" data-vehicle-id="${safeId}" tabindex="0" role="button" aria-label="View details for ${safeName}">
        <div class="fleet-item-card__media">
          <img
            src="${safeImage}"
            alt="${safeName} self-drive rental in Goa"
            loading="lazy"
            decoding="async"
            onerror="this.onerror=null;this.src='assets/images/cars/hatchback.webp';"
          />
        </div>
        <div class="fleet-item-card__info">
          <h3 class="fleet-item-card__name">${safeName}</h3>
          <div class="fleet-item-card__specs">
            <span class="spec-chip" title="Seating capacity">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20a7 7 0 0 1 14 0" />
              </svg>
              <span>${escapeHTML(car.seats)}</span>
            </span>
            <span class="spec-chip" title="Luggage capacity">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="6" y="7" width="12" height="13" rx="2" />
                <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
              </svg>
              <span>${escapeHTML(car.luggage)}</span>
            </span>
            ${transChip}
          </div>
          <div class="fleet-item-card__bottom">
            <span class="fleet-item-card__price">${priceMarkup}</span>
            <span class="fleet-item-card__btn" aria-hidden="true">&rarr;</span>
          </div>
        </div>
      </article>
    `;
  }

  function renderFleet20(category = "all") {
    const grid = document.getElementById("fleet-20-grid");
    const vehicles = (window.CAR_CASTLE_VEHICLES || []).filter((v) => v.available !== false);
    if (!grid) return;

    const normalized = category === "premium-suvs" ? "premium" : category;
    const list =
      normalized === "all" ? vehicles : vehicles.filter((v) => v.category === normalized);

    grid.innerHTML = list.map(createFleetItemCard).join("");
  }

  function setActiveTab(category) {
    const normalized = category === "premium-suvs" ? "premium" : category;
    document.querySelectorAll("#category-filter-bar .category-tab").forEach((tab) => {
      const isMatch = tab.getAttribute("data-category") === normalized;
      tab.classList.toggle("is-active", isMatch);
      tab.setAttribute("aria-selected", String(isMatch));
    });
  }

  function updateModalPreview(vehicle) {
    if (!vehicle) return;
    const img = document.getElementById("vm-img");
    const name = document.getElementById("vm-name");
    const specs = document.getElementById("vm-specs");
    const desc = document.getElementById("vm-desc");
    const price = document.getElementById("vm-price");

    if (img) {
      img.src = vehicle.image;
      img.alt = vehicle.name;
    }
    if (name) name.textContent = vehicle.name;
    if (specs) specs.textContent = `${vehicle.categoryLabel} • ${vehicle.seats} Seats • ${vehicle.luggage} Bags • ${vehicle.transmission}`;
    if (desc) desc.textContent = vehicle.description;
    if (price) price.textContent = vehicle.priceLabel;
  }

  function openVehicleModal(vehicleId) {
    const modal = document.getElementById("vehicle-modal");
    const vehicles = window.CAR_CASTLE_VEHICLES || [];
    const select = document.getElementById("vm-vehicle-select");
    const feedback = document.getElementById("vm-feedback");
    if (!modal) return;

    const target = vehicles.find((v) => String(v.id) === String(vehicleId) || v.slug === vehicleId) || vehicles[0];
    if (select && target) select.value = target.id;
    updateModalPreview(target);
    if (feedback) feedback.textContent = "";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    if (target) {
      window.CarCastleTracking?.trackEvent(
        "view_vehicle",
        { vehicle_id: target.id, vehicle_name: target.name, category: target.category },
        `view_vehicle:${target.id}`
      );
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    let vehicles = window.CAR_CASTLE_VEHICLES || [];
    try {
      const liveVehicles = await window.CarCastleSupabase?.fetchPublicVehicles({ availableOnly: true });
      if (Array.isArray(liveVehicles)) {
        vehicles = liveVehicles;
        window.CAR_CASTLE_VEHICLES = vehicles;
      }
    } catch (_) {
      // Static fallback if Supabase is unreachable
    }

    const booking = window.CarCastleBooking;
    const config = window.SITE_CONFIG;

    // Populate modal selects
    const vSelect = document.getElementById("vm-vehicle-select");
    function populateVehicleSelect(list) {
      if (!vSelect) return;
      const prev = vSelect.value;
      vSelect.innerHTML = list
        .map((v) => `<option value="${escapeHTML(v.id)}">${escapeHTML(v.name)} (${escapeHTML(v.priceLabel)})</option>`)
        .join("");
      if (prev) vSelect.value = prev;
    }

    if (vSelect) {
      populateVehicleSelect(vehicles);
      vSelect.addEventListener("change", () => {
        const chosen = (window.CAR_CASTLE_VEHICLES || vehicles).find((v) => String(v.id) === String(vSelect.value));
        updateModalPreview(chosen);
      });
    }

    // Re-sync live prices/availability from Supabase when returning to this tab
    document.addEventListener("visibilitychange", async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const fresh = await window.CarCastleSupabase?.fetchPublicVehicles({ availableOnly: true });
        if (Array.isArray(fresh)) {
          vehicles = fresh;
          window.CAR_CASTLE_VEHICLES = fresh;
          populateVehicleSelect(fresh);
          renderFleet20(activeCategory);
        }
      } catch (_) {
        // Ignore transient network errors
      }
    });

    const locSelect = document.getElementById("vm-location");
    if (locSelect && config?.pickupLocations) {
      locSelect.innerHTML = config.pickupLocations
        .map((l) => `<option value="${escapeHTML(l.value)}">${escapeHTML(l.label)}</option>`)
        .join("");
    }

    // Load saved search dates/category if user navigated from homepage search or category card
    const urlParams = new URLSearchParams(window.location.search);
    const urlCategory = urlParams.get("category");
    const savedState = booking?.loadSearchState();
    const initialCategory = urlCategory || savedState?.carType || "all";

    let activeCategory = initialCategory;

    function renderSummaryBanner(state) {
      const banner = document.getElementById("active-trip-banner");
      const details = document.getElementById("active-trip-details");
      if (!banner || !details || !booking || !state?.pickupDate || !state?.dropoffDate) return;
      const days = booking.calculateDays(state.pickupDate, state.dropoffDate);
      banner.hidden = false;
      details.innerHTML = `
        <div class="summary-pill"><span>Pick-up:</span> <strong>${escapeHTML(state.pickupDate)}</strong></div>
        <div class="summary-pill"><span>Drop-off:</span> <strong>${escapeHTML(state.dropoffDate)}</strong></div>
        <div class="summary-pill"><span>Duration:</span> <strong>${days} day${days > 1 ? "s" : ""}</strong></div>
        <div class="summary-pill"><span>Location:</span> <strong>${escapeHTML(state.location || "Goa")}</strong></div>
      `;
    }

    const defaultToday = booking ? booking.getTodayISO() : "";
    const defaultDrop = booking ? booking.addDaysISO(defaultToday, 2) : "";
    const displayState =
      savedState?.pickupDate && savedState?.dropoffDate
        ? savedState
        : { pickupDate: defaultToday, dropoffDate: defaultDrop, location: "Goa", carType: initialCategory };

    renderSummaryBanner(displayState);

    // Inline Change Dates editor on Our Cars page (no redirect to homepage)
    const changeDatesBtn = document.getElementById("change-dates-btn");
    const cancelDatesBtn = document.getElementById("cancel-dates-btn");
    const inlineEditor = document.getElementById("inline-date-editor");
    const inlinePickup = document.getElementById("inline-pickup");
    const inlineDropoff = document.getElementById("inline-dropoff");
    const inlineLocation = document.getElementById("inline-location");
    const inlineError = document.getElementById("inline-date-error");

    if (inlineLocation && config?.pickupLocations) {
      inlineLocation.innerHTML = config.pickupLocations
        .map((l) => `<option value="${escapeHTML(l.value)}">${escapeHTML(l.label)}</option>`)
        .join("");
    }

    const setEditorOpen = (open) => {
      if (!inlineEditor) return;
      inlineEditor.hidden = !open;
      inlineEditor.style.display = open ? "grid" : "none";
      if (inlineError) inlineError.textContent = "";
    };

    changeDatesBtn?.addEventListener("click", () => {
      const isOpen = !inlineEditor?.hidden;
      if (!isOpen && booking) {
        const today = booking.getTodayISO();
        const curr = booking.loadSearchState() || savedState;
        if (inlinePickup) {
          inlinePickup.min = today;
          inlinePickup.value = curr?.pickupDate && curr.pickupDate >= today ? curr.pickupDate : today;
        }
        if (inlineDropoff) {
          const base = inlinePickup?.value || today;
          inlineDropoff.min = booking.addDaysISO(base, 1);
          inlineDropoff.value = curr?.dropoffDate && curr.dropoffDate > base ? curr.dropoffDate : booking.addDaysISO(base, 2);
        }
        if (inlineLocation && curr?.location) inlineLocation.value = curr.location;
      }
      setEditorOpen(!isOpen);
    });

    cancelDatesBtn?.addEventListener("click", () => setEditorOpen(false));

    inlinePickup?.addEventListener("change", () => {
      if (!booking || !inlinePickup.value || !inlineDropoff) return;
      const nextMin = booking.addDaysISO(inlinePickup.value, 1);
      inlineDropoff.min = nextMin;
      if (!inlineDropoff.value || inlineDropoff.value <= inlinePickup.value) {
        inlineDropoff.value = nextMin;
      }
    });

    inlineEditor?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!booking) return;
      const nextState = {
        pickupDate: inlinePickup?.value || "",
        dropoffDate: inlineDropoff?.value || "",
        location: inlineLocation?.value || "Goa",
        carType: activeCategory
      };
      const check = booking.validateBookingDates(nextState);
      if (!check.valid) {
        if (inlineError) inlineError.textContent = check.message;
        return;
      }

      booking.saveSearchState(nextState);
      const nextParams = new URLSearchParams({
        category: activeCategory,
        pickup: nextState.pickupDate,
        dropoff: nextState.dropoffDate,
        location: nextState.location
      });
      window.history.replaceState({}, "", `our-cars.html?${nextParams.toString()}`);
      renderSummaryBanner(nextState);

      // Sync modal inputs too
      if (pickupInput) pickupInput.value = nextState.pickupDate;
      if (dropoffInput) {
        dropoffInput.min = booking.addDaysISO(nextState.pickupDate, 1);
        dropoffInput.value = nextState.dropoffDate;
      }
      if (locSelect) locSelect.value = nextState.location;

      setEditorOpen(false);
    });

    // Set modal default dates
    const pickupInput = document.getElementById("vm-pickup");
    const dropoffInput = document.getElementById("vm-dropoff");
    if (booking && pickupInput && dropoffInput) {
      const today = booking.getTodayISO();
      pickupInput.min = today;
      pickupInput.value = savedState?.pickupDate && savedState.pickupDate >= today ? savedState.pickupDate : today;
      dropoffInput.min = booking.addDaysISO(pickupInput.value, 1);
      dropoffInput.value =
        savedState?.dropoffDate && savedState.dropoffDate > pickupInput.value
          ? savedState.dropoffDate
          : booking.addDaysISO(pickupInput.value, 2);

      pickupInput.addEventListener("change", () => {
        const nextMin = booking.addDaysISO(pickupInput.value, 1);
        dropoffInput.min = nextMin;
        if (!dropoffInput.value || dropoffInput.value <= pickupInput.value) {
          dropoffInput.value = nextMin;
        }
      });
    }

    if (savedState?.location && locSelect) {
      locSelect.value = savedState.location;
    }

    setActiveTab(initialCategory);
    renderFleet20(initialCategory);

    if (urlCategory) {
      document.getElementById("our-fleet")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    // Category tab clicks (no reload)
    const filterBar = document.getElementById("category-filter-bar");
    filterBar?.addEventListener("click", (e) => {
      const tab = e.target.closest(".category-tab");
      if (!tab) return;
      const cat = tab.getAttribute("data-category") || "all";
      activeCategory = cat;
      setActiveTab(cat);
      renderFleet20(cat);
    });

    // Vehicle card click / keyboard open
    const grid = document.getElementById("fleet-20-grid");
    grid?.addEventListener("click", (e) => {
      const card = e.target.closest(".fleet-item-card");
      if (!card) return;
      openVehicleModal(card.getAttribute("data-vehicle-id"));
    });
    grid?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".fleet-item-card");
      if (!card) return;
      e.preventDefault();
      openVehicleModal(card.getAttribute("data-vehicle-id"));
    });

    document.querySelectorAll("[data-open-vehicle-booking]").forEach((btn) => {
      btn.addEventListener("click", () => openVehicleModal(vehicles[0]?.id));
    });

    // WhatsApp Enquiry submission + Save to Backend DB
    const form = document.getElementById("vehicle-enquiry-form");
    let isSubmittingEnquiry = false;
    form?.addEventListener("focusin", () => {
      window.CarCastleTracking?.trackEvent("form_start", { form_id: "vehicle-enquiry-form" }, "form_start:vehicle-enquiry-form");
    }, { once: true });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!booking || isSubmittingEnquiry) return;
      const vehicle = vehicles.find((v) => String(v.id) === String(vSelect?.value) || v.slug === vSelect?.value);
      const location = locSelect?.value || "Goa";
      const pickupDate = pickupInput?.value || "";
      const dropoffDate = dropoffInput?.value || "";
      const name = document.getElementById("vm-customer-name")?.value.trim() || "";
      const phone = document.getElementById("vm-customer-phone")?.value.trim() || "";
      const email = document.getElementById("vm-customer-email")?.value.trim() || "";
      const message = document.getElementById("vm-customer-message")?.value.trim() || `Vehicle enquiry from Our Cars page (${vehicle?.priceLabel || ""})`;
      const feedback = document.getElementById("vm-feedback");

      const check = booking.validateBookingDates({
        pickupDate,
        dropoffDate,
        location,
        carType: vehicle?.category || "all"
      });
      if (!check.valid) {
        if (feedback) {
          feedback.style.color = "#B91C1C";
          feedback.textContent = check.message;
        }
        return;
      }
      if (!name || phone.replace(/\D/g, "").length < 7) {
        if (feedback) {
          feedback.style.color = "#B91C1C";
          feedback.textContent = "Please enter your name and a valid phone/WhatsApp number.";
        }
        return;
      }

      isSubmittingEnquiry = true;
      setTimeout(() => { isSubmittingEnquiry = false; }, 10000);

      try {
        await window.CarCastleSupabase?.submitPublicEnquiry({
          customerName: name,
          phone,
          email,
          preferredCar: vehicle?.name || "Self-Drive Car",
          pickupDate,
          dropoffDate,
          pickupLocation: location,
          message
        });
      } catch (_) {
        // Proceed with WhatsApp even if offline
      }

      if (feedback) {
        feedback.style.color = "#166534";
        feedback.textContent = "Enquiry saved! Opening WhatsApp with your pre-filled vehicle enquiry...";
      }

      booking.redirectToWhatsApp({
        car: { category: vehicle?.name, priceLabel: vehicle?.priceLabel },
        pickupDate,
        dropoffDate,
        location,
        customerName: name,
        customerPhone: phone
      });
    });
  });
})();
