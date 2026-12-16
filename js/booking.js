/* ==========================================================================
   Booking Search, Validation, State & WhatsApp Enquiry — The Car Castle, Goa
   Structured so a backend API can replace or augment WhatsApp handoff later.
   ========================================================================== */

(function () {
  const STORAGE_KEY = "car_castle_booking_search";

  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function addDaysISO(baseISO, days) {
    const date = new Date(`${baseISO}T00:00:00`);
    date.setDate(date.getDate() + days);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function calculateDays(pickupDate, dropoffDate) {
    if (!pickupDate || !dropoffDate) return 0;
    const start = new Date(`${pickupDate}T00:00:00`);
    const end = new Date(`${dropoffDate}T00:00:00`);
    const diffMs = end.getTime() - start.getTime();
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
  }

  function validateBookingDates({ pickupDate, dropoffDate, location, carType }) {
    const today = getTodayISO();

    if (!pickupDate) {
      return { valid: false, message: "Please select a pick-up date." };
    }
    if (pickupDate < today) {
      return { valid: false, message: "Pick-up date cannot be in the past." };
    }
    if (!dropoffDate) {
      return { valid: false, message: "Please select a drop-off date." };
    }
    if (dropoffDate <= pickupDate) {
      return { valid: false, message: "Drop-off date must be after the pick-up date." };
    }
    if (!location) {
      return { valid: false, message: "Please select a pick-up location in Goa." };
    }
    if (!carType) {
      return { valid: false, message: "Please select a vehicle category." };
    }

    return { valid: true, message: "", days: calculateDays(pickupDate, dropoffDate) };
  }

  function saveSearchState(state) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage errors in restricted environments
    }
  }

  function loadSearchState() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = {
      pickupDate: params.get("pickup") || "",
      dropoffDate: params.get("dropoff") || "",
      location: params.get("location") || "",
      carType: params.get("category") || ""
    };

    if (fromUrl.pickupDate && fromUrl.dropoffDate) {
      saveSearchState(fromUrl);
      return fromUrl;
    }

    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (_) {
      // Ignore storage errors
    }

    return null;
  }

  function buildOurCarsURL(state) {
    const params = new URLSearchParams({
      pickup: state.pickupDate,
      dropoff: state.dropoffDate,
      location: state.location,
      category: state.carType
    });
    return `our-cars.html?${params.toString()}`;
  }

  function buildWhatsAppEnquiryURL({ car, pickupDate, dropoffDate, location, customerName, customerPhone }) {
    const digits = window.SITE_CONFIG?.contact?.whatsappDigits || "918767286682";
    const days = calculateDays(pickupDate, dropoffDate);
    const lines = [
      "Hello The Car Castle Goa! I would like to enquire about a self-drive car rental:",
      "",
      `• Vehicle Category: ${car?.category || "Self-Drive Car"}${car?.priceLabel ? ` (${car.priceLabel})` : ""}`,
      pickupDate ? `• Pick-up Date: ${pickupDate}` : null,
      dropoffDate ? `• Drop-off Date: ${dropoffDate}${days > 0 ? ` (${days} day${days > 1 ? "s" : ""})` : ""}` : null,
      location ? `• Pick-up Location: ${location}` : null,
      customerName ? `• Name: ${customerName}` : null,
      customerPhone ? `• Contact: ${customerPhone}` : null,
      "",
      "Please share availability and next steps."
    ].filter((line) => line !== null);

    return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function redirectToWhatsApp(enquiryDetails) {
    const url = buildWhatsAppEnquiryURL(enquiryDetails);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  window.CarCastleBooking = {
    getTodayISO,
    addDaysISO,
    calculateDays,
    validateBookingDates,
    saveSearchState,
    loadSearchState,
    buildOurCarsURL,
    buildWhatsAppEnquiryURL,
    redirectToWhatsApp
  };
})();
