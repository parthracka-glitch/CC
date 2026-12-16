const { mongoose } = require("../config/db");

const enquirySchema = new mongoose.Schema(
  {
    enquiryId: { type: String, required: true, unique: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: "", trim: true, lowercase: true },
    preferredCar: { type: String, required: true, trim: true },
    pickupDate: { type: String, default: "" },
    dropoffDate: { type: String, default: "" },
    pickupLocation: { type: String, default: "Goa", trim: true },
    dropoffLocation: { type: String, default: "", trim: true },
    message: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["New", "Contacted", "Completed", "Confirmed", "Closed"],
      default: "New"
    }
  },
  {
    collection: "enquiries",
    timestamps: { createdAt: "submittedAt", updatedAt: "updatedAt" }
  }
);

enquirySchema.index({ status: 1, submittedAt: -1 });
enquirySchema.index({ phone: 1, preferredCar: 1, pickupDate: 1 });

module.exports = mongoose.model("Enquiry", enquirySchema);
