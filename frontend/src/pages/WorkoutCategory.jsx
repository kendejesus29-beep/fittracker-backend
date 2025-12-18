import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "../api/axiosConfig";
import { ArrowLeft, Clock, Flame, Zap, Play } from "lucide-react";

export default function WorkoutCategory() {
  const { category } = useParams();
  const navigate = useNavigate();

  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchWorkouts = async () => {
      try {
        setLoading(true);
        const res = await axios.get(`/api/workouts/${category}`);
        setWorkouts(res.data || []);
      } catch (err) {
        console.error("Failed to fetch workouts:", err);
        setError("Failed to load workouts.");
      } finally {
        setLoading(false);
      }
    };

    fetchWorkouts();
  }, [category]);

  if (loading) return <div className="p-6 text-gray-700 bg-white min-h-screen">Loading workouts...</div>;
  if (error) return <div className="p-6 text-red-600 bg-white min-h-screen">{error}</div>;

  // Helper to get consistent intensity text/color
  const getIntensityDisplay = (intensity) => {
    const lowerCaseInt = intensity?.toLowerCase();
    switch (lowerCaseInt) {
      case "high":
        return { text: "High", color: "text-red-500", bg: "bg-red-50" };
      case "low":
        return { text: "Low", color: "text-green-600", bg: "bg-green-50" };
      default:
        return { text: "Moderate", color: "text-amber-500", bg: "bg-amber-50" };
    }
  };

  // Helper to determine the main icon based on category (for visual appeal)
  const getCategoryIcon = (category) => {
    const lowerCaseCat = category?.toLowerCase();
    if (lowerCaseCat.includes('cardio')) return Clock;
    if (lowerCaseCat.includes('strength')) return Zap;
    if (lowerCaseCat.includes('yoga')) return Flame;
    return Play; // Default icon
  };
  
  const CategoryIcon = getCategoryIcon(category);

  return (
    // Main Container: Pure White Background
    <div className="min-h-screen bg-white text-gray-900">
      <div className="pt-16 px-4 sm:px-6 pb-12 max-w-7xl mx-auto">
        
        {/* HEADER */}
        <div className="mb-8">
            {/* Back Button: Remains left-aligned */}
            <button
                onClick={() => navigate("/workouts")}
                className="text-sm font-semibold text-gray-600 flex items-center gap-1.5 mb-6 py-2 px-4 border border-gray-300 rounded-full hover:bg-gray-100 transition duration-150"
            >
                <ArrowLeft size={16} />
                Back to Categories
            </button>
            
            {/* Category Title and Description: Centered */}
            <div className="text-center">
              <h1 className="text-4xl font-extrabold capitalize text-gray-900 flex items-center justify-center gap-4">
                  <CategoryIcon size={36} className="text-cyan-600" /> {/* Adjusted icon size */}
                  {category} Workouts
              </h1>
              <p className="text-gray-600 mt-2 text-lg">A curated list of sessions for your fitness goals.</p>
            </div>
        </div>

        {/* WORKOUT CARDS GRID */}
        {workouts.length === 0 ? (
          <p className="text-gray-600 text-center">No workouts found for this category.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-10">
            {workouts.map((w) => {
              const intensityData = getIntensityDisplay(w.intensity);

              return (
                // Workout Card: Clean, soft shadow, structured internal padding
                <div
                  key={w._id || w.id || w.name}
                  className="bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition duration-200 flex flex-col"
                >
                  
                  {/* Top Row: Title and Intensity Tag */}
                  <div className="flex justify-between items-start mb-4">
                    <h2 className="text-xl font-bold text-gray-900 leading-snug">{w.name}</h2>
                    <span 
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${intensityData.bg} ${intensityData.color} ml-4 whitespace-nowrap`}
                    >
                        {intensityData.text}
                    </span>
                  </div>

                  <p className="text-gray-500 text-sm mb-6 flex-grow">
                    {w.description || `Complete ${w.intensity?.toLowerCase() || 'moderate'} intensity session.`}
                  </p>

                  {/* STATS Bar */}
                  <div className="flex items-center justify-between py-3 border-t border-b border-gray-100 text-sm mb-6">
                    {/* Duration */}
                    <div className="flex items-center gap-1.5 text-gray-600">
                      <Clock size={16} className="text-gray-400" />
                      <span className="font-medium tabular-nums">{w.total_duration_minutes || 0}m</span>
                    </div>
                    {/* Calories */}
                    <div className="flex items-center gap-1.5 text-gray-600">
                      <Flame size={16} className="text-orange-400" />
                      <span className="font-medium tabular-nums">{w.calories_burned || 0} cal</span>
                    </div>
                    {/* Moves Count */}
                    <div className="flex items-center gap-1.5 text-gray-600">
                      <Zap size={16} className="text-cyan-600" />
                      <span className="font-medium tabular-nums">{(w.exercises || []).length} moves</span>
                    </div>
                  </div>

                  {/* START BUTTON - Full width, clean accent color */}
                  <button
                    onClick={() => navigate(`/workout-session/${w._id}`, { state: w })}
                    className="mt-auto flex items-center justify-center gap-2 bg-cyan-600 text-white py-3 rounded-lg font-semibold text-base hover:bg-cyan-700 transition"
                  >
                    <Play size={18} />
                    Start Session
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}