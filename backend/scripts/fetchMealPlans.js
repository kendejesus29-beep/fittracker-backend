const connectDB = require("../config/db");
const mongoose = require("mongoose");

(async () => {
  try {
    // Use existing connect helper so it logs same messages / uses same URI
    await connectDB();

    // Load model after connection
    const MealPlan = require("../models/MealPlan");

    const plans = await MealPlan.find({}).lean();
    if (!plans || plans.length === 0) {
      console.log("No meal plans found in the database.");
    } else {
      console.log(`Found ${plans.length} meal plan(s):`);
      console.log(JSON.stringify(plans, null, 2));
    }
  } catch (err) {
    console.error("Error fetching meal plans:", err);
  } finally {
    try {
      await mongoose.disconnect();
    } catch (e) {}
    process.exit(0);
  }
})();
