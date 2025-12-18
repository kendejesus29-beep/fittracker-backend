const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto"); 
const nodemailer = require("nodemailer");
const User = require("../models/User");

// --------------------
// AUTH MIDDLEWARE
// --------------------
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secretkey");
    req.userId = decoded.id;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// --------------------
// FORGOT PASSWORD
// --------------------
router.post("/forgot-password", async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: "User with this email does not exist" });
    }

    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error("❌ ERROR: Email credentials missing in .env");
      return res.status(500).json({ message: "Email service not configured" });
    }

    const resetToken = crypto.randomBytes(20).toString("hex");
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; 
    await user.save();

    // ✅ FIXED: CHANGED FROM ETHEREAL TO GMAIL
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER, // velasquezkenneth17@gmail.com
        pass: process.env.EMAIL_PASS, // pptnxnomrbfpbkcu
      },
    });

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    const mailOptions = {
      from: `"FitTracker Support" <${process.env.EMAIL_USER}>`,
      to: user.email, // DYNAMIC: Sends to the user who typed their email
      subject: "Reset Your FitTracker Password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #4f46e5; text-align: center;">FitTracker</h2>
          <p>Hi ${user.fullName},</p>
          <p>You requested a password reset. Click the button below to set a new password. This link expires in 1 hour.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 14px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Reset Password</a>
          </div>
          <p style="color: #64748b; font-size: 12px; text-align: center;">If you did not request this, please ignore this email.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    
    console.log(`✅ Reset email sent to: ${user.email}`);
    
    return res.json({ 
      message: "Success! Reset link sent to your Gmail inbox." 
    });
  } catch (err) {
    console.error("❌ GMAIL ERROR:", err.message);
    next(err); 
  }
});

// --------------------
// RESET PASSWORD (POST)
// --------------------
router.post("/reset-password/:token", async (req, res) => {
  try {
    const { password } = req.body;
    const user = await User.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Token is invalid or has expired" });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);
    
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ message: "Password updated successfully!" });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// --------------------
// REGISTER
// --------------------
router.post("/register", async (req, res) => {
  try {
    const { fullName, username, email, password, age, weightKg, heightCm, dob, fitnessGoal } = req.body;
    
    if (!fullName || !email || !password || !fitnessGoal) {
      return res.status(400).json({ message: "Required fields missing" });
    }
    
    const existingUser = await User.findOne({ $or: [{ email: email.toLowerCase() }, { username }] });
    if (existingUser) return res.status(400).json({ message: "Email or username exists" });

    const passwordHash = await bcrypt.hash(password, 10);
    
    const newUser = new User({
      fullName,
      username: username || fullName.split(" ")[0],
      email: email.toLowerCase(),
      passwordHash,
      age, weightKg, heightCm, dob, fitnessGoal,
      completedWorkouts: [], 
      achievements: [], 
      nutritionTracking: { currentWaterMl: 0, dailyWaterGoalMl: 2500 },
      stats: { workouts: 0, calories: 0, timeSpent: 0, water: 0 }
    });

    await newUser.save();
    return res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("❌ REGISTER ERROR:", err.message);
    return res.status(500).json({ message: "Server error during registration" });
  }
});

// --------------------
// LOGIN
// --------------------
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "secretkey", { expiresIn: "7d" });
    return res.json({ token, user });
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

// --------------------
// GET ME
// --------------------
router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("-passwordHash -__v");
    return res.json(user);
  } catch (err) {
    return res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;