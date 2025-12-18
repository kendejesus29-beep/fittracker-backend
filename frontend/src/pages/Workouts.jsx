import { useState, useEffect } from "react";
import axios from "../api/axiosConfig";
import {
  Home,
  Dumbbell,
  Coffee,
  Calendar,
  User,
  Bell,
  LogOut,
  Activity,
  Repeat,
  Heart,
  Settings,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Workout() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await axios.get("/api/auth/me");
        setUser(res.data);
      } catch (err) {
        setError("Unable to load user data.");
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  if (loading) return <div className="p-6">Loading workouts...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;

 const workoutCategories = [
  {
    name: "Cardio",
    description: "Push your limits with high-intensity cardio sessions",
    icon: Heart,
    route: "/workout/category/cardio",
  },
  {
    name: "Stretch",
    description: "Restore movement with guided stretching routines",
    icon: Repeat,
    route: "/workout/category/stretch",
  },
  {
    name: "Relax",
    description: "Slow down with breathing and recovery workouts",
    icon: Activity,
    route: "/workout/category/relax",
  },
];

return (
  <div className="min-h-screen bg-gray-50">
    <div className="pt-28 px-6 pb-20 max-w-6xl mx-auto">

            {/* Header */}
      <div className="mb-20 max-w-2xl mx-auto text-center">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
          Today’s Workouts
        </h1>
        <p className="text-gray-500 text-base md:text-lg leading-relaxed">
          Carefully designed sessions to help you train, recover, and reset.
        </p>
      </div>


      {/* Featured Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {workoutCategories.map((cat, idx) => {
          const Icon = cat.icon;

          return (
            <button
              key={idx}
              onClick={() => navigate(cat.route)}
              className="group relative text-left"
            >
              <div className="h-full rounded-3xl bg-white border border-gray-100 p-8
                              hover:-translate-y-1 hover:shadow-md transition-all duration-300
                              flex flex-col">

                {/* Icon */}
                <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center mb-6">
                  <Icon size={24} className="text-green-600" />
                </div>

                {/* Text */}
                <h2 className="text-2xl font-semibold mb-3">
                  {cat.name}
                </h2>
                <p className="text-gray-500 leading-relaxed mb-8">
                  {cat.description}
                </p>

                {/* Meta */}
                <div className="mt-auto flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Beginner · 6 minutes
                  </span>
                  <span className="text-green-600 font-medium">
                    Start →
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

}
