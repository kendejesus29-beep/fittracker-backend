// backend/config/achievements.js

const ACHIEVEMENT_DEFINITIONS = [
    { 
        id: 'week_warrior', 
        name: 'Week Warrior', 
        description: 'Completed 7 workouts in the last 7 days.', 
        threshold: 7, 
        windowDays: 7, 
        type: 'count_in_window' 
    },
    { 
        id: 'calorie_crusher', 
        name: 'Calorie Crusher', 
        description: 'Burned 2,500+ calories in the last 7 days.', 
        threshold: 2500, 
        windowDays: 7, 
        type: 'sum_in_window' 
    },
    { 
        id: 'early_bird', 
        name: 'Early Bird', 
        description: 'Completed 5 morning workouts (before 9 AM local time) in a row.', 
        threshold: 5, 
        cutoffHour: 9, 
        type: 'streak_time_of_day' 
    },
];

module.exports = ACHIEVEMENT_DEFINITIONS;