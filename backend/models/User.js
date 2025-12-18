const mongoose = require("mongoose");

// Food Entry Schema
const FoodEntrySchema = new mongoose.Schema({
    name: { type: String, required: true },
    calories: { type: Number, default: 0 },
    protein: { type: Number, default: 0 },
    carbs: { type: Number, default: 0 },
    time: { type: Date, default: Date.now },
}, { _id: false });

// Workout Completion Entry Schema
const WorkoutCompletionEntrySchema = new mongoose.Schema({
    id: { type: String }, 
    name: { type: String },
    timeSpent: { type: Number, default: 0 }, 
    calories: { type: Number, default: 0 }
}, { _id: false });

const UserSchema = new mongoose.Schema(
    {
        fullName: { type: String, required: true },
        username: { type: String, unique: true, sparse: true },
        email: { type: String, required: true, unique: true },
        passwordHash: { type: String, required: true },

        age: Number,
        weightKg: Number,
        heightCm: Number,
        dob: Date,
        fitnessGoal: String,

        // --------------------
        // PASSWORD RESET FIELDS (Preserved & Correct)
        // --------------------
        resetPasswordToken: { type: String },
        resetPasswordExpires: { type: Date },

        completedWorkouts: [
            {
                name: String,
                calories: Number,
                // totalTime correctly logs the time sent from WorkoutComplete.jsx
                totalTime: { type: Number, default: 0 }, 
                date: { type: Date, default: Date.now },
                completedExercises: [WorkoutCompletionEntrySchema],
            },
        ],

        achievements: [
            {
                title: String,
                description: String,
            },
        ],

        dailyFoodLog: [FoodEntrySchema], 

        nutritionTracking: {
            currentWaterMl: { type: Number, default: 0 }, 
            dailyWaterGoalMl: { type: Number, default: 2500 }, 
        },
        
        suggestedWorkouts: [
            {
                name: String,
                duration: Number,
                intensity: String,
                type: String,
            },
        ],

        stats: {
            workouts: { type: Number, default: 0 },
            calories: { type: Number, default: 0 },
            timeSpent: { type: Number, default: 0 },
            water: { type: Number, default: 0 },
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", UserSchema);