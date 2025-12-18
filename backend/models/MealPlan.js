const mongoose = require("mongoose");

const MealSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  calories: { type: Number },
  protein: { type: Number },
  carbs: { type: Number },
  fat: { type: Number },
  prep_time: { type: Number },
  servings: { type: Number },
  category_id: { type: Number },
  tags: [{ type: String }],
}, { _id: false }); // Embedded document, no separate _id

const MealPlanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  name: { type: String, required: true },
  date: { type: Date, required: true, default: Date.now },
  targetCalories: { type: Number, default: 2000 },
  targetProtein: { type: Number, default: 120 },
  dietaryPreference: { type: String, default: "Balanced" },
  userInput: { type: String, default: "" },
  meals: {
    breakfast: [MealSchema],
    lunch: [MealSchema],
    dinner: [MealSchema],
    snacks: [MealSchema],
  },
}, { timestamps: true });

module.exports = mongoose.model("MealPlan", MealPlanSchema);
