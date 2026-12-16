/* ==========================================================================
   Central Site Configuration — The Car Castle, Goa
   Update business details, branding, locations, and links here without
   modifying HTML or layout CSS.
   ========================================================================== */

window.SITE_CONFIG = {
  brand: {
    name: "The Car Castle",
    shortTop: "THE",
    shortBottom: "CAR CASTLE",
    locationLabel: "Goa",
    tagline: "Drive Goa. Your Way.",
    logoImage: "assets/images/logo.png",
    copyright: "© 2026 Car Castle. All rights reserved."
  },

  contact: {
    phone: "+91 87672 86682",
    secondaryPhone: "+91 8007837458",
    whatsappNumber: "+91 87672 86682",
    whatsappDigits: "918767286682",
    email: "carcastle@gmail.com",
    address: "Verem, Reis Magos, Pin-403114, Goa, India"
  },

  socials: [
    { id: "instagram", label: "Instagram", url: "#instagram-placeholder", isAccent: false },
    { id: "facebook", label: "Facebook", url: "#facebook-placeholder", isAccent: false },
    { id: "youtube", label: "YouTube", url: "#youtube-placeholder", isAccent: false },
    {
      id: "whatsapp",
      label: "WhatsApp",
      url: "https://wa.me/918767286682?text=Hello%20The%20Car%20Castle%20Goa!%20I%20would%20like%20to%20enquire%20about%20a%20self-drive%20car.",
      isAccent: true
    }
  ],

  legal: {
    privacyPolicyUrl: "#privacy-policy",
    termsUrl: "#terms-and-conditions"
  },

  pickupLocations: [
    { value: "Goa", label: "Goa (All Locations)" },
    { value: "Dabolim Airport (GOI)", label: "Dabolim Airport (GOI) [Placeholder]" },
    { value: "Mopa Airport (GOX)", label: "Mopa Airport (GOX) [Placeholder]" },
    { value: "Calangute / Baga", label: "Calangute / Baga [Placeholder]" },
    { value: "Panaji", label: "Panaji [Placeholder]" },
    { value: "South Goa / Madgaon", label: "South Goa / Madgaon [Placeholder]" }
  ],

  assets: {
    heroBackground: "assets/images/hero/hero-thar-sunset.webp",
    signpostPhoto: "assets/images/destinations/signpost.webp",
    collagePhotos: {
      cove: "assets/images/destinations/beach-cove.webp",
      church: "assets/images/destinations/church.webp",
      sunset: "assets/images/destinations/sunset-palms.webp"
    },
    ctaBannerBackground: "assets/images/banners/twilight-road.webp"
  }
};
