const { mongoose } = require("../config/db");

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true },
    businessName: { type: String, default: "The Car Castle" },
    businessLogo: { type: String, default: "" },
    contactPhone: { type: String, default: "+91 87672 86682" },
    email: { type: String, default: "info@thecarcastle.com" },
    whatsappNumber: { type: String, default: "+91 87672 86682" },
    address: { type: String, default: "Goa, India" },
    instagramUrl: { type: String, default: "" },
    facebookUrl: { type: String, default: "" },
    youtubeUrl: { type: String, default: "" }
  },
  {
    collection: "settings",
    timestamps: true
  }
);

module.exports = mongoose.model("Setting", settingSchema);
