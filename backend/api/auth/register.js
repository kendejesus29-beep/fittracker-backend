const express = require("express");
const router = express.Router();
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// REGISTER
router.post("/register", async (req, res) => {
  console.log("REQ.BODY:", req.body); // debug

  try {
    const {
      fullName,
      username,
      email,
      password,
      age,
      weightKg,
      heightCm,
      dob,
      fitnessGoal
    } = req.body;

    // Validate required fields
    if (!fullName || !email || !password || !fitnessGoal) {
      return res.status(400).json({ message: "fullName, email, password, and fitnessGoal are required" });
    }

    // Check for existing email or username
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({ message: "Email or username already exists" });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = new User({
      fullName,
      username: username || fullName.split(" ")[0],
      email,
      passwordHash,
      age,
      weightKg,
      heightCm,
      dob,
      fitnessGoal
    });

    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
