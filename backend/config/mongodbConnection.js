const mongoose = require("mongoose");

async function createMongodbConnection() {
  const mongodbServerUrl = process.env.MONGO_URL;

  if (!mongodbServerUrl) {
    throw new Error("MONGO_URL is not configured in backend/.env");
  }

  try {
    await mongoose.connect(mongodbServerUrl);
    console.log("✅ Connected with MongoDB");
  } catch (error) {
    console.log("❌ MongoDB Connection Failed:", error.message);
    throw error;
  }
}

module.exports = createMongodbConnection;