const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const MealPlan = require("../models/MealPlan");
const Notification = require("../models/Notification");

// Helpers
const getTodayStart = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};
const getTodayEnd = () => {
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  return today;
};

// GET all meal plans
router.get("/", authMiddleware, async (req, res) => {
  try {
    const mealPlans = await MealPlan.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(mealPlans);
  } catch (err) {
    console.error("Failed to fetch meal plans:", err);
    res.status(500).json({ message: "Failed to fetch meal plans" });
  }
});

// GET today’s meal plan (auto-create if missing)
router.get("/today", authMiddleware, async (req, res) => {
  try {
    const todayStart = getTodayStart();
    const todayEnd = getTodayEnd();

    let todayPlan = await MealPlan.findOne({
      userId: req.userId,
      date: { $gte: todayStart, $lte: todayEnd },
    });

    if (!todayPlan) {
      const defaultMeals = { breakfast: [], lunch: [], dinner: [], snacks: [] };
      todayPlan = new MealPlan({
        userId: req.userId,
        name: `Meal Plan ${todayStart.toISOString().slice(0, 10)}`,
        date: todayStart,
        meals: defaultMeals,
      });
      await todayPlan.save();

      await Notification.create({
        user: req.userId,
        category: "nutrition",
        title: "Meal Plan Auto-Created",
        message: "A meal plan for today was automatically created.",
        priority: "low",
        action: true,
      });
    }

    res.json(todayPlan);
  } catch (err) {
    console.error("Failed to fetch today's meal plan:", err);
    res.status(500).json({ message: "Failed to fetch today's meal plan" });
  }
});

// POST create meal plan
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, date, targetCalories, targetProtein, dietaryPreference, userInput, meals } = req.body;
    if (!name || !date) return res.status(400).json({ message: "Name and date are required" });

    const dateObj = new Date(date);
    dateObj.setHours(0, 0, 0, 0);

    const defaultMeals = { breakfast: [], lunch: [], dinner: [], snacks: [] };
    const fullMeals = { ...defaultMeals, ...meals };

    Object.keys(fullMeals).forEach((key) => {
      if (!Array.isArray(fullMeals[key])) fullMeals[key] = [];
      fullMeals[key] = fullMeals[key].map((meal) => ({
        name: meal.name || "Meal",
        description: meal.description || "",
        calories: meal.calories || 0,
        protein: meal.protein || 0,
        carbs: meal.carbs || 0,
        fat: meal.fat || 0,
        prep_time: meal.prep_time || 0,
        servings: meal.servings || 1,
        category_id: meal.category_id || 0,
        tags: meal.tags || [],
      }));
    });

    const newPlan = new MealPlan({
      userId: req.userId,
      name,
      date: dateObj,
      targetCalories: targetCalories || 0,
      targetProtein: targetProtein || 0,
      dietaryPreference: dietaryPreference || "",
      userInput: userInput || "",
      meals: fullMeals,
    });

    await newPlan.save();

    await Notification.create({
      user: req.userId,
      category: "nutrition",
      title: "Meal Plan Created",
      message: `Your meal plan "${name}" was successfully created.`,
      priority: "medium",
      action: true,
    });

    res.status(201).json({ mealPlan: newPlan });
  } catch (err) {
    console.error("Failed to create meal plan:", err);
    res.status(500).json({ message: "Failed to create meal plan" });
  }
});

// GET meal plan by ID
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const mealPlan = await MealPlan.findOne({ _id: req.params.id, userId: req.userId });
    if (!mealPlan) return res.status(404).json({ message: "Meal plan not found" });
    res.json(mealPlan);
  } catch (err) {
    console.error("Failed to fetch meal plan:", err);
    res.status(500).json({ message: "Failed to fetch meal plan" });
  }
});

// DELETE meal plan
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const deleted = await MealPlan.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: "Meal plan not found" });
    res.json({ message: "Meal plan deleted successfully" });
  } catch (err) {
    console.error("Failed to delete meal plan:", err);
    res.status(500).json({ message: "Failed to delete meal plan" });
  }
});

// PATCH add meal to plan
router.patch("/:id/meals", authMiddleware, async (req, res) => {
  try {
    const { mealType, meal } = req.body;
    const allowedTypes = ["breakfast", "lunch", "dinner", "snacks"];
    if (!mealType || !allowedTypes.includes(mealType))
      return res.status(400).json({ message: "Invalid meal type" });

    const mealPlan = await MealPlan.findOne({ _id: req.params.id, userId: req.userId });
    if (!mealPlan) return res.status(404).json({ message: "Meal plan not found" });

    const newMeal = {
      name: meal.name || "Meal",
      description: meal.description || meal.desc || "",
      calories: meal.calories || 0,
      protein: meal.protein || 0,
      carbs: meal.carbs || 0,
      fat: meal.fat || 0,
      prep_time: meal.prep_time || 0,
      servings: meal.servings || 1,
      category_id: meal.category_id || 0,
      tags: meal.tags || [],
    };

    if (!Array.isArray(mealPlan.meals[mealType])) mealPlan.meals[mealType] = [];
    mealPlan.meals[mealType].push(newMeal);
    await mealPlan.save();

    await Notification.create({
      user: req.userId,
      category: "nutrition",
      title: "Meal Added",
      message: `A meal was added to your ${mealType} on ${new Date(mealPlan.date).toLocaleDateString()}`,
      priority: "low",
      action: true,
    });

    res.json(mealPlan);
  } catch (err) {
    console.error("Failed to add meal to plan:", err);
    res.status(500).json({ message: "Failed to add meal to plan" });
  }
});

module.exports = router;
