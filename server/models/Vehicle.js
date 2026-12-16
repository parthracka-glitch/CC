const { mongoose } = require("../config/db");

const vehicleSchema = new mongoose.Schema(
  {
    vehicleId: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    brand: { type: String, default: "", trim: true },
    model: { type: String, default: "", trim: true },
    year: { type: Number, default: 2024 },
    registrationNumber: { type: String, default: "", trim: true },
    transmission: { type: String, default: "Manual / Auto", trim: true },
    fuelType: { type: String, default: "Petrol", trim: true },
    seats: { type: Number, required: true, min: 1, default: 5 },
    luggage: { type: Number, default: 2, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ["hatchbacks", "sedans", "suvs", "premium"],
      lowercase: true
    },
    categoryLabel: { type: String, required: true },
    dailyPrice: { type: Number, required: true, min: 1 },
    weekendPrice: { type: Number, default: null },
    image: { type: String, required: true },
    gallery: { type: [String], default: [] },
    description: { type: String, default: "", trim: true },
    features: { type: String, default: "", trim: true },
    available: { type: Boolean, default: true }
  },
  {
    collection: "vehicles",
    timestamps: true
  }
);

vehicleSchema.index({ category: 1, available: 1 });
vehicleSchema.index({ name: 1 });

module.exports = mongoose.model("Vehicle", vehicleSchema);
