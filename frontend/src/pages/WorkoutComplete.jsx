import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "../api/axiosConfig";
import { Toaster, toast } from "react-hot-toast"; 

export default function WorkoutComplete() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [saving, setSaving] = useState(false);

    if (!state) return (<div className="text-center p-6 text-lg">No workout data available.</div>);

    const { workout = {}, completedExercises = [], exerciseTimes = [], totalTime = 0 } = state;

    // Calculate calories per exercise
    const exerciseCalories = completedExercises.map((ex, idx) => {
        const timeSpent = exerciseTimes[idx] ?? ex.duration ?? 0;
        const caloriesPerSecond = ex.caloriesPerSecond ?? 0.2;
        return timeSpent * caloriesPerSecond;
    });

    const totalCalories = Math.round(exerciseCalories.reduce((acc, val) => acc + val, 0));
    const completion = Math.round((completedExercises.length / (workout.exercises?.length || 1)) * 100);

    const formatTime = (seconds) => {
        if (isNaN(seconds) || seconds < 0) return "0m 0s";
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}m ${s}s`;
    };

    const handleSaveWorkout = async () => {
        const token = localStorage.getItem("token");
        if (!token) return navigate("/login");

        // 🎯 FIX: Aligning payload with User Model schema
        const payload = {
            workoutId: workout._id,
            name: workout.name || "Completed Workout",
            calories: totalCalories,
            totalTime, // Matches your 'totalTime' field in UserSchema
            completedExercises: completedExercises.map((ex, idx) => ({
                id: ex._id || ex.id,
                name: ex.name,
                timeSpent: exerciseTimes[idx] || 0,
                calories: Math.round(exerciseCalories[idx] || 0)
            })),
        };

        try {
            setSaving(true);
            // 🎯 IMPROVEMENT: Using the axios instance automatically handles the base URL
            await axios.post("/api/workouts/complete", payload);

            toast.success("Workout saved successfully!");
            window.dispatchEvent(new Event("workout:completed"));
            
            // Give the user a moment to see the success message
            setTimeout(() => navigate("/dashboard"), 1500);
        } catch (err) {
            console.error("Failed to save workout:", err.response?.data || err);
            toast.error(err.response?.data?.message || "Failed to save workout");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-r from-indigo-100 to-blue-100 flex flex-col items-center justify-center p-10">
            <Toaster position="top-right" />
            <div className="w-full max-w-5xl bg-white rounded-xl shadow-lg p-8 flex flex-col gap-12">
                
                {/* HEADER */}
                <div className="flex flex-col items-center text-center gap-8">
                    <div className="w-24 h-24 bg-green-200 rounded-full flex items-center justify-center mb-6">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
                        </svg>
                    </div>
                    <h1 className="text-4xl font-bold text-gray-900">Workout Complete!</h1>
                    <p className="text-lg text-gray-600 mt-2">Great job! You're one step closer to your goals! 🏆</p>
                </div>

                {/* STATS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
                    <StatCard label="Total Time" value={formatTime(totalTime)} color="bg-blue-100" />
                    <StatCard label="Exercises Completed" value={completedExercises.length} color="bg-green-100" />
                    <StatCard label="Calories Burned" value={totalCalories} color="bg-orange-100" />
                    <StatCard label="Completion %" value={`${completion}%`} color="bg-purple-100" />
                </div>

                {/* EXERCISES DETAILS */}
                <div className="bg-gray-50 rounded-xl p-8 shadow-lg">
                    <h2 className="text-3xl font-semibold text-gray-900 mb-6">{workout.name}</h2>
                    <span className="text-sm bg-gray-200 text-gray-800 px-4 py-2 rounded-full">{workout.intensity ?? "Medium Intensity"}</span>

                    <div className="mt-8">
                        <h3 className="text-2xl font-semibold text-gray-800 mb-6">Exercises Completed:</h3>
                        <div className="space-y-6">
                            {completedExercises.map((ex, idx) => (
                                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 flex justify-between items-center shadow-sm hover:bg-gray-50 transition-all">
                                    <span className="text-xl text-gray-900">{ex.name}</span>
                                    <span className="text-sm text-gray-500">
                                        {formatTime(exerciseTimes[idx] ?? ex.duration ?? 0)} / {Math.round((exerciseTimes[idx] ?? ex.duration ?? 0) * (ex.caloriesPerSecond ?? 0.2))} cal
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ACTION BUTTON */}
                <button
                    onClick={handleSaveWorkout}
                    disabled={saving}
                    className={`w-full py-5 rounded-xl text-white font-bold text-lg shadow-lg ${saving ? "bg-gray-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700 active:scale-[0.98]"} transition-all duration-300`}
                >
                    {saving ? "Saving your progress..." : "Save & Return to Dashboard"}
                </button>
            </div>
        </div>
    );
}

const StatCard = ({ label, value, color }) => (
    <div className={`rounded-2xl p-6 text-center shadow-xl ${color}`}>
        <p className="text-sm text-gray-600 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-3xl font-black text-gray-900 mt-1">{value}</p>
    </div>
);