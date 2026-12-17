/* ==========================================================================
   Reusable UI Components & Config Bindings — The Car Castle, Goa
   ========================================================================== */

(function () {
  const body = document.body;

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function createCarCardHTML(car, { detailed = false, days = 0 } = {}) {
    const safeCategory = escapeHTML(car.category);
    const safeTagline = escapeHTML(car.tagline);
    const safeAlt = escapeHTML(car.alt);
    const safeId = escapeHTML(car.id);
    const safeImage = escapeHTML(car.image);
    const formattedPrice = escapeHTML(
      car.priceLabel || `From ₹${Number(car.pricePerDay).toLocaleString("en-IN")}/day`
    );
    const priceMarkup = formattedPrice.replace(/(₹[\d,]+\/day)/, "<strong>$1</strong>");
    const estimateMarkup =
      detailed && days > 0 && car.pricePerDay
        ? `<p class="car-card__estimate">Est. ${days} day${days > 1 ? "s" : ""}: <strong>₹${(
            car.pricePerDay * days
          ).toLocaleString("en-IN")}</strong></p>`
        : "";

    const specsMarkup = detailed
      ? `<div class="car-card__specs">
           <span>${escapeHTML(car.seats)}</span>
           <span>&bull;</span>
           <span>${escapeHTML(car.luggage)}</span>
           <span>&bull;</span>
           <span>${escapeHTML(car.transmission)}</span>
         </div>
         <p class="car-card__models">${escapeHTML(car.modelsPlaceholder || "")}</p>`
      : "";

    const actionMarkup = detailed
      ? `<button type="button" class="btn btn--lime btn--full" data-whatsapp-car="${safeId}">
           <span>Enquire on WhatsApp</span>
           <span aria-hidden="true">&rarr;</span>
         </button>`
      : `<button
           type="button"
           class="circle-arrow-btn"
           aria-label="Enquire about ${safeCategory}"
           data-book-car="${safeId}"
         >
           &rarr;
         </button>`;

    return `
      <article class="car-card ${detailed ? "car-card--detailed" : "car-card--clickable"}" data-car-id="${safeId}" ${detailed ? "" : 'tabindex="0" role="link"'}>
        <div class="car-card__media">
          <img
            src="${safeImage}"
            alt="${safeAlt}"
            loading="lazy"
            decoding="async"
            onerror="this.onerror=null;this.src='assets/images/cars/hatchback.webp';"
          />
        </div>
        <div class="car-card__body">
          <h3 class="car-card__title">${safeCategory}</h3>
          <p class="car-card__tagline">${safeTagline}</p>
          ${specsMarkup}
          ${estimateMarkup}
          <div class="car-card__footer ${detailed ? "car-card__footer--stack" : ""}">
            <span class="car-card__price">${priceMarkup}</span>
            ${actionMarkup}
          </div>
        </div>
      </article>
    `;
  }

  function renderCarCards() {
    const grid = document.getElementById("fleet-grid");
    const cars = window.CAR_CASTLE_DATA?.cars || [];
    if (!grid || cars.length === 0) return;
    grid.innerHTML = cars
      .filter((c) => c.available !== false)
      .map((c) => createCarCardHTML(c, { detailed: false }))
      .join("");
  }

  function renderResultsFleet(state) {
    const grid = document.getElementById("results-fleet-grid");
    const summaryDetails = document.getElementById("search-summary-details");
    const showAllBtn = document.getElementById("show-all-cars-btn");
    const cars = (window.CAR_CASTLE_DATA?.cars || []).filter((c) => c.available !== false);
    if (!grid) return;

    const booking = window.CarCastleBooking;
    const days = state?.pickupDate && state?.dropoffDate ? booking.calculateDays(state.pickupDate, state.dropoffDate) : 0;
    const activeCategory = state?.carType || "all";

    const matchingCars =
      activeCategory === "all" ? cars : cars.filter((c) => c.id === activeCategory);

    if (summaryDetails) {
      if (state?.pickupDate && state?.dropoffDate) {
        summaryDetails.innerHTML = `
          <div class="summary-pill"><span>Pick-up:</span> <strong>${state.pickupDate}</strong></div>
          <div class="summary-pill"><span>Drop-off:</span> <strong>${state.dropoffDate}</strong></div>
          <div class="summary-pill"><span>Duration:</span> <strong>${days} day${days > 1 ? "s" : ""}</strong></div>
          <div class="summary-pill"><span>Location:</span> <strong>${state.location || "Goa"}</strong></div>
          <div class="summary-pill"><span>Showing:</span> <strong>${matchingCars.length} categor${matchingCars.length === 1 ? "y" : "ies"}</strong></div>
        `;
      } else {
        summaryDetails.innerHTML = `
          <div class="summary-pill"><span>Showing:</span> <strong>All ${cars.length} vehicle categories</strong> &mdash; select dates above for instant WhatsApp enquiry.</div>
        `;
      }
    }

    if (showAllBtn) {
      showAllBtn.hidden = activeCategory === "all";
    }

    grid.innerHTML = matchingCars
      .map((c) => createCarCardHTML(c, { detailed: true, days }))
      .join("");
  }

  function populateSelectsFromConfig() {
    const config = window.SITE_CONFIG;
    const cars = window.CAR_CASTLE_DATA?.cars || [];

    const locationSelects = [
      document.getElementById("pickup-location"),
      document.getElementById("modal-location")
    ];
    if (config?.pickupLocations) {
      locationSelects.forEach((select, idx) => {
        if (!select) return;
        const locs =
          idx === 0
            ? config.pickupLocations
            : config.pickupLocations.filter((l) => l.value !== "Goa");
        select.innerHTML = locs
          .map((loc) => `<option value="${loc.value}">${loc.label}</option>`)
          .join("");
      });
    }

    const carTypeSelect = document.getElementById("car-type");
    if (carTypeSelect) {
      carTypeSelect.innerHTML = [
        '<option value="all">All Cars</option>',
        ...cars.map((c) => `<option value="${c.id}">${c.category}</option>`)
      ].join("");
    }

    const modalCarSelect = document.getElementById("modal-car");
    if (modalCarSelect) {
      modalCarSelect.innerHTML = cars
        .map(
          (c) =>
            `<option value="${c.id}">${c.category} (${c.priceLabel} · ${c.seats} · ${c.luggage})</option>`
        )
        .join("");
    }
  }

  async function syncPublicSettingsFromBackend() {
    try {
      const sbApi = window.CarCastleSupabase;
      if (!sbApi) return;

      const s = await sbApi.fetchPublicSettings();
      if (s && window.SITE_CONFIG) {
        if (s.business_name) window.SITE_CONFIG.brand.name = s.business_name;
        if (s.contact_phone) window.SITE_CONFIG.contact.phone = s.contact_phone;
        if (s.whatsapp_number) {
          window.SITE_CONFIG.contact.whatsappNumber = s.whatsapp_number;
          const digits = s.whatsapp_number.replace(/\D/g, "");
          if (digits) window.SITE_CONFIG.contact.whatsappDigits = digits;
        }
        if (s.email) window.SITE_CONFIG.contact.email = s.email;
        if (s.address) window.SITE_CONFIG.contact.address = s.address;
        applySiteConfig();
      }

      // Sync homepage category starting prices from live Supabase vehicles
      const syncPrices = async () => {
        const liveVehicles = await sbApi.fetchPublicVehicles({ availableOnly: true });
        if (Array.isArray(liveVehicles) && liveVehicles.length > 0 && window.CAR_CASTLE_DATA?.cars) {
          window.CAR_CASTLE_DATA.cars.forEach((catCard) => {
            const catKey = catCard.id === "premium-suvs" ? "premium" : catCard.id;
            const matching = liveVehicles.filter((v) => v.category === catKey && v.dailyPrice > 0);
            if (matching.length > 0) {
              const minPrice = Math.min(...matching.map((v) => v.dailyPrice));
              catCard.pricePerDay = minPrice;
              catCard.priceLabel = `From ₹${minPrice.toLocaleString("en-IN")}/day`;
            }
          });
          renderCarCards();
        }
      };
      await syncPrices();
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") syncPrices().catch(() => {});
      });
    } catch (_) {
      // Offline / static fallback
    }
  }

  function applySiteConfig() {
    const config = window.SITE_CONFIG;
    if (!config) return;

    if (config.brand?.logoImage) {
      document.querySelectorAll(".brand-logo").forEach((logoEl) => {
        logoEl.innerHTML = `<img src="${escapeHTML(config.brand.logoImage)}" alt="${escapeHTML(config.brand.name)}" class="brand-logo__img" width="52" height="46" style="height:46px;width:auto;object-fit:contain;" />`;
      });
    }

    const contactStrip = document.getElementById("footer-contact-strip");
    if (contactStrip && config.contact) {
      const phones = [config.contact.phone, config.contact.secondaryPhone].filter(Boolean);
      const phoneLinks = phones
        .map((p) => `<a href="tel:${escapeHTML(p.replace(/\s+/g, ""))}">${escapeHTML(p)}</a>`)
        .join(" / ");
      contactStrip.innerHTML = `
        <span><strong>Address:</strong> ${escapeHTML(config.contact.address)}</span>
        <span><strong>Phone:</strong> ${phoneLinks}</span>
        <span><strong>Email:</strong> <a href="mailto:${escapeHTML(config.contact.email)}">${escapeHTML(config.contact.email)}</a></span>
      `;
    }

    const taglineEl = document.getElementById("footer-tagline");
    if (taglineEl && config.brand?.tagline) taglineEl.textContent = config.brand.tagline;

    const copyrightEl = document.getElementById("footer-copyright");
    if (copyrightEl && config.brand?.copyright) copyrightEl.textContent = config.brand.copyright;

    const privacyEl = document.getElementById("footer-privacy");
    if (privacyEl && config.legal?.privacyPolicyUrl) privacyEl.href = config.legal.privacyPolicyUrl;

    const termsEl = document.getElementById("footer-terms");
    if (termsEl && config.legal?.termsUrl) termsEl.href = config.legal.termsUrl;

    if (Array.isArray(config.socials)) {
      config.socials.forEach((soc) => {
        const el = document.querySelector(`[data-social="${soc.id}"]`);
        if (el) el.href = soc.url;
      });
    }

    const faqWa = document.getElementById("faq-whatsapp-link");
    if (faqWa && config.contact?.whatsappDigits) {
      faqWa.href = `https://wa.me/${config.contact.whatsappDigits}?text=${encodeURIComponent(
        "Hello The Car Castle Goa! I have a question about renting a car."
      )}`;
    }
  }

  function populateDestinationsModal() {
    const grid = document.getElementById("gd-destinations-grid");
    const detailView = document.getElementById("gd-detail-view");
    const tabsContainer = document.getElementById("gd-region-tabs");
    const spots = window.CAR_CASTLE_DATA?.destinations || [];
    if (!grid || !tabsContainer) return;

    let activeRegion = "north";

    function renderGrid(region) {
      if (detailView) detailView.hidden = true;
      grid.hidden = false;
      const filtered = spots.filter((s) => s.region === region);

      grid.innerHTML = filtered
        .map(
          (spot) => `
          <article class="gd-card" data-spot-id="${escapeHTML(spot.id)}" tabindex="0" role="button" aria-label="Explore ${escapeHTML(spot.name)}">
            <div class="gd-card__media">
              <img
                src="${escapeHTML(spot.image)}"
                alt="${escapeHTML(spot.name)}"
                loading="lazy"
                decoding="async"
                onerror="this.onerror=null;this.src='assets/images/destinations/spot-baga.webp';"
              />
              <span class="gd-card__badge">
                <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true">
                  <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5Z" />
                </svg>
                <span>${escapeHTML(spot.regionLabel)}</span>
              </span>
            </div>
            <div class="gd-card__body">
              <div>
                <h4 class="gd-card__title">${escapeHTML(spot.name)}</h4>
                <p class="gd-card__desc">${escapeHTML(spot.description)}</p>
              </div>
              <span class="circle-arrow-btn" aria-hidden="true">&rarr;</span>
            </div>
          </article>
        `
        )
        .join("");
    }

    function openSpotDetail(spotId) {
      const spot = spots.find((s) => s.id === spotId);
      if (!spot || !detailView) return;

      grid.hidden = true;
      detailView.hidden = false;
      const exploreItems = (spot.thingsToExplore || [])
        .map(
          (item) => `
          <li>
            <span class="check-badge" aria-hidden="true">&#10003;</span>
            <span>${escapeHTML(item)}</span>
          </li>`
        )
        .join("");

      detailView.innerHTML = `
        <div class="gd-detail__top">
          <button type="button" class="btn btn--outline-navy btn--sm" id="gd-back-btn">
            &larr; Back to ${escapeHTML(spot.regionLabel)}
          </button>
          <span class="summary-pill"><strong>${escapeHTML(spot.regionLabel)}</strong></span>
        </div>
        <div class="gd-detail__grid">
          <img
            src="${escapeHTML(spot.image)}"
            alt="${escapeHTML(spot.name)}"
            class="gd-detail__img"
          />
          <div>
            <span class="eyebrow-lined eyebrow-lined--left">DESTINATION GUIDE</span>
            <h4 class="gd-detail__title">${escapeHTML(spot.name)}</h4>
            <p class="gd-detail__desc">${escapeHTML(spot.description)}</p>
            <ul class="gd-detail__list">${exploreItems}</ul>
            <div class="gd-detail__actions">
              <a
                href="${escapeHTML(spot.mapsUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn--navy btn--sm"
              >
                <span>Open Directions</span>
                <span aria-hidden="true">&rarr;</span>
              </a>
              <button type="button" class="btn btn--lime btn--sm" id="gd-book-drive-btn">
                <span>Book a Car for This Drive</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      `;

      document.getElementById("gd-back-btn")?.addEventListener("click", () => {
        renderGrid(activeRegion);
      });

      document.getElementById("gd-book-drive-btn")?.addEventListener("click", () => {
        closeAllModals();
        openBookingWithContext({});
      });
    }

    tabsContainer.addEventListener("click", (e) => {
      const tab = e.target.closest(".gd-tab");
      if (!tab) return;
      activeRegion = tab.getAttribute("data-region") || "north";
      tabsContainer.querySelectorAll(".gd-tab").forEach((t) => {
        const isMatch = t === tab;
        t.classList.toggle("is-active", isMatch);
        t.setAttribute("aria-selected", String(isMatch));
      });
      renderGrid(activeRegion);
    });

    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".gd-card");
      if (!card) return;
      openSpotDetail(card.getAttribute("data-spot-id"));
    });

    grid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".gd-card");
      if (!card) return;
      e.preventDefault();
      openSpotDetail(card.getAttribute("data-spot-id"));
    });

    renderGrid(activeRegion);
  }

  function getFaqIconSVG(iconKey) {
    const icons = {
      doc: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>',
      plane: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/></svg>',
      shield: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3Z"/><path d="M9 12l2 2 4-4"/></svg>',
      rupee: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4h11M6 9h11M9 4c3 0 5 2 5 5s-2 5-5 5H6l8 6"/></svg>',
      calendar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
      user: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>',
      clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      wrench: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-6.3 6.3a1.5 1.5 0 0 0 2.1 2.1l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1 2.3-2.3Z"/></svg>'
    };
    return icons[iconKey] || icons.doc;
  }

  function populateFaqsFromData() {
    const accordion = document.getElementById("faq-accordion");
    const faqs = window.CAR_CASTLE_DATA?.faqs || [];
    if (!accordion || faqs.length === 0) return;

    accordion.innerHTML = faqs
      .map(
        (item, idx) => `
        <article class="faq-item ${idx === 0 ? "is-open" : ""}">
          <button
            type="button"
            class="faq-item__trigger"
            aria-expanded="${idx === 0}"
            data-faq-index="${idx}"
          >
            <span class="faq-item__icon" aria-hidden="true">${getFaqIconSVG(item.icon)}</span>
            <span class="faq-item__question">${escapeHTML(item.question)}</span>
            <span class="faq-item__toggle" aria-hidden="true">${idx === 0 ? "&minus;" : "+"}</span>
          </button>
          <div class="faq-item__panel">
            <p class="faq-item__answer">${escapeHTML(item.answer)}</p>
          </div>
        </article>`
      )
      .join("");

    // Single-open accordion behavior
    accordion.addEventListener("click", (e) => {
      const trigger = e.target.closest(".faq-item__trigger");
      if (!trigger) return;
      const item = trigger.closest(".faq-item");
      const wasOpen = item.classList.contains("is-open");

      accordion.querySelectorAll(".faq-item").forEach((el) => {
        el.classList.remove("is-open");
        const btn = el.querySelector(".faq-item__trigger");
        const tog = el.querySelector(".faq-item__toggle");
        if (btn) btn.setAttribute("aria-expanded", "false");
        if (tog) tog.innerHTML = "+";
      });

      if (!wasOpen) {
        item.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        const tog = item.querySelector(".faq-item__toggle");
        if (tog) tog.innerHTML = "&minus;";
      }
    });
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
  }

  function closeAllModals() {
    document.querySelectorAll(".modal.is-open").forEach((modal) => {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
    });
    body.style.overflow = "";
  }

  function openBookingWithContext({ carId, location, pickupDate, dropoffDate } = {}) {
    const carSelect = document.getElementById("modal-car");
    const locSelect = document.getElementById("modal-location");
    const pickupInput = document.getElementById("modal-pickup");
    const dropoffInput = document.getElementById("modal-dropoff");
    const feedback = document.getElementById("booking-feedback");
    const booking = window.CarCastleBooking;

    if (feedback) feedback.textContent = "";
    if (carId && carSelect) carSelect.value = carId;
    if (location && locSelect) {
      const match = Array.from(locSelect.options).find((opt) => opt.value === location);
      if (match) locSelect.value = location;
    }

    if (booking) {
      const today = booking.getTodayISO();
      if (pickupInput) pickupInput.min = today;
      if (dropoffInput) dropoffInput.min = booking.addDaysISO(today, 1);
    }

    if (pickupDate && pickupInput) pickupInput.value = pickupDate;
    if (dropoffDate && dropoffInput) dropoffInput.value = dropoffDate;

    openModal("booking-modal");
  }

  function initModals() {
    populateDestinationsModal();
    populateFaqsFromData();

    document.querySelectorAll("[data-open-booking]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pickupDate = document.getElementById("pickup-date")?.value;
        const dropoffDate = document.getElementById("dropoff-date")?.value;
        const location = document.getElementById("pickup-location")?.value;
        openBookingWithContext({ pickupDate, dropoffDate, location });
      });
    });

    const fleetGrid = document.getElementById("fleet-grid");
    if (fleetGrid) {
      const navigateToCategory = (carId) => {
        const mappedCategory = carId === "premium-suvs" ? "premium" : carId;
        const pickupDate = document.getElementById("pickup-date")?.value || "";
        const dropoffDate = document.getElementById("dropoff-date")?.value || "";
        const location = document.getElementById("pickup-location")?.value || "Goa";
        const booking = window.CarCastleBooking;

        const params = new URLSearchParams({ category: mappedCategory });
        if (pickupDate && dropoffDate && booking) {
          const check = booking.validateBookingDates({
            pickupDate,
            dropoffDate,
            location,
            carType: mappedCategory
          });
          if (check.valid) {
            booking.saveSearchState({ pickupDate, dropoffDate, location, carType: mappedCategory });
            params.set("pickup", pickupDate);
            params.set("dropoff", dropoffDate);
            params.set("location", location);
          }
        }
        window.location.href = `our-cars.html?${params.toString()}`;
      };

      fleetGrid.addEventListener("click", (e) => {
        const card = e.target.closest(".car-card[data-car-id]");
        if (!card) return;
        navigateToCategory(card.getAttribute("data-car-id"));
      });

      fleetGrid.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const card = e.target.closest(".car-card[data-car-id]");
        if (!card) return;
        e.preventDefault();
        navigateToCategory(card.getAttribute("data-car-id"));
      });
    }

    document.querySelectorAll("[data-open-video]").forEach((btn) => {
      btn.addEventListener("click", () => openModal("video-modal"));
    });

    document.querySelectorAll("[data-open-destinations]").forEach((btn) => {
      btn.addEventListener("click", () => openModal("destinations-modal"));
    });

    document.querySelectorAll("[data-open-faq]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        openModal("faq-modal");
      });
    });

    document.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", closeAllModals);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    const bookingForm = document.getElementById("modal-booking-form");
    if (bookingForm) {
      let isSubmittingBooking = false;
      bookingForm.addEventListener("focusin", () => {
        window.CarCastleTracking?.trackEvent("form_start", { form_id: "modal-booking-form" }, "form_start:modal-booking-form");
      }, { once: true });

      bookingForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSubmittingBooking) return;
        const name = document.getElementById("modal-name")?.value.trim();
        const phone = document.getElementById("modal-phone")?.value.trim();
        const email = document.getElementById("modal-email")?.value.trim() || "";
        const message = document.getElementById("modal-message")?.value.trim() || "Quick booking enquiry from homepage modal";
        const carId = document.getElementById("modal-car")?.value;
        const location = document.getElementById("modal-location")?.value;
        const pickupDate = document.getElementById("modal-pickup")?.value;
        const dropoffDate = document.getElementById("modal-dropoff")?.value;
        const feedback = document.getElementById("booking-feedback");
        const booking = window.CarCastleBooking;

        if (!booking) return;

        const check = booking.validateBookingDates({
          pickupDate,
          dropoffDate,
          location,
          carType: carId
        });

        const digitsOnly = (phone || "").replace(/\D/g, "");
        if (!name || digitsOnly.length < 7) {
          if (feedback) {
            feedback.style.color = "#B91C1C";
            feedback.textContent = "Please enter your name and a valid phone/WhatsApp number.";
          }
          return;
        }

        if (!check.valid) {
          if (feedback) {
            feedback.style.color = "#B91C1C";
            feedback.textContent = check.message;
          }
          return;
        }

        isSubmittingBooking = true;
        setTimeout(() => { isSubmittingBooking = false; }, 10000);

        const car = (window.CAR_CASTLE_DATA?.cars || []).find((c) => c.id === carId);
        try {
          await window.CarCastleSupabase?.submitPublicEnquiry({
            customerName: name,
            phone,
            email,
            preferredCar: car?.category || carId,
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
          feedback.textContent = "Enquiry saved! Redirecting to The Car Castle WhatsApp...";
        }

        booking.redirectToWhatsApp({
          car,
          pickupDate,
          dropoffDate,
          location,
          customerName: name,
          customerPhone: phone
        });
      });
    }
  }

  window.CarCastleUI = {
    renderCarCards,
    renderResultsFleet,
    populateSelectsFromConfig,
    applySiteConfig,
    syncPublicSettingsFromBackend,
    initModals,
    openBookingWithContext
  };
})();
