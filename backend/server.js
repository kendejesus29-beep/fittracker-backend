require("dotenv").config();
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const connectDB = require("./config/db");

/* =======================
    ROUTES
======================= */
const authRouter = require("./routes/auth");
const mealPlansRouter = require("./routes/mealPlans");
const recipesRouter = require("./routes/recipes");
const workoutsRouter = require("./routes/workouts");
const notificationsRouter = require("./routes/notifications");
const nutritionRouter = require("./routes/nutrition"); 

/* =======================
    APP
======================= */
const app = express();
const PORT = process.env.PORT || 5000;

/* =======================
    MIDDLEWARE
======================= */
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173", // Use env variable for flexibility
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

/* =======================
    DATABASE
======================= */
connectDB();

/* =======================
    API ROUTES
======================= */
app.use("/api/auth", authRouter);
app.use("/api/mealPlans", mealPlansRouter);
app.use("/api/recipes", recipesRouter);
app.use("/api/workouts", workoutsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/nutrition", nutritionRouter); 

/* =======================
    HEALTH CHECK
======================= */
app.get("/", (req, res) => {
  res.send("🔥 Fitness API is running...");
});

/* =======================
    404 HANDLER (LAST)
======================= */
// This catches any request that doesn't match the routes above
app.use((req, res) => {
  console.warn(`⚠️ 404 Warning: ${req.method} ${req.url} not found`);
  res.status(404).json({ error: "Route not found" });
});

/* =======================
    GLOBAL ERROR HANDLER
======================= */
app.use((err, req, res, next) => {
  // Enhanced logging to see the exact error (like Ethereal/Gmail failures)
  console.error("❌ SERVER ERROR DETAILS:", {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  }); 
  
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
    // Useful for debugging backend crashes in the browser console
    error: process.env.NODE_ENV === 'development' ? err.stack : {} 
  });
});

/* =======================
    START SERVER
======================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📡 API Endpoints prefixed with /api/...`);
});

module.exports = app;