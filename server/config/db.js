/* ==========================================================================
   MongoDB Atlas Connection (Mongoose) — The Car Castle, Goa
   ========================================================================== */

const mongoose = require("mongoose");

let isConnected = false;

async function connectDB() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const mongoUrl = process.env.MONGO_URL;
  const dbName = process.env.DB_NAME || "car_castle_goa";

  if (!mongoUrl || mongoUrl.includes("YOUR_ROTATED_MONGODB_ATLAS_CONNECTION_STRING")) {
    throw new Error(
      "MONGO_URL is not configured in .env. Please set your MongoDB Atlas connection string."
    );
  }

  try {
    await mongoose.connect(mongoUrl, {
      dbName,
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000
    });

    isConnected = true;
    console.log(`Connected to MongoDB Atlas database: ${dbName}`);
    return mongoose.connection;
  } catch (err) {
    isConnected = false;
    console.error("MongoDB Atlas connection failed:", err.message);
    throw err;
  }
}

mongoose.connection.on("disconnected", () => {
  isConnected = false;
  console.warn("MongoDB Atlas disconnected.");
});

mongoose.connection.on("error", (err) => {
  console.error("MongoDB Atlas connection error:", err.message);
});

module.exports = { connectDB, mongoose };
