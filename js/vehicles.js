/* ==========================================================================
   20-Vehicle Fleet Dataset — The Car Castle, Goa
   Placeholder entries ready to be replaced with actual fleet details or
   connected to the future Admin Dashboard.
   ========================================================================== */

(function () {
  const DEFAULT_VEHICLES = [
    // Row 1
    {
      id: "maruti-swift",
      name: "Maruti Swift",
      category: "hatchbacks",
      categoryLabel: "Hatchbacks",
      description: "Agile city & beach hopper with great mileage.",
      seats: 5,
      luggage: 2,
      transmission: "Manual / Auto",
      pricePerDay: 1299,
      priceLabel: "From ₹1,299/day",
      image: "assets/images/cars/maruti-swift.webp",
      available: true
    },
    {
      id: "hyundai-i20",
      name: "Hyundai i20",
      category: "hatchbacks",
      categoryLabel: "Hatchbacks",
      description: "Spacious premium hatchback for coastal drives.",
      seats: 5,
      luggage: 2,
      transmission: "Manual / Auto",
      pricePerDay: 1499,
      priceLabel: "From ₹1,499/day",
      image: "assets/images/cars/hyundai-i20.webp",
      available: true
    },
    {
      id: "honda-city",
      name: "Honda City",
      category: "sedans",
      categoryLabel: "Sedans",
      description: "Refined executive sedan for smooth highway cruising.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 1999,
      priceLabel: "From ₹1,999/day",
      image: "assets/images/cars/honda-city.webp",
      available: true
    },
    {
      id: "baleno",
      name: "Baleno",
      category: "hatchbacks",
      categoryLabel: "Hatchbacks",
      description: "Comfortable cabin and effortless Goa parking.",
      seats: 5,
      luggage: 2,
      transmission: "Manual / Auto",
      pricePerDay: 1599,
      priceLabel: "From ₹1,599/day",
      image: "assets/images/cars/hyundai-i20.webp",
      available: true
    },

    // Row 2
    {
      id: "verna",
      name: "Verna",
      category: "sedans",
      categoryLabel: "Sedans",
      description: "Sleek styling and plush comfort across North & South Goa.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 1999,
      priceLabel: "From ₹1,999/day",
      image: "assets/images/cars/honda-city.webp",
      available: true
    },
    {
      id: "dzire",
      name: "Dzire",
      category: "sedans",
      categoryLabel: "Sedans",
      description: "Reliable compact sedan with generous boot space.",
      seats: 5,
      luggage: 2,
      transmission: "Manual / Auto",
      pricePerDay: 1499,
      priceLabel: "From ₹1,499/day",
      image: "assets/images/cars/sedan.webp",
      available: true
    },
    {
      id: "toyota-etios",
      name: "Toyota Etios",
      category: "sedans",
      categoryLabel: "Sedans",
      description: "Practical, roomy sedan ideal for airport pickups.",
      seats: 5,
      luggage: 2,
      transmission: "Manual",
      pricePerDay: 1299,
      priceLabel: "From ₹1,299/day",
      image: "assets/images/cars/hatchback.webp",
      available: true
    },
    {
      id: "creta",
      name: "Creta",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Goa's favourite 5-seater SUV for beaches and forts.",
      seats: 5,
      luggage: 2,
      transmission: "Manual / Auto",
      pricePerDay: 2999,
      priceLabel: "From ₹2,999/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },

    // Row 3
    {
      id: "seltos",
      name: "Seltos",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Bold crossover SUV with modern tech and comfort.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 2999,
      priceLabel: "From ₹2,999/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "grand-vitara",
      name: "Grand Vitara",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Hybrid-ready SUV built for long South Goa drives.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 3199,
      priceLabel: "From ₹3,199/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "scorpio-n",
      name: "Scorpio-N",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Commanding 7-seater SUV for family & group trips.",
      seats: 7,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 4499,
      priceLabel: "From ₹4,499/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "xuv700",
      name: "XUV700",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Feature-packed 7-seater SUV with panoramic feel.",
      seats: 7,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 4499,
      priceLabel: "From ₹4,499/day",
      image: "assets/images/cars/premium-suv.webp",
      available: true
    },

    // Row 4
    {
      id: "innova-crysta",
      name: "Innova Crysta",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Ultra-comfortable 7-seater MPV for group travel.",
      seats: 7,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 4999,
      priceLabel: "From ₹4,999/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "tempo-traveller",
      name: "Tempo Traveller",
      category: "suvs",
      categoryLabel: "SUVs",
      description: "Spacious 12-seater van for large Goa groups.",
      seats: 12,
      luggage: 3,
      transmission: "Manual",
      pricePerDay: 5999,
      priceLabel: "From ₹5,999/day",
      image: "assets/images/cars/tempo-traveller.svg",
      available: true
    },
    {
      id: "innova-hycross",
      name: "Innova Hycross",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Next-gen hybrid 7-seater with lounge-like comfort.",
      seats: 7,
      luggage: 3,
      transmission: "Automatic",
      pricePerDay: 6499,
      priceLabel: "From ₹6,499/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "mercedes-c-class",
      name: "Mercedes C-Class",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Luxury sedan for weddings, VIP stays, and coastal drives.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 8999,
      priceLabel: "From ₹8,999/day",
      image: "assets/images/cars/mercedes-c-class.webp",
      available: true
    },

    // Row 5
    {
      id: "bmw-3-series",
      name: "BMW 3 Series",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Sporty German luxury sedan for unforgettable Goa drives.",
      seats: 5,
      luggage: 2,
      transmission: "Automatic",
      pricePerDay: 9999,
      priceLabel: "From ₹9,999/day",
      image: "assets/images/cars/mercedes-c-class.webp",
      available: true
    },
    {
      id: "fortuner",
      name: "Fortuner",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Iconic 7-seater flagship SUV with commanding presence.",
      seats: 7,
      luggage: 3,
      transmission: "Automatic",
      pricePerDay: 7499,
      priceLabel: "From ₹7,499/day",
      image: "assets/images/cars/suv.webp",
      available: true
    },
    {
      id: "fortuner-legender",
      name: "Toyota Fortuner Legender",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Executive dual-tone 7-seater SUV for luxury travel.",
      seats: 7,
      luggage: 3,
      transmission: "Automatic",
      pricePerDay: 8999,
      priceLabel: "From ₹8,999/day",
      image: "assets/images/cars/premium-suv.webp",
      available: true
    },
    {
      id: "land-rover-defender",
      name: "Land Rover Defender",
      category: "premium",
      categoryLabel: "Premium Cars",
      description: "Ultimate luxury 4x4 flagship for the finest Goa experience.",
      seats: 7,
      luggage: 3,
      transmission: "Automatic",
      pricePerDay: 12999,
      priceLabel: "From ₹12,999/day",
      image: "assets/images/cars/land-rover-defender.webp",
      available: true
    }
  ];

  function loadVehicles() {
    try {
      const saved = localStorage.getItem("car_castle_vehicles_data");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (_) {
      // Ignore storage errors
    }
    return DEFAULT_VEHICLES;
  }

  window.CAR_CASTLE_VEHICLES = loadVehicles();
})();
