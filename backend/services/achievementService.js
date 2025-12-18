// backend/services/achievementService.js (UPDATED)

const User = require('../models/User');
// ✅ UPDATED: Import configurable achievement definitions
const ACHIEVEMENTS = require('../config/achievements'); 

// --- Helper Functions ---
const isWithinLastDays = (date, days) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return new Date(date) >= cutoff;
};

// --- Core Service Functions ---

/**
 * Evaluates all achievements for a user based on their workout history.
 * @param {string} userId - The ID of the user.
 * @returns {Array} - An array of newly earned achievement objects.
 */
const evaluateAchievements = async (userId) => {
    const user = await User.findById(userId).lean();
    if (!user) return [];

    // Sort workouts chronologically for streak/sequence checks
    const sortedWorkouts = (user.completedWorkouts || []).sort((a, b) => new Date(a.date) - new Date(b.date));
    const earnedAchievementIds = new Set((user.achievements || []).map(a => a.id));
    const newlyEarned = [];

    for (const achievement of ACHIEVEMENTS) {
        // Only check for achievements the user hasn't already earned
        if (!earnedAchievementIds.has(achievement.id)) {
            
            let isEarned = false;

            // ✅ LOGIC: Use configured parameters instead of hardcoded numbers in the logic itself
            if (achievement.type === 'count_in_window') {
                const count = sortedWorkouts.filter(w => 
                    isWithinLastDays(w.date, achievement.windowDays)
                ).length;
                isEarned = count >= achievement.threshold;
            } 
            
            else if (achievement.type === 'sum_in_window') {
                const sum = sortedWorkouts
                    .filter(w => isWithinLastDays(w.date, achievement.windowDays))
                    .reduce((total, w) => total + Number(w.calories || 0), 0);
                isEarned = sum >= achievement.threshold;
            } 
            
            else if (achievement.type === 'streak_time_of_day') {
                let morningStreak = 0;
                for (let i = sortedWorkouts.length - 1; i >= 0; i--) {
                    const wDate = new Date(sortedWorkouts[i].date);
                    // Use cutoffHour from configuration
                    if (wDate.getHours() < achievement.cutoffHour) { 
                        morningStreak++;
                    } else {
                        break;
                    }
                }
                isEarned = morningStreak >= achievement.threshold;
            }

            // --- End Logic ---

            if (isEarned) {
                newlyEarned.push({
                    id: achievement.id,
                    name: achievement.name,
                    description: achievement.description,
                    dateAchieved: new Date(),
                });
            }
        }
    }

    return newlyEarned;
};

/**
 * Saves new achievements to the user's profile.
 * @param {string} userId 
 * @param {Array} newAchievements 
 */
const updateAchievements = async (userId, newAchievements) => {
    if (newAchievements.length === 0) return;

    await User.findByIdAndUpdate(userId, {
        $push: {
            achievements: { $each: newAchievements }
        }
    });
};

/**
 * Fetches recent achievements for the dashboard.
 * @param {string} userId 
 * @returns {Array} - Top 8 recent achievements.
 */
const getRecentAchievements = async (userId, limit = 8) => {
    const user = await User.findById(userId).select('achievements').lean();
    if (!user) return [];

    return (user.achievements || [])
        .sort((a, b) => new Date(b.dateAchieved) - new Date(a.dateAchieved))
        .slice(0, limit);
};


module.exports = {
    evaluateAchievements,
    updateAchievements,
    getRecentAchievements
};