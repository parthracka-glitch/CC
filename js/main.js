/* ==========================================================================
   Main Application Logic — The Car Castle, Goa
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  if (window.CarCastleUI) {
    window.CarCastleUI.applySiteConfig();
    window.CarCastleUI.syncPublicSettingsFromBackend?.();
    window.CarCastleUI.renderCarCards();
    window.CarCastleUI.populateSelectsFromConfig();
    window.CarCastleUI.initModals();
  }

  initStickyHeader();
  initMobileDrawer();
  initSearchBar();
  initResultsPage();
  initTestimonialsCarousel();
});

function initStickyHeader() {
  const header = document.getElementById("site-header");
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function initMobileDrawer() {
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  const drawer = document.getElementById("mobile-drawer");
  if (!toggleBtn || !drawer) return;

  const setDrawerState = (open) => {
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    toggleBtn.setAttribute("aria-expanded", String(open));
  };

  toggleBtn.addEventListener("click", () => {
    const isOpen = drawer.classList.contains("is-open");
    setDrawerState(!isOpen);
  });

  drawer.querySelectorAll("[data-close-drawer]").forEach((el) => {
    el.addEventListener("click", () => setDrawerState(false));
  });
}

function initSearchBar() {
  const form = document.getElementById("car-search-form");
  const pickupInput = document.getElementById("pickup-date");
  const dropoffInput = document.getElementById("dropoff-date");
  const locationSelect = document.getElementById("pickup-location");
  const carTypeSelect = document.getElementById("car-type");
  const validationMsg = document.getElementById("search-validation-msg");
  const booking = window.CarCastleBooking;

  if (!booking) return;

  const today = booking.getTodayISO();
  const saved = booking.loadSearchState();

  if (pickupInput) {
    pickupInput.min = today;
    pickupInput.value = saved?.pickupDate && saved.pickupDate >= today ? saved.pickupDate : today;
  }

  if (dropoffInput) {
    const basePickup = pickupInput?.value || today;
    dropoffInput.min = booking.addDaysISO(basePickup, 1);
    dropoffInput.value =
      saved?.dropoffDate && saved.dropoffDate > basePickup
        ? saved.dropoffDate
        : booking.addDaysISO(basePickup, 2);
  }

  if (saved?.location && locationSelect) {
    locationSelect.value = saved.location;
  }
  if (saved?.carType && carTypeSelect) {
    carTypeSelect.value = saved.carType;
  }

  // Keep drop-off min date strictly after pick-up date
  pickupInput?.addEventListener("change", () => {
    if (!pickupInput.value || !dropoffInput) return;
    const minDropoff = booking.addDaysISO(pickupInput.value, 1);
    dropoffInput.min = minDropoff;
    if (!dropoffInput.value || dropoffInput.value <= pickupInput.value) {
      dropoffInput.value = minDropoff;
    }
    if (validationMsg) validationMsg.textContent = "";
  });

  dropoffInput?.addEventListener("change", () => {
    if (validationMsg) validationMsg.textContent = "";
  });

  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const state = {
      pickupDate: pickupInput?.value || "",
      dropoffDate: dropoffInput?.value || "",
      location: locationSelect?.value || "",
      carType: carTypeSelect?.value || ""
    };

    const result = booking.validateBookingDates(state);
    if (!result.valid) {
      if (validationMsg) validationMsg.textContent = result.message;
      return;
    }

    if (validationMsg) validationMsg.textContent = "";
    booking.saveSearchState(state);

    // If already on our-cars.html, update URL & results in place; otherwise navigate
    if (document.body.classList.contains("page-our-cars")) {
      const url = booking.buildOurCarsURL(state);
      window.history.replaceState({}, "", url);
      window.CarCastleUI?.renderResultsFleet(state);
    } else {
      window.location.href = booking.buildOurCarsURL(state);
    }
  });
}

function initResultsPage() {
  if (!document.body.classList.contains("page-our-cars")) return;

  const booking = window.CarCastleBooking;
  const resultsGrid = document.getElementById("results-fleet-grid");
  const showAllBtn = document.getElementById("show-all-cars-btn");
  if (!booking || !resultsGrid) return;

  const currentState = booking.loadSearchState() || {
    pickupDate: document.getElementById("pickup-date")?.value || booking.getTodayISO(),
    dropoffDate: document.getElementById("dropoff-date")?.value || booking.addDaysISO(booking.getTodayISO(), 2),
    location: document.getElementById("pickup-location")?.value || "Goa",
    carType: document.getElementById("car-type")?.value || "all"
  };

  window.CarCastleUI?.renderResultsFleet(currentState);

  showAllBtn?.addEventListener("click", () => {
    const carTypeSelect = document.getElementById("car-type");
    if (carTypeSelect) carTypeSelect.value = "all";
    const updated = {
      pickupDate: document.getElementById("pickup-date")?.value || currentState.pickupDate,
      dropoffDate: document.getElementById("dropoff-date")?.value || currentState.dropoffDate,
      location: document.getElementById("pickup-location")?.value || currentState.location,
      carType: "all"
    };
    booking.saveSearchState(updated);
    window.history.replaceState({}, "", booking.buildOurCarsURL(updated));
    window.CarCastleUI?.renderResultsFleet(updated);
  });

  // Direct WhatsApp redirect when customer selects any vehicle on Our Cars page
  resultsGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-whatsapp-car]");
    if (!btn) return;
    const carId = btn.getAttribute("data-whatsapp-car");
    const pickupDate = document.getElementById("pickup-date")?.value || "";
    const dropoffDate = document.getElementById("dropoff-date")?.value || "";
    const location = document.getElementById("pickup-location")?.value || "Goa";
    const validationMsg = document.getElementById("search-validation-msg");

    const check = booking.validateBookingDates({
      pickupDate,
      dropoffDate,
      location,
      carType: carId
    });

    if (!check.valid) {
      if (validationMsg) validationMsg.textContent = check.message;
      return;
    }

    if (validationMsg) validationMsg.textContent = "";
    const car = (window.CAR_CASTLE_DATA?.cars || []).find((c) => c.id === carId);
    booking.redirectToWhatsApp({ car, pickupDate, dropoffDate, location });
  });
}

function initTestimonialsCarousel() {
  const track = document.getElementById("testimonials-track");
  const dotsContainer = document.getElementById("testimonials-dots");
  const wrap = document.getElementById("testimonials-carousel-wrap");
  const prevBtn = document.getElementById("testimonial-prev");
  const nextBtn = document.getElementById("testimonial-next");
  const items = window.CAR_CASTLE_DATA?.testimonials || [];

  if (!track || items.length === 0) return;

  let startIndex = 0;

  const escapeText = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const getVisibleCount = () => {
    if (window.innerWidth <= 767) return 1;
    if (window.innerWidth <= 960) return 2;
    return 3;
  };

  const renderDots = () => {
    if (!dotsContainer) return;
    dotsContainer.innerHTML = items
      .map(
        (_, idx) => `
        <button
          type="button"
          class="testimonials-dot ${idx === startIndex ? "is-active" : ""}"
          aria-label="Go to review ${idx + 1}"
          aria-selected="${idx === startIndex}"
          data-slide-idx="${idx}"
        ></button>`
      )
      .join("");
  };

  const render = () => {
    const visible = getVisibleCount();
    const featuredSlot = visible === 3 ? 1 : 0;
    const slice = [];
    for (let i = 0; i < visible; i += 1) {
      slice.push(items[(startIndex + i) % items.length]);
    }

    track.classList.add("is-animating");
    track.innerHTML = slice
      .map((item, idx) => {
        const isFeatured = idx === featuredSlot;
        const verifiedBadge = item.verified
          ? `<span class="review-card__verified" title="Verified Customer" aria-label="Verified">
               <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 2l2.4 2.1 3.1-.3.8 3 2.7 1.6-1 3 1 3-2.7 1.6-.8 3-3.1-.3L12 22l-2.4-2.1-3.1.3-.8-3L3 15.6l1-3-1-3 2.7-1.6.8-3 3.1.3L12 2Zm-1.1 12.6 5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3Z"/></svg>
             </span>`
          : "";
        const googleBadge = item.isGoogleReview
          ? `<span class="review-card__google">Google Review</span>`
          : "";

        return `
        <article class="review-card ${isFeatured ? "review-card--featured" : ""}">
          ${isFeatured ? '<span class="review-card__featured-badge">FEATURED REVIEW</span>' : ""}
          <img
            src="${escapeText(item.avatar)}"
            alt="${escapeText(item.name)}"
            class="review-card__avatar"
            width="68"
            height="82"
            loading="lazy"
            decoding="async"
            onerror="this.onerror=null;this.src='assets/images/testimonials/riya.webp';"
          />
          <div class="review-card__body">
            <div class="review-card__top">
              <span class="review-card__author">${escapeText(item.name)} ${verifiedBadge}</span>
              ${googleBadge}
            </div>
            <div class="review-card__stars" aria-label="${item.rating} out of 5 stars">
              ${"&#9733;".repeat(item.rating)}
            </div>
            <p class="review-card__quote">${escapeText(item.quote)}</p>
            <div class="review-card__meta">
              <span class="review-meta-item">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 13l1.5-4.5A2 2 0 0 1 8.4 7h7.2a2 2 0 0 1 1.9 1.5L19 13" />
                  <rect x="3" y="13" width="18" height="5" rx="2" />
                </svg>
                <span>${escapeText(item.vehicle || "Self-Drive Car")}</span>
              </span>
              <span class="review-meta-item">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21Z" />
                  <circle cx="12" cy="9.5" r="2.5" />
                </svg>
                <span>${escapeText(item.location || "Goa")}</span>
              </span>
            </div>
          </div>
        </article>`;
      })
      .join("");

    requestAnimationFrame(() => track.classList.remove("is-animating"));
    renderDots();
  };

  const goPrev = () => {
    startIndex = (startIndex - 1 + items.length) % items.length;
    render();
    restartAutoScroll();
  };

  const goNext = () => {
    startIndex = (startIndex + 1) % items.length;
    render();
    restartAutoScroll();
  };

  let autoTimer = null;
  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const stopAutoScroll = () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  };

  const startAutoScroll = () => {
    if (prefersReduced || autoTimer) return;
    autoTimer = setInterval(() => {
      startIndex = (startIndex + 1) % items.length;
      render();
    }, 3800);
  };

  const restartAutoScroll = () => {
    stopAutoScroll();
    startAutoScroll();
  };

  prevBtn?.addEventListener("click", goPrev);
  nextBtn?.addEventListener("click", goNext);

  dotsContainer?.addEventListener("click", (e) => {
    const dot = e.target.closest("[data-slide-idx]");
    if (!dot) return;
    startIndex = Number(dot.getAttribute("data-slide-idx")) || 0;
    render();
    restartAutoScroll();
  });

  // Pause auto-scroll when user hovers or focuses a review card
  wrap?.addEventListener("mouseenter", stopAutoScroll);
  wrap?.addEventListener("mouseleave", startAutoScroll);
  wrap?.addEventListener("focusin", stopAutoScroll);
  wrap?.addEventListener("focusout", startAutoScroll);

  // Mobile touch swipe support
  let touchStartX = 0;
  wrap?.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0]?.screenX || 0;
    stopAutoScroll();
  }, { passive: true });
  wrap?.addEventListener("touchend", (e) => {
    const touchEndX = e.changedTouches[0]?.screenX || 0;
    const diff = touchStartX - touchEndX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) goNext();
      else goPrev();
    } else {
      startAutoScroll();
    }
  }, { passive: true });

  window.addEventListener("resize", render);
  render();
  startAutoScroll();
}
