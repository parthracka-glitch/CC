/* ==========================================================================
   Non-Destructive Initial Seed — The Car Castle, Goa
   Only seeds defaults if a collection is completely empty (0 documents).
   Never deletes or overwrites existing MongoDB records.
   ========================================================================== */

const bcrypt = require("bcryptjs");
const AdminUser = require("./models/AdminUser");
const Vehicle = require("./models/Vehicle");
const Setting = require("./models/Setting");

async function seedIfEmpty() {
  const adminCount = await AdminUser.countDocuments();
  if (adminCount === 0) {
    await AdminUser.create({
      adminId: "ADM-001",
      name: "Admin",
      email: "admin@thecarcastle.com",
      passwordHash: bcrypt.hashSync("CarCastle@2026", 10),
      role: "superadmin",
      status: "active"
    });
  }

  const settingCount = await Setting.countDocuments();
  if (settingCount === 0) {
    await Setting.create({
      key: "global",
      businessName: "The Car Castle",
      businessLogo: "assets/images/logo.png",
      contactPhone: "+91 8007837458 / +91 7867286682",
      whatsappNumber: "+91 87672 86682",
      email: "carcastle@gmail.com",
      address: "Verem, Reis Magos, Pin-403114, Goa, India"
    });
  }

  const vehicleCount = await Vehicle.countDocuments();
  if (vehicleCount === 0) {
    const initialVehicles = [
      ["maruti-swift", "Maruti Swift", "Maruti Suzuki", "Swift", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1299, "assets/images/cars/maruti-swift.webp", "Agile city & beach hopper with great mileage."],
      ["hyundai-i20", "Hyundai i20", "Hyundai", "i20", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1499, "assets/images/cars/hyundai-i20.webp", "Spacious premium hatchback for coastal drives."],
      ["honda-city", "Honda City", "Honda", "City", 2024, "sedans", "Sedans", "Automatic", "Petrol", 5, 2, 1999, "assets/images/cars/honda-city.webp", "Refined executive sedan for smooth highway cruising."],
      ["baleno", "Baleno", "Maruti Suzuki", "Baleno", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1599, "assets/images/cars/hyundai-i20.webp", "Comfortable cabin and effortless Goa parking."],
      ["verna", "Verna", "Hyundai", "Verna", 2024, "sedans", "Sedans", "Automatic", "Petrol", 5, 2, 1999, "assets/images/cars/honda-city.webp", "Sleek styling and plush comfort across North & South Goa."],
      ["dzire", "Dzire", "Maruti Suzuki", "Dzire", 2024, "sedans", "Sedans", "Manual / Auto", "Petrol", 5, 2, 1499, "assets/images/cars/sedan.webp", "Reliable compact sedan with generous boot space."],
      ["toyota-etios", "Toyota Etios", "Toyota", "Etios", 2023, "sedans", "Sedans", "Manual", "Diesel", 5, 2, 1299, "assets/images/cars/hatchback.webp", "Practical, roomy sedan ideal for airport pickups."],
      ["creta", "Creta", "Hyundai", "Creta", 2024, "suvs", "SUVs", "Manual / Auto", "Diesel", 5, 2, 2999, "assets/images/cars/suv.webp", "Goa's favourite 5-seater SUV for beaches and forts."],
      ["seltos", "Seltos", "Kia", "Seltos", 2024, "suvs", "SUVs", "Automatic", "Petrol", 5, 2, 2999, "assets/images/cars/suv.webp", "Bold crossover SUV with modern tech and comfort."],
      ["grand-vitara", "Grand Vitara", "Maruti Suzuki", "Grand Vitara", 2024, "suvs", "SUVs", "Automatic", "Hybrid", 5, 2, 3199, "assets/images/cars/suv.webp", "Hybrid-ready SUV built for long South Goa drives."],
      ["scorpio-n", "Scorpio-N", "Mahindra", "Scorpio-N", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4499, "assets/images/cars/suv.webp", "Commanding 7-seater SUV for family & group trips."],
      ["xuv700", "XUV700", "Mahindra", "XUV700", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4499, "assets/images/cars/premium-suv.webp", "Feature-packed 7-seater SUV with panoramic feel."],
      ["innova-crysta", "Innova Crysta", "Toyota", "Innova Crysta", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4999, "assets/images/cars/suv.webp", "Ultra-comfortable 7-seater MPV for group travel."],
      ["tempo-traveller", "Tempo Traveller", "Force", "Traveller", 2023, "suvs", "SUVs", "Manual", "Diesel", 12, 3, 5999, "assets/images/cars/tempo-traveller.svg", "Spacious 12-seater van for large Goa groups."],
      ["innova-hycross", "Innova Hycross", "Toyota", "Innova Hycross", 2024, "premium", "Premium Cars", "Automatic", "Hybrid", 7, 3, 6499, "assets/images/cars/suv.webp", "Next-gen hybrid 7-seater with lounge-like comfort."],
      ["mercedes-c-class", "Mercedes C-Class", "Mercedes-Benz", "C-Class", 2024, "premium", "Premium Cars", "Automatic", "Petrol", 5, 2, 8999, "assets/images/cars/mercedes-c-class.webp", "Luxury sedan for weddings, VIP stays, and coastal drives."],
      ["bmw-3-series", "BMW 3 Series", "BMW", "3 Series", 2024, "premium", "Premium Cars", "Automatic", "Petrol", 5, 2, 9999, "assets/images/cars/mercedes-c-class.webp", "Sporty German luxury sedan for unforgettable Goa drives."],
      ["fortuner", "Fortuner", "Toyota", "Fortuner", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 7499, "assets/images/cars/suv.webp", "Iconic 7-seater flagship SUV with commanding presence."],
      ["fortuner-legender", "Toyota Fortuner Legender", "Toyota", "Fortuner Legender", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 8999, "assets/images/cars/premium-suv.webp", "Executive dual-tone 7-seater SUV for luxury travel."],
      ["land-rover-defender", "Land Rover Defender", "Land Rover", "Defender", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 12999, "assets/images/cars/land-rover-defender.webp", "Ultimate luxury 4x4 flagship for the finest Goa experience."]
    ];

    const docs = initialVehicles.map((v, idx) => ({
      vehicleId: `VEH-${String(idx + 1).padStart(3, "0")}`,
      slug: v[0],
      name: v[1],
      brand: v[2],
      model: v[3],
      year: v[4],
      category: v[5],
      categoryLabel: v[6],
      transmission: v[7],
      fuelType: v[8],
      seats: v[9],
      luggage: v[10],
      dailyPrice: v[11],
      image: v[12],
      description: v[13],
      available: true
    }));

    await Vehicle.insertMany(docs);
  }
}

module.exports = { seedIfEmpty };
