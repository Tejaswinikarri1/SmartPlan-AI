const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/smartplan";
  try {
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected");
    console.log(`📦 Database: ${mongoose.connection.name}`);
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message);
    console.error("\nCheck your .env file:");
    console.error("  MONGODB_URI=mongodb://localhost:27017/smartplan");
  }
}

module.exports = { connectDB };
