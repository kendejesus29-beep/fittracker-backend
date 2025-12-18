const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware'); // Assuming this is the correct import for your default export
const User = require('../models/User'); 

// Helper function to get default macro goals based on fitness goal
const getGoalMacros = (goal) => {
    const normalizedGoal = (goal || '').toLowerCase();
    
    let maxCalories = 2000;
    let proteinPercent = 0.30;
    let carbPercent = 0.45;

    if (normalizedGoal.includes("loss")) {
        maxCalories = 1800; 
        proteinPercent = 0.40;
        carbPercent = 0.30;
    } else if (normalizedGoal.includes("muscle") || normalizedGoal.includes("gain")) {
        maxCalories = 2500;
        proteinPercent = 0.35;
        carbPercent = 0.40;
    }
    
    const maxProtein = Math.round((maxCalories * proteinPercent) / 4); 
    const maxCarbs = Math.round((maxCalories * carbPercent) / 4); 

    return { maxCalories, maxProtein, maxCarbs };
};

// @route   GET /api/nutrition/today
// @desc    Get today's dynamic nutrition summary and water data for the logged-in user
// @access  Private
router.get('/today', protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('dailyFoodLog fitnessGoal nutritionTracking');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { maxCalories, maxProtein, maxCarbs } = getGoalMacros(user.fitnessGoal);
        const dailyWaterGoalMl = user.nutritionTracking?.dailyWaterGoalMl || 2500; 
        
        const todayLog = user.dailyFoodLog || [];
        
        const currentTotals = todayLog.reduce((acc, entry) => {
            acc.calories += entry.calories || 0;
            acc.protein += entry.protein || 0;
            acc.carbs += entry.carbs || 0;
            return acc;
        }, { calories: 0, protein: 0, carbs: 0 });


        const responseData = {
            currentCalories: currentTotals.calories,
            maxCalories: maxCalories,
            
            currentProtein: currentTotals.protein,
            maxProtein: maxProtein,
            
            currentCarbs: currentTotals.carbs,
            maxCarbs: maxCarbs,
            
            currentWaterMl: user.nutritionTracking?.currentWaterMl || 0,
            dailyWaterGoalMl: dailyWaterGoalMl, 
            
            foodLog: todayLog 
        };

        res.json(responseData);

    } catch (error) {
        console.error("Error fetching dynamic nutrition data for today:", error);
        res.status(500).json({ message: 'Server error fetching nutrition data' });
    }
});

// @route   POST /api/nutrition/water
// @desc    Update the user's current water intake by ADDING the logged amount
// @access  Private
router.post('/water', protect, async (req, res) => {
    try {
        // Receives the amount to ADD or SUBTRACT
        const { amountMl } = req.body; 

        if (typeof amountMl !== 'number' || amountMl === 0) {
            return res.status(400).json({ message: 'Invalid water amount provided' });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        
        if (!user.nutritionTracking) {
             user.nutritionTracking = { currentWaterMl: 0, dailyWaterGoalMl: 2500 };
        }

        // Add the new amountMl to the existing total
        const newWaterTotal = (user.nutritionTracking.currentWaterMl || 0) + amountMl;
        // Prevent negative water total
        user.nutritionTracking.currentWaterMl = Math.max(0, newWaterTotal); 
        
        await user.save(); 

        res.json({ 
            message: 'Water intake updated successfully', 
            currentWaterMl: user.nutritionTracking.currentWaterMl 
        });

    } catch (error) {
        console.error("Error updating water intake:", error);
        res.status(500).json({ message: 'Server error updating water intake' });
    }
});


module.exports = router;