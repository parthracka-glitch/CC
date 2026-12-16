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
        name: "Dhruv Uthra",
        quote:
          "“Very good service. Easy and hassle-free delivery and pickup from the airport. The car was almost new. Good options to choose from.”",
        avatar: "assets/images/testimonials/arjun.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Self-Drive Car",
        location: "Goa Airport"
      },
      {
        name: "Rishab Sharma",
        quote:
          "“I rented a Hyundai Creta from Manoj Ji for 5 days. The car was neat, clean, well-maintained, and in excellent condition. Wonderful experience.”",
        avatar: "assets/images/testimonials/review-candolim.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Hyundai Creta",
        location: "Goa"
      },
      {
        name: "Makeup By Nureen",
        quote:
          "“Excellent service! The car was very clean and neat, arrived right on time, handed over smoothly, and there were absolutely no hidden or extra charges.”",
        avatar: "assets/images/testimonials/riya.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Self-Drive Car",
        location: "Goa"
      },
      {
        name: "Verified Customer",
        quote:
          "“Very well coordinated, well-maintained car, excellent pickup drop service, last minute savior. Very clean in terms and conditions.”",
        avatar: "assets/images/testimonials/review-swift.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Maruti Swift",
        location: "Goa"
      },
      {
        name: "Candolim Guest",
        quote:
          "“Exceptional service. Car in well maintained condition. Smooth hassle free service. I recommend Manoj and Car Castle to all staying in or around Candolim - Nerul.”",
        avatar: "assets/images/testimonials/review-candolim.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Self-Drive Car",
        location: "Candolim - Nerul"
      },
      {
        name: "Aman Abac",
        quote:
          "“Very timely service, pickup and drop destination was different, but it was nice of Kabir bhai who easily managed it, highly recommend.”",
        avatar: "assets/images/testimonials/sneha.webp",
        rating: 5,
        verified: true,
        isGoogleReview: true,
        vehicle: "Self-Drive Car",
        location: "Goa"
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
        icon: "doc",
        question: "What documents are needed for self-drive rental?",
        answer:
          "You need a valid original Driving License (or International Driving Permit for foreign nationals) along with a valid government ID proof such as Aadhaar Card or Passport for verification."
      },
      {
        icon: "plane",
        question: "Do you offer airport pickup & drop-off?",
        answer:
          "Yes, pickup and drop-off coordination is available for Dabolim Airport (GOI), Manohar International Airport (GOX) Mopa, and key Goa locations. Contact us on WhatsApp to confirm availability and delivery details for your flight."
      },
      {
        icon: "shield",
        question: "Is there a refundable security deposit?",
        answer:
          "Yes, a standard refundable security deposit applies at vehicle handover and is refunded upon safe return of the vehicle. Exact terms depend on the selected car category — reach out on WhatsApp for details."
      },
      {
        icon: "rupee",
        question: "What is included in the rental price?",
        answer:
          "Your rental covers the vehicle for the agreed duration with transparent pricing and no hidden charges. Fuel, tolls, and any optional add-ons are communicated clearly before booking."
      },
      {
        icon: "calendar",
        question: "Can I cancel or modify my booking?",
        answer:
          "Yes, booking modifications or cancellations can be requested prior to your scheduled pickup. Please message our Goa team on WhatsApp with your booking details for assistance."
      },
      {
        icon: "user",
        question: "Is there a minimum age requirement?",
        answer:
          "Drivers must meet the legal minimum age and hold a valid full driving license. Specific age and license-vintage requirements may vary by vehicle category."
      },
      {
        icon: "clock",
        question: "Can I extend my rental duration?",
        answer:
          "Rental extensions are possible subject to vehicle availability. Simply contact our support team on WhatsApp before your scheduled drop-off time to confirm."
      },
      {
        icon: "wrench",
        question: "What happens in case of a vehicle breakdown?",
        answer:
          "Our 24x7 support team assists with roadside coordination and vehicle support across Goa so your trip stays smooth and stress-free."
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
