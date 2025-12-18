const express = require("express");
const axios = require("axios");
const router = express.Router();

const auth = require("../middleware/authMiddleware");
const User = require("../models/User");

// Utility to fetch ALL workouts from Firebase
const fetchAllWorkouts = async () => {
    const firebaseRes = await axios.get(
        "https://api-qa-workout-default-rtdb.firebaseio.com/workouts.json"
    );
    const data = firebaseRes.data || {};
    return Object.values(data);
};

/* ======================================================
    1. GET SUGGESTED WORKOUTS (STAYS ON TOP)
   ====================================================== */
router.get("/suggested/for-user", auth, async (req, res) => {
    try {
        const userId = req.userId;

        // Fetch User with multiple potential goal fields to be safe
        const user = await User.findById(userId).select('goals fitnessGoal');
        if (!user) {
            return res.status(404).json({ message: "User not found." });
        }

        // Combine both fitnessGoal (string) and goals (array) into a searchable list
        let userGoals = [];
        if (user.fitnessGoal) userGoals.push(user.fitnessGoal.toLowerCase());
        if (user.goals && Array.isArray(user.goals)) {
            userGoals = [...userGoals, ...user.goals.map(goal => goal.toLowerCase())];
        }
        
        // Default suggestions if no goals are set
        if (userGoals.length === 0) {
            userGoals.push("cardio", "strength", "flexibility"); 
        }

        const allWorkouts = await fetchAllWorkouts();

        // Filter workouts whose category matches any of the user's goals
        const suggested = allWorkouts.filter(w => {
            const workoutCategory = w.category?.toLowerCase();
            if (!workoutCategory) return false;
            return userGoals.some(goal => workoutCategory.includes(goal));
        });
        
        const shuffled = suggested.sort(() => 0.5 - Math.random());
        const limitedSuggestions = shuffled.slice(0, 3);
        
        res.json(limitedSuggestions);

    } catch (err) {
        console.error("❌ Suggested workout fetch error:", err.message);
        res.status(500).json({ error: "Failed to fetch suggested workouts" });
    }
});

/* ======================================================
    2. GET WORKOUTS BY CATEGORY (DYNAMIC PARAMS)
   ====================================================== */
router.get("/:category", async (req, res) => {
    try {
        const { category } = req.params;

        if (!category) {
            return res.status(400).json({ error: "Category parameter is required" });
        }

        const workouts = await fetchAllWorkouts();

        const filtered = workouts.filter(
            (w) => w.category?.toLowerCase() === category.toLowerCase()
        );

        res.json(filtered);
    } catch (err) {
        console.error("❌ Firebase workout fetch error:", err.message);
        res.status(500).json({ error: "Failed to fetch workouts" });
    }
});

/* ======================================================
    3. POST COMPLETE WORKOUT (MONGODB)
   ====================================================== */
router.post("/complete", auth, async (req, res) => {
    try {
        const {
            workoutId,
            name,
            calories,
            exercises,
            completedExercises,
            totalTime, 
            intensity,
            category,
        } = req.body;

        const userId = req.userId;

        if (!name || !userId) {
            return res.status(400).json({ message: "Missing required workout name or user ID" });
        }

        const workoutCalories = Number(calories) || 0;
        const workoutTimeSeconds = Number(totalTime) || 0;
        
        // Convert to hours for stats.timeSpent if that is your preference, 
        // otherwise stay in seconds to match the dashboard easily.
        const workoutTimeHours = workoutTimeSeconds / 3600; 

        // 1. Update User History and aggregate Stats in one call
        const user = await User.findByIdAndUpdate(
            userId,
            {
                $push: {
                    completedWorkouts: {
                        workoutId,
                        name,
                        calories: workoutCalories,
                        exercises: exercises || [],
                        completedExercises: completedExercises || [],
                        totalTime: workoutTimeSeconds,
                        date: new Date(),
                        intensity: intensity,
                        category: category,
                    },
                },
                $inc: {
                    'stats.workouts': 1, 
                    'stats.calories': workoutCalories, 
                    'stats.timeSpent': workoutTimeHours, 
                }
            },
            { new: true } 
        );

        if (!user) {
            return res.status(404).json({ message: "User not found after update" });
        }
        
        res.json({ 
            success: true, 
            message: "Workout saved and stats updated.",
            stats: user.stats 
        });
    } catch (err) {
        console.error("❌ Save completed workout error:", err.message);
        res.status(500).json({ message: "Failed to save workout" });
    }
});

module.exports = router;