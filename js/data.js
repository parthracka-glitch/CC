/* ==========================================================================
   Structured Business Data — The Car Castle, Goa
   Designed to be easily updated manually or via a future Admin Dashboard
   (supports optional localStorage overrides under "car_castle_admin_data").
   ========================================================================== */

(function () {
  const DEFAULT_DATA = {
    cars: [
      {
        id: "hatchbacks",
        category: "Hatchbacks",
        modelsPlaceholder: "[Models: e.g. Swift / Baleno / i20]",
        tagline: "Compact. Convenient. Perfect for Goa.",
        pricePerDay: 1499,
        priceLabel: "From ₹1,499/day",
        seats: "5 Seats",
        luggage: "2 Bags",
        transmission: "Manual / Auto",
        image: "assets/images/cars/hatchback.webp",
        alt: "Hatchback self-drive rental car",
        available: true
      },
      {
        id: "sedans",
        category: "Sedans",
        modelsPlaceholder: "[Models: e.g. Dzire / City / Ciaz]",
        tagline: "Travel in Comfort.",
        pricePerDay: 1999,
        priceLabel: "From ₹1,999/day",
        seats: "5 Seats",
        luggage: "3 Bags",
        transmission: "Manual / Auto",
        image: "assets/images/cars/sedan.webp",
        alt: "Sedan self-drive rental car",
        available: true
      },
      {
        id: "suvs",
        category: "SUVs",
        modelsPlaceholder: "[Models: e.g. Creta / Seltos / Brezza]",
        tagline: "Explore More.",
        pricePerDay: 2499,
        priceLabel: "From ₹2,499/day",
        seats: "5 Seats",
        luggage: "4 Bags",
        transmission: "Manual / Auto",
        image: "assets/images/cars/suv.webp",
        alt: "SUV self-drive rental car",
        available: true
      },
      {
        id: "premium-suvs",
        category: "Premium SUVs",
        modelsPlaceholder: "[Models: e.g. Scorpio-N / XUV700 / Innova]",
        tagline: "For the Ultimate Experience.",
        pricePerDay: 3499,
        priceLabel: "From ₹3,499/day",
        seats: "7 Seats",
        luggage: "5 Bags",
        transmission: "Automatic",
        image: "assets/images/cars/premium-suv.webp",
        alt: "Premium SUV self-drive rental car",
        available: true
      }
    ],

    testimonials: [
      {
        name: "Riya Mehta [Placeholder]",
        quote:
          "“Amazing experience! The car was in perfect condition and booking was super easy!”",
        avatar: "assets/images/testimonials/riya.webp",
        rating: 5,
        verified: false,
        isGoogleReview: false,
        vehicle: "[Placeholder: Vehicle]",
        location: "[Placeholder: Pickup Location]"
      },
      {
        name: "Arjun Nair [Placeholder]",
        quote:
          "“Explored all of Goa at our own pace. The Car Castle made it so easy!”",
        avatar: "assets/images/testimonials/arjun.webp",
        rating: 5,
        verified: false,
        isGoogleReview: false,
        vehicle: "[Placeholder: Vehicle]",
        location: "[Placeholder: Pickup Location]"
      },
      {
        name: "Sneha Fernandes [Placeholder]",
        quote:
          "“Best self-drive rental in Goa! Smooth process and great support.”",
        avatar: "assets/images/testimonials/sneha.webp",
        rating: 5,
        verified: false,
        isGoogleReview: false,
        vehicle: "[Placeholder: Vehicle]",
        location: "[Placeholder: Pickup Location]"
      },
      {
        name: "Customer Review 4 [Placeholder]",
        quote:
          "“Replace with verified customer feedback once collected from your Goa bookings.”",
        avatar: "assets/images/testimonials/arjun.webp",
        rating: 5,
        verified: false,
        isGoogleReview: false,
        vehicle: "[Placeholder: Vehicle]",
        location: "[Placeholder: Pickup Location]"
      }
    ],

    destinations: [
      // NORTH GOA (6)
      {
        id: "baga-beach",
        name: "Baga Beach",
        region: "north",
        regionLabel: "North Goa",
        description: "Vibrant beach vibes and nightlife.",
        image: "assets/images/destinations/spot-baga.webp",
        thingsToExplore: ["Beachfront shacks & dining", "Water sports along the bay", "Evening coastal promenade"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Baga+Beach+Goa"
      },
      {
        id: "calangute-beach",
        name: "Calangute Beach",
        region: "north",
        regionLabel: "North Goa",
        description: "Popular beach and water activities.",
        image: "assets/images/destinations/spot-colva.webp",
        thingsToExplore: ["Golden shoreline & beach cafes", "Parasailing & jet-ski zones", "Local coastal craft markets"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Calangute+Beach+Goa"
      },
      {
        id: "anjuna",
        name: "Anjuna",
        region: "north",
        regionLabel: "North Goa",
        description: "Flea markets and coastal atmosphere.",
        image: "assets/images/destinations/beach-cove.webp",
        thingsToExplore: ["Iconic Anjuna Flea Market", "Rocky shoreline & cliff cafes", "Sunset viewpoints"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Anjuna+Beach+Goa"
      },
      {
        id: "vagator",
        name: "Vagator",
        region: "north",
        regionLabel: "North Goa",
        description: "Scenic cliffs and beautiful views.",
        image: "assets/images/destinations/spot-chapora.webp",
        thingsToExplore: ["Dramatic red laterite cliffs", "Ozran & Big Vagator coves", "Panoramic coastal drives"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Vagator+Beach+Goa"
      },
      {
        id: "chapora-fort",
        name: "Chapora Fort",
        region: "north",
        regionLabel: "North Goa",
        description: "Stunning views and history.",
        image: "assets/images/destinations/spot-chapora.webp",
        thingsToExplore: ["Historic hilltop ramparts", "Panoramic Vagator coastline views", "Golden-hour photography"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Chapora+Fort+Goa"
      },
      {
        id: "candolim",
        name: "Candolim",
        region: "north",
        regionLabel: "North Goa",
        description: "Relaxed coastal experience.",
        image: "assets/images/destinations/spot-baga.webp",
        thingsToExplore: ["Long sandy stretch & calm shacks", "Nearby Aguada coastal road", "Boutique cafes & stays"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Candolim+Beach+Goa"
      },

      // CENTRAL GOA (5)
      {
        id: "panjim",
        name: "Panjim",
        region: "central",
        regionLabel: "Central Goa",
        description: "Colourful streets and local culture.",
        image: "assets/images/destinations/spot-basilica.webp",
        thingsToExplore: ["Mandovi riverfront promenade", "Local bakeries & Goan cuisine", "Vibrant city squares"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Panaji+Goa"
      },
      {
        id: "fontainhas",
        name: "Fontainhas",
        region: "central",
        regionLabel: "Central Goa",
        description: "Portuguese heritage quarter.",
        image: "assets/images/destinations/church.webp",
        thingsToExplore: ["Pastel Portuguese-era lanes", "Heritage art galleries & cafes", "Traditional azulejo tilework"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Fontainhas+Panaji+Goa"
      },
      {
        id: "basilica-of-bom-jesus",
        name: "Basilica of Bom Jesus",
        region: "central",
        regionLabel: "Central Goa",
        description: "Historic Goan architecture.",
        image: "assets/images/destinations/spot-basilica.webp",
        thingsToExplore: ["UNESCO World Heritage Baroque facade", "Old Goa palm-lined avenues", "Se Cathedral nearby"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Basilica+of+Bom+Jesus+Old+Goa"
      },
      {
        id: "miramar-beach",
        name: "Miramar Beach",
        region: "central",
        regionLabel: "Central Goa",
        description: "Peaceful city-side beach.",
        image: "assets/images/destinations/spot-colva.webp",
        thingsToExplore: ["Palm-lined city shoreline", "Mandovi estuary views", "Relaxed evening walks"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Miramar+Beach+Goa"
      },
      {
        id: "dona-paula",
        name: "Dona Paula",
        region: "central",
        regionLabel: "Central Goa",
        description: "Scenic waterfront views.",
        image: "assets/images/destinations/spot-donapaula.webp",
        thingsToExplore: ["Iconic rocky sea viewpoint", "Arabian Sea & Zuari bay panorama", "Waterfront jetty walk"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Dona+Paula+Viewpoint+Goa"
      },

      // SOUTH GOA (5)
      {
        id: "palolem-beach",
        name: "Palolem Beach",
        region: "south",
        regionLabel: "South Goa",
        description: "Peaceful shores and chill vibes.",
        image: "assets/images/destinations/spot-palolem.webp",
        thingsToExplore: ["Crescent-shaped palm bay", "Calm waters & kayaking", "Sunset beach shacks"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Palolem+Beach+Goa"
      },
      {
        id: "agonda-beach",
        name: "Agonda Beach",
        region: "south",
        regionLabel: "South Goa",
        description: "Quiet coastal escape.",
        image: "assets/images/destinations/sunset-palms.webp",
        thingsToExplore: ["Serene uncrowded sands", "Scenic palm-fringed coastal road", "Peaceful sunset views"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Agonda+Beach+Goa"
      },
      {
        id: "colva-beach",
        name: "Colva Beach",
        region: "south",
        regionLabel: "South Goa",
        description: "Golden sands and clear waters.",
        image: "assets/images/destinations/spot-colva.webp",
        thingsToExplore: ["Wide white-sand shoreline", "Beachfront eateries", "Classic South Goa coastal drive"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Colva+Beach+Goa"
      },
      {
        id: "benaulim",
        name: "Benaulim",
        region: "south",
        regionLabel: "South Goa",
        description: "Relaxed beach destination.",
        image: "assets/images/destinations/spot-palolem.webp",
        thingsToExplore: ["Laid-back coastal atmosphere", "Authentic Goan seafood shacks", "Quiet palm-lined roads"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Benaulim+Beach+Goa"
      },
      {
        id: "cabo-de-rama-fort",
        name: "Cabo de Rama Fort",
        region: "south",
        regionLabel: "South Goa",
        description: "Historic fort with coastal views.",
        image: "assets/images/destinations/spot-donapaula.webp",
        thingsToExplore: ["Cliffside fort ruins & chapel", "Sweeping Arabian Sea vistas", "Scenic South Goa drive"],
        mapsUrl: "https://www.google.com/maps/search/?api=1&query=Cabo+de+Rama+Fort+Goa"
      }
    ],

    faqs: [
      {
        question: "What documents are needed for self-drive rental?",
        answer: "[Placeholder: Specify valid Driving License, ID proof, and age requirements.]"
      },
      {
        question: "Do you offer airport pickup & drop-off?",
        answer: "[Placeholder: Specify Dabolim (GOI) and Mopa (GOX) delivery terms and timings.]"
      },
      {
        question: "Is there a refundable security deposit?",
        answer: "[Placeholder: Specify exact refundable security deposit policy.]"
      },
      {
        question: "What is included in the rental price?",
        answer: "[Placeholder: Specify fuel policy, kilometer limits, and insurance coverage.]"
      }
    ]
  };

  function getBusinessData() {
    try {
      const saved = localStorage.getItem("car_castle_admin_data");
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_DATA, ...parsed };
      }
    } catch (_) {
      // Fallback to default data if storage is unavailable
    }
    return DEFAULT_DATA;
  }

  window.CAR_CASTLE_DATA = getBusinessData();
})();
