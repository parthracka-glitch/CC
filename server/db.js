/* ==========================================================================
   SQLite Database Layer (Node 24 built-in node:sqlite) — The Car Castle, Goa
   ========================================================================== */

const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const bcrypt = require("bcryptjs");

const DATA_DIR = path.join(__dirname, "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "carcastle.db");
const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    year INTEGER DEFAULT 2024,
    registration_number TEXT DEFAULT '',
    category TEXT NOT NULL,
    category_label TEXT NOT NULL,
    transmission TEXT NOT NULL DEFAULT 'Manual / Auto',
    fuel_type TEXT NOT NULL DEFAULT 'Petrol',
    seats INTEGER NOT NULL DEFAULT 5,
    luggage INTEGER NOT NULL DEFAULT 2,
    daily_price INTEGER NOT NULL,
    weekend_price INTEGER DEFAULT NULL,
    image TEXT NOT NULL,
    gallery_json TEXT NOT NULL DEFAULT '[]',
    description TEXT NOT NULL DEFAULT '',
    features TEXT NOT NULL DEFAULT '',
    available INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    enquiry_code TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    preferred_car TEXT NOT NULL,
    pickup_date TEXT NOT NULL DEFAULT '',
    dropoff_date TEXT NOT NULL DEFAULT '',
    pickup_location TEXT NOT NULL DEFAULT 'Goa',
    dropoff_location TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'New',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

function seedInitialData() {
  // 1. Seed default Admin User if none exists
  const adminCount = db.prepare("SELECT COUNT(*) AS count FROM admin_users").get().count;
  if (adminCount === 0) {
    const hash = bcrypt.hashSync("CarCastle@2026", 10);
    db.prepare(
      "INSERT INTO admin_users (name, email, password_hash) VALUES (?, ?, ?)"
    ).run("Admin", "admin@thecarcastle.com", hash);
  }

  // 2. Seed initial 20 Vehicles if empty
  const vehicleCount = db.prepare("SELECT COUNT(*) AS count FROM vehicles").get().count;
  if (vehicleCount === 0) {
    const initialVehicles = [
      ["maruti-swift", "Maruti Swift", "Maruti Suzuki", "Swift", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1299, "assets/images/cars/hatchback.webp", "Agile city & beach hopper with great mileage."],
      ["hyundai-i20", "Hyundai i20", "Hyundai", "i20", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1499, "assets/images/cars/sedan.webp", "Spacious premium hatchback for coastal drives."],
      ["honda-city", "Honda City", "Honda", "City", 2024, "sedans", "Sedans", "Automatic", "Petrol", 5, 2, 1999, "assets/images/cars/hatchback.webp", "Refined executive sedan for smooth highway cruising."],
      ["baleno", "Baleno", "Maruti Suzuki", "Baleno", 2024, "hatchbacks", "Hatchbacks", "Manual / Auto", "Petrol", 5, 2, 1599, "assets/images/cars/premium-suv.webp", "Comfortable cabin and effortless Goa parking."],
      ["verna", "Verna", "Hyundai", "Verna", 2024, "sedans", "Sedans", "Automatic", "Petrol", 5, 2, 1999, "assets/images/cars/sedan.webp", "Sleek styling and plush comfort across North & South Goa."],
      ["dzire", "Dzire", "Maruti Suzuki", "Dzire", 2024, "sedans", "Sedans", "Manual / Auto", "Petrol", 5, 2, 1499, "assets/images/cars/sedan.webp", "Reliable compact sedan with generous boot space."],
      ["toyota-etios", "Toyota Etios", "Toyota", "Etios", 2023, "sedans", "Sedans", "Manual", "Diesel", 5, 2, 1299, "assets/images/cars/hatchback.webp", "Practical, roomy sedan ideal for airport pickups."],
      ["creta", "Creta", "Hyundai", "Creta", 2024, "suvs", "SUVs", "Manual / Auto", "Diesel", 5, 2, 2999, "assets/images/cars/suv.webp", "Goa's favourite 5-seater SUV for beaches and forts."],
      ["seltos", "Seltos", "Kia", "Seltos", 2024, "suvs", "SUVs", "Automatic", "Petrol", 5, 2, 2999, "assets/images/cars/suv.webp", "Bold crossover SUV with modern tech and comfort."],
      ["grand-vitara", "Grand Vitara", "Maruti Suzuki", "Grand Vitara", 2024, "suvs", "SUVs", "Automatic", "Hybrid", 5, 2, 3199, "assets/images/cars/sedan.webp", "Hybrid-ready SUV built for long South Goa drives."],
      ["scorpio-n", "Scorpio-N", "Mahindra", "Scorpio-N", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4499, "assets/images/cars/suv.webp", "Commanding 7-seater SUV for family & group trips."],
      ["xuv700", "XUV700", "Mahindra", "XUV700", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4499, "assets/images/cars/premium-suv.webp", "Feature-packed 7-seater SUV with panoramic feel."],
      ["innova-crysta", "Innova Crysta", "Toyota", "Innova Crysta", 2024, "suvs", "SUVs", "Automatic", "Diesel", 7, 2, 4999, "assets/images/cars/suv.webp", "Ultra-comfortable 7-seater MPV for group travel."],
      ["tempo-traveller", "Tempo Traveller", "Force", "Traveller", 2023, "suvs", "SUVs", "Manual", "Diesel", 12, 3, 5999, "assets/images/cars/suv.webp", "Spacious 12-seater van for large Goa groups."],
      ["innova-hycross", "Innova Hycross", "Toyota", "Innova Hycross", 2024, "premium", "Premium Cars", "Automatic", "Hybrid", 7, 3, 6499, "assets/images/cars/suv.webp", "Next-gen hybrid 7-seater with lounge-like comfort."],
      ["mercedes-c-class", "Mercedes C-Class", "Mercedes-Benz", "C-Class", 2024, "premium", "Premium Cars", "Automatic", "Petrol", 5, 2, 8999, "assets/images/cars/sedan.webp", "Luxury sedan for weddings, VIP stays, and coastal drives."],
      ["bmw-3-series", "BMW 3 Series", "BMW", "3 Series", 2024, "premium", "Premium Cars", "Automatic", "Petrol", 5, 2, 9999, "assets/images/cars/sedan.webp", "Sporty German luxury sedan for unforgettable Goa drives."],
      ["fortuner", "Fortuner", "Toyota", "Fortuner", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 7499, "assets/images/cars/suv.webp", "Iconic 7-seater flagship SUV with commanding presence."],
      ["fortuner-legender", "Toyota Fortuner Legender", "Toyota", "Fortuner Legender", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 8999, "assets/images/cars/premium-suv.webp", "Executive dual-tone 7-seater SUV for luxury travel."],
      ["land-rover-defender", "Land Rover Defender", "Land Rover", "Defender", 2024, "premium", "Premium Cars", "Automatic", "Diesel", 7, 3, 12999, "assets/images/cars/suv.webp", "Ultimate luxury 4x4 flagship for the finest Goa experience."]
    ];

    const insertStmt = db.prepare(`
      INSERT INTO vehicles (
        slug, name, brand, model, year, category, category_label,
        transmission, fuel_type, seats, luggage, daily_price, image, description, available
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    for (const v of initialVehicles) {
      insertStmt.run(...v);
    }
  }

  // 3. Seed default Settings if empty
  const settingsCount = db.prepare("SELECT COUNT(*) AS count FROM settings").get().count;
  if (settingsCount === 0) {
    const defaults = {
      businessName: "The Car Castle",
      businessLogo: "",
      contactPhone: "+91 87672 86682",
      whatsappNumber: "+91 87672 86682",
      email: "info@thecarcastle.com",
      address: "Goa, India",
      instagramUrl: "",
      facebookUrl: "",
      youtubeUrl: ""
    };
    const setStmt = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(defaults)) {
      setStmt.run(k, String(v));
    }
  }
}

seedInitialData();

module.exports = { db };
