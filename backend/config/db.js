const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    // 🎯 FIX: Replaced hardcoded string with process.env.MONGO_URI
    // This allows the connection to be dynamic based on your .env file
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected Successfully!");
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;