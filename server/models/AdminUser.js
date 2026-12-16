const { mongoose } = require("../config/db");

const adminUserSchema = new mongoose.Schema(
  {
    adminId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["superadmin", "admin"], default: "admin" },
    status: { type: String, enum: ["active", "disabled"], default: "active" }
  },
  {
    collection: "admin_users",
    timestamps: true
  }
);

module.exports = mongoose.model("AdminUser", adminUserSchema);
