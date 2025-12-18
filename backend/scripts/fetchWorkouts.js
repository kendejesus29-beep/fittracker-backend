fetchWorkouts.js
const connectDB = require("../config/db");
const mongoose = require("mongoose");
const axios = require("axios");

(async () => {
  try {
    // 1️⃣ Connect to MongoDB
    await connectDB();

    const Workout = require("../models/Workout");

    // 2️⃣ Fetch workouts from Firebase
    const res = await axios.get(
      "https://api-qa-workout-default-rtdb.firebaseio.com/workouts.json"
    );

    const data = res.data || {};
    const workouts = Object.values(data).filter(Boolean);

    if (!workouts.length) {
      console.log("No workouts found in external API.");
      return;
    }

    // 3️⃣ Loop through workouts
    for (const w of workouts) {
      // Check if workout already exists
      const exists = await Workout.findOne({
        name: w.name?.trim(),
        category: w.category?.toLowerCase(),
      });

      if (!exists) {
        // Map exercises correctly with duration
        const exercises = (w.exercises || []).map((ex) => {
          if (typeof ex === "string") return { name: ex, duration: 60 };
          // If exercise is an object {name, duration}
          return {
            name: ex.name || "Exercise",
            duration: Number(ex.duration) || 60,
          };
        });

        // Create workout in MongoDB
        await Workout.create({
          name: w.name?.trim() || "Unnamed Workout",
          category: w.category?.toLowerCase() || "custom",
          duration: Number(w.duration) || 0, // total minutes
          calories: Number(w.calories) || 0,
          intensity: ["Low", "Medium", "High"].includes(w.intensity)
            ? w.intensity
            : "Medium",
          exercises,
        });

        console.log(`✅ Saved workout: ${w.name}`);
      } else {
        console.log(`ℹ️ Workout already exists: ${w.name}`);
      }
    }

    console.log("🎉 Workout fetch completed.");
  } catch (err) {
    console.error("Error fetching workouts:", err);
  } finally {
    try {
      await mongoose.disconnect();
    } catch (e) {}
    process.exit(0);
  }
})();
