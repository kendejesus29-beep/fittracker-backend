import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom"; // Added useLocation for active state
import axios from "../api/axiosConfig"; 
import { Home, User, Dumbbell, Calendar, Bell, LogOut, Apple } from "lucide-react";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation(); // Used to determine the active link
  const [unread, setUnread] = useState(0);
  const token = localStorage.getItem("token");

  // Fetch unread notifications for the current user
  const fetchUnread = async () => {
    if (!token) return;
    try {
      const res = await axios.get("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res?.data && typeof res.data.unreadCount !== "undefined") {
        setUnread(res.data.unreadCount);
      } else {
        setUnread(0);
      }
    } catch (err) {
      console.error("Navbar: failed to fetch notifications", err);
      setUnread(0);
    }
  };

  // Listen for real-time notification updates
  useEffect(() => {
    fetchUnread();

    const handler = () => fetchUnread();
    window.addEventListener("notifications:updated", handler);

    return () => window.removeEventListener("notifications:updated", handler);
  }, [token]);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const navItems = [
    { icon: Home, label: "Dashboard", path: "/dashboard" },
    { icon: Dumbbell, label: "Workout", path: "/workouts" },
    { icon: Calendar, label: "Meal Planner", path: "/meal-planner" },
    { icon: Apple, label: "Diet", path: "/diet" }, // The new Diet page link
    { icon: User, label: "Profile", path: "/profile" },
  ];

  return (
    <header className="bg-white shadow-md px-6 py-3 flex items-center justify-between w-full fixed top-0 left-0 z-50">
      {/* Logo */}
      <div
        className="flex items-center gap-3 cursor-pointer"
        onClick={() => navigate("/dashboard")}
      >
        <Home size={24} className="text-green-600" />
        <span className="text-xl font-bold tracking-tight">FitTracker</span>
      </div>

      {/* Date */}
      <div className="flex-1 flex justify-center">
        <div className="flex items-center gap-2 bg-green-100 px-4 py-2 rounded-full border border-green-300 shadow-sm">
          <Calendar size={18} className="text-green-700" />
          <span className="font-medium text-green-800 text-sm">{today}</span>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="flex items-center gap-4 min-w-[260px] justify-end text-gray-600">
        {navItems.map((item) => {
          // Determine if the current item is the active link
          const isActive = location.pathname === item.path || 
                           (item.path === '/dashboard' && location.pathname === '/');

          return (
          <button
            key={item.label}
            className={`flex flex-col items-center transition-colors duration-200 
                        ${isActive ? 'text-green-600 font-semibold' : 'text-gray-600 hover:text-green-600'}`}
            onClick={() => navigate(item.path)}
          >
            <item.icon size={18} />
            <span className="text-[11px] mt-0.5">{item.label}</span>
          </button>
          );
        })}

        {/* Notifications */}
        <button
          className={`relative flex flex-col items-center transition-colors duration-200 
                      ${location.pathname === '/notifications' ? 'text-green-600 font-semibold' : 'text-gray-600 hover:text-green-600'}`}
          onClick={() => navigate("/notifications")}
        >
          <Bell size={18} />
          <span className="text-[11px] mt-0.5">Notifications</span>
          {unread > 0 && (
            <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full animate-pulse">
              {unread}
            </span>
          )}
        </button>

        {/* Logout */}
        <button
          className="flex flex-col items-center text-gray-600 hover:text-red-600 transition-colors duration-200"
          onClick={() => {
            localStorage.removeItem("token");
            navigate("/login");
          }}
        >
          <LogOut size={18} />
          <span className="text-[11px] mt-0.5">Logout</span>
        </button>
      </nav>
    </header>
  );
}

