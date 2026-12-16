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
      const res = await fetch("/api/settings");
      if (!res.ok) return;
      const data = await res.json();
      const s = data.settings;
      if (!s || !window.SITE_CONFIG) return;

      if (s.businessName) window.SITE_CONFIG.brand.name = s.businessName;
      if (s.businessLogo) window.SITE_CONFIG.brand.logoImage = s.businessLogo;
      if (s.contactPhone) window.SITE_CONFIG.contact.phone = s.contactPhone;
      if (s.whatsappNumber) {
        window.SITE_CONFIG.contact.whatsappNumber = s.whatsappNumber;
        const digits = s.whatsappNumber.replace(/\D/g, "");
        if (digits) window.SITE_CONFIG.contact.whatsappDigits = digits;
      }
      if (s.email) window.SITE_CONFIG.contact.email = s.email;
      if (s.address) window.SITE_CONFIG.contact.address = s.address;
      applySiteConfig();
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

    const contactHint = document.getElementById("booking-contact-hint");
    if (contactHint && config.contact) {
      contactHint.textContent = `Admin WhatsApp: ${config.contact.whatsappNumber}`;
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

  function populateFaqsFromData() {
    const container = document.getElementById("faq-list");
    const faqs = window.CAR_CASTLE_DATA?.faqs || [];
    if (!container) return;
    container.innerHTML = faqs
      .map(
        (item, idx) => `
        <details ${idx === 0 ? "open" : ""}>
          <summary>${item.question}</summary>
          <p>${item.answer}</p>
        </details>
      `
      )
      .join("");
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
      bookingForm.addEventListener("submit", async (e) => {
        e.preventDefault();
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

        const car = (window.CAR_CASTLE_DATA?.cars || []).find((c) => c.id === carId);
        try {
          await fetch("/api/enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerName: name,
              phone,
              email,
              preferredCar: car?.category || carId,
              pickupDate,
              dropoffDate,
              pickupLocation: location,
              message
            })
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
