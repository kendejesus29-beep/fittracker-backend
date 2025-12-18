import { useEffect, useState } from "react";
import axios from "../api/axiosConfig";
import {
  Dumbbell,
  Flame,
  Clock,
  Droplet,
  Edit,
} from "lucide-react";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [waterIntake, setWaterIntake] = useState(0); // ⬅️ NEW STATE: Stores current water intake in mL
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  /**
   * Helper function to format total time from hours to a readable format (Xh Ym).
   */
  const formatTime = (totalHours) => {
    if (typeof totalHours !== 'number' || totalHours < 0 || isNaN(totalHours)) return '0h 0m';
    const hours = Math.floor(totalHours);
    const minutes = Math.round((totalHours - hours) * 60);
    return `${hours}h ${minutes}m`;
  };

  // ---------------- MAIN DATA FETCH FUNCTION ----------------
  useEffect(() => {
    const fetchUserAndNutrition = async () => {
      setLoading(true);
      setError("");
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          // Optional: Redirect to login if no token.
          throw new Error("No token found. Please log in.");
        }

        // 1. Fetch User Data (Profile & Aggregated Stats)
        const userRes = await axios.get("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(userRes.data);

        // 2. Fetch Today's Nutrition Data (to get current water intake)
        try {
          const nutritionRes = await axios.get("/api/nutrition/today", {
            headers: { Authorization: `Bearer ${token}` }
          });
          // The API returns currentWaterMl (in mL). Update the new state.
          setWaterIntake(nutritionRes.data.currentWaterMl || 0); 
        } catch (nutriErr) {
          console.warn("Failed to fetch today's nutrition/water data, using default 0.", nutriErr);
          setWaterIntake(0);
        }

      } catch (err) {
        console.error("Unable to load profile data:", err.response?.data || err.message);
        setError("Unable to load user data. Please ensure you are logged in.");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    fetchUserAndNutrition();
    
    // 💡 SYNCHRONIZATION: Listen for the custom event dispatched from Diet.jsx
    const handler = () => fetchUserAndNutrition();
    window.addEventListener("water:updated", handler);
    
    return () => window.removeEventListener("water:updated", handler);

  }, []);

  if (loading) return <div className="p-6 text-center text-xl text-gray-700">Loading profile...</div>;
  if (error) return <div className="p-6 text-red-600 text-center text-xl">{error}</div>;

  // Destructure stats with defaults to prevent errors if stats object is missing
  const { 
    workouts = 0, 
    calories = 0, 
    timeSpent = 0, 
  } = user.stats || {};


  // Data for the main Stats Cards
  const statCards = [
    { 
      icon: Dumbbell, 
      label: "Total Workouts", 
      value: workouts, 
      unit: "sessions", 
      color: "text-blue-500" 
    },
    { 
      icon: Flame, 
      label: "Total Calories Burned", 
      value: calories.toLocaleString(), 
      unit: "kcal", 
      color: "text-orange-500" 
    },
    { 
      icon: Clock, 
      label: "Total Time Spent", 
      value: formatTime(timeSpent), 
      unit: "", 
      color: "text-green-500" 
    },
    { 
      icon: Droplet, 
      label: "Daily Water Intake", 
      value: (waterIntake / 1000).toFixed(1), // ⬅️ DYNAMIC WATER VALUE: Converts mL to L and shows 1 decimal
      unit: "L", 
      color: "text-cyan-500" 
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="pt-28 px-6 pb-20 max-w-6xl mx-auto">

        {/* Profile Header */}
        <div className="flex flex-col md:flex-row items-center gap-6 bg-white rounded-2xl shadow-md p-8 relative">
          <div className="bg-green-100 w-28 h-28 rounded-full flex items-center justify-center text-green-600 text-4xl font-bold border-4 border-green-500">
            {user.fullName?.[0] || "U"}
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold mb-1">{user.fullName || "User Profile"}</h1>
            <p className="text-gray-500 mb-2 font-mono">@{user.username || "username-placeholder"}</p>
            <p className="text-gray-600"><strong>Email:</strong> {user.email}</p>
            <p className="text-gray-600"><strong>Fitness Goal:</strong> {user.fitnessGoal || "N/A"}</p>
          </div>
          {/* Edit Button Placeholder */}
          <button 
            className="absolute top-4 right-4 text-gray-400 hover:text-blue-600 transition"
            onClick={() => console.log("Navigate to Edit Profile")} 
            title="Edit Profile"
          >
            <Edit size={20} />
          </button>
        </div>

        {/* Stats Cards (Aggregated Workout Data) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-10">
          {statCards.map((stat, idx) => (
            <div key={idx} className="bg-white shadow-lg p-6 rounded-2xl flex flex-col items-center text-center transition hover:shadow-xl">
              <stat.icon className={`${stat.color} mb-3`} size={32} />
              <p className="text-sm text-gray-500">{stat.label}</p>
              <h2 className="font-bold text-3xl mt-1 text-gray-900">{stat.value}</h2>
              {stat.unit && <p className="text-xs text-gray-400 mt-1">{stat.unit}</p>}
            </div>
          ))}
        </div>

        {/* Personal & Fitness Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">

          {/* Personal Information */}
          <div className="bg-white shadow-md rounded-2xl p-8">
            <h2 className="text-xl font-bold mb-6 border-b pb-2 border-gray-200">Personal Information</h2>
            <div className="space-y-4">
              {[
                { label: "Full Name", value: user.fullName },
                { label: "Username", value: user.username || "N/A" },
                { label: "Email", value: user.email },
                { label: "Age", value: user.age || "N/A" },
                { label: "Date of Birth", value: user.dob ? new Date(user.dob).toLocaleDateString() : "N/A" }
              ].map((info, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="font-semibold text-gray-700">{info.label}</span>
                  <span className="text-gray-600">{info.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Fitness Information */}
          <div className="bg-white shadow-md rounded-2xl p-8">
            <h2 className="text-xl font-bold mb-6 border-b pb-2 border-gray-200">Fitness Metrics</h2>
            <div className="space-y-4">
              {[
                { label: "Height", value: user.heightCm ? `${user.heightCm} cm` : "N/A" },
                { label: "Weight", value: user.weightKg ? `${user.weightKg} kg` : "N/A" },
                { label: "Goal", value: user.fitnessGoal || "N/A" },
                { label: "Activity Level", value: user.activityLevel || "N/A" },
                { label: "BMI", value: user.bmi ? user.bmi.toFixed(1) : "N/A" } 
              ].map((info, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="font-semibold text-gray-700">{info.label}</span>
                  <span className="text-gray-600">{info.value}</span>
                </div>
              ))}
            </div>
            
            <p className="text-sm text-gray-500 mt-8 italic">
                Your workout totals (Time, Calories, Workouts) are automatically updated and displayed above.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
