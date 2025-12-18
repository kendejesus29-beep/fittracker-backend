import React, { useEffect, useState, useMemo, useCallback } from 'react';
import axios from '../api/axiosConfig';
import { Flame, Utensils, Droplet, CheckCircle, Plus, Users, Bolt } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

// --- CONFIGURATION ---
const API_BASE_URL = '/api/nutrition'; 
const API_MEALPLANS_URL = '/api/mealPlans'; 
const WATER_CUP_SIZE_ML = 250; 

// Helper to safely divide and prevent NaN or Infinity
const calculatePercentage = (current, total) => {
    if (total <= 0 || !current) return 0;
    return Math.min(100, Math.round((current / total) * 100));
};

// ----------------------------------------------------------------------------------
// CORE COMPONENT
// ----------------------------------------------------------------------------------

export default function Diet() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [nutritionData, setNutritionData] = useState({
        currentCalories: 0,
        maxCalories: 2200,
        currentProtein: 0,
        maxProtein: 150,
        currentCarbs: 0,
        maxCarbs: 250,
        currentWaterMl: 0,
        dailyWaterGoalMl: 2500,
        foodLog: [] 
    });
    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    // Helper to map meal plan items to foodLog format
    const mapMealPlanToFoodLog = (mealPlan) => {
        if (!mealPlan || !mealPlan.meals) return [];

        const log = [];
        const mealTypes = {
            breakfast: "Breakfast",
            lunch: "Lunch",
            dinner: "Dinner",
            snacks: "Snack"
        };

        Object.entries(mealPlan.meals).forEach(([mealKey, mealItems]) => {
            const mealTypeTitle = mealTypes[mealKey] || 'Meal';
            
            if (Array.isArray(mealItems)) {
                mealItems.forEach(item => {
                    log.push({
                        name: item.name || 'Logged Item',
                        time: item.time || mealTypeTitle, 
                        calories: item.calories || 0,
                        protein: item.protein || 0,
                        carbs: item.carbs || 0,
                        type: mealTypeTitle, 
                        isPlanned: true, 
                    });
                });
            }
        });

        const order = ["Breakfast", "Snack", "Lunch", "Dinner"];
        return log.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type));
    };

    // ---------------- API FETCH FUNCTION ----------------
    const fetchNutritionData = useCallback(async () => {
        if (!token) {
            navigate("/login");
            return;
        }
        
        try {
            setLoading(true);
            
            // 1. Fetch Nutrition Totals/Goals and Today's Meal Plan simultaneously
            const [nutritionRes, mealPlanRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/today`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_MEALPLANS_URL}/today`, { headers: { Authorization: `Bearer ${token}` } }).catch(err => {
                    if (err.response?.status !== 404) throw err;
                    return { data: null };
                }) 
            ]);

            const fetchedNutrition = nutritionRes.data || {};
            const todayMealPlan = mealPlanRes.data || null;

            // 2. Map Meal Plan items to Food Log format
            const plannedFoodLog = mapMealPlanToFoodLog(todayMealPlan);
            
            // 3. Combine planned items with any manually logged items
            const combinedFoodLog = [
                ...plannedFoodLog, 
                ...(fetchedNutrition.foodLog || []).filter(item => !item.isPlanned) 
            ];
            
            // 4. Update State
            setNutritionData(prev => ({
                ...prev,
                ...fetchedNutrition,
                foodLog: combinedFoodLog
            }));

        } catch (err) {
            console.error("Error fetching nutrition data:", err);
            if (err.response?.status !== 404) {
                 setError("Failed to load nutrition data. Please check your network and backend configuration.");
            }
        } finally {
            setLoading(false);
        }
    }, [token, navigate]);

    // ---------------- API UPDATE FUNCTION: WATER ----------------
    // amountToLogMl: The amount to ADD or SUBTRACT (e.g., +250 or -250)
    // finalNewTotalMl: The calculated total water intake for UI update
    const updateWaterIntake = async (amountToLogMl, finalNewTotalMl) => {
        try {
            if (!token) return navigate("/login");
            
            // Only proceed if there is a change
            if (amountToLogMl === 0) return; 

            // Optimistic UI Update
            setNutritionData(prev => ({
                ...prev,
                currentWaterMl: finalNewTotalMl 
            }));

            // API call: Send the increment amount via POST
            await axios.post(`${API_BASE_URL}/water`, { // FIX 1: Change to axios.post
                amountMl: amountToLogMl // FIX 2: Send the increment amount as 'amountMl'
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // SYNCHRONIZATION: Dispatch event
            window.dispatchEvent(new Event('water:updated')); 

        } catch (err) {
            console.error("Failed to update water intake:", err);
            setError("Water update failed. Retrying sync...");
            fetchNutritionData(); 
        }
    };

    // ---------------- EVENT HANDLERS ----------------
    const handleWaterGlassClick = (cupIndex) => {
        const currentWaterMl = nutritionData.currentWaterMl;
        const currentCups = Math.floor(currentWaterMl / WATER_CUP_SIZE_ML);
        
        let newCups;
        
        if (cupIndex + 1 === currentCups) {
             // If clicking the last filled cup, reduce the count by one (unfill it)
             newCups = currentCups - 1;
        } else {
             // If clicking an unfilled cup, fill all up to and including the clicked cup
             newCups = cupIndex + 1;
        }

        newCups = Math.max(0, newCups);
        
        const newTotalWaterMl = newCups * WATER_CUP_SIZE_ML;
        
        // Calculate the difference to send as the amount to log
        const amountToLog = newTotalWaterMl - currentWaterMl; 

        if (amountToLog !== 0) {
             updateWaterIntake(amountToLog, newTotalWaterMl);
        }
    };

    const handleLogFoodClick = () => {
        navigate("/meal-planner"); 
    };

    // ---------------- CALCULATED VALUES & MEMOIZED STATS ----------------
    
    const MAX_WATER_CUPS = Math.ceil(nutritionData.dailyWaterGoalMl / WATER_CUP_SIZE_ML);
    const waterCupsFilled = Math.floor(nutritionData.currentWaterMl / WATER_CUP_SIZE_ML);

    const nutritionStats = useMemo(() => [
        { 
            label: "Calories", unit: "kcal", max: nutritionData.maxCalories, current: nutritionData.currentCalories, 
            icon: Flame, color: "bg-orange-100 text-orange-600", barColor: "bg-orange-400" 
        },
        { 
            label: "Protein", unit: "g", max: nutritionData.maxProtein, current: nutritionData.currentProtein, 
            icon: Users, color: "bg-blue-100 text-blue-600", barColor: "bg-blue-400" 
        },
        { 
            label: "Carbs", unit: "g", max: nutritionData.maxCarbs, current: nutritionData.currentCarbs, 
            icon: Bolt, color: "bg-green-100 text-green-600", barColor: "bg-green-400" 
        },
        { 
            label: "Water", unit: "L", max: nutritionData.dailyWaterGoalMl / 1000, current: nutritionData.currentWaterMl / 1000, 
            icon: Droplet, color: "bg-cyan-100 text-cyan-600", barColor: "bg-cyan-400" 
        },
    ], [nutritionData]);

    // ---------------- USE EFFECT ----------------
    useEffect(() => {
        fetchNutritionData();
        
        const refreshListener = () => fetchNutritionData();
        window.addEventListener('water:updated', refreshListener);
        window.addEventListener('mealPlan:updated', refreshListener);
        
        return () => {
            window.removeEventListener('water:updated', refreshListener);
            window.removeEventListener('mealPlan:updated', refreshListener);
        };
    }, [fetchNutritionData]);


    if (loading) return <div className="p-10 text-center">Loading nutrition data...</div>;

    return (
        <div className="min-h-screen bg-slate-50">
            <div className="pt-28 px-6 max-w-7xl mx-auto">
                
                {/* --- HEADER --- */}
                <div className="flex justify-between items-center mb-10">
                    <div>
                        <h1 className="text-3xl font-semibold">Nutrition Tracking</h1>
                        <p className="text-slate-500">Monitor your daily nutrition and stay on track</p>
                    </div>
                    <button
                        onClick={handleLogFoodClick}
                        className="flex items-center gap-1 px-5 py-2 bg-blue-500 text-white font-medium rounded-lg shadow-md hover:bg-blue-600 transition"
                    >
                        <Plus size={18} /> View Meal Plan
                    </button>
                </div>

                {error && <div className="bg-red-100 text-red-700 p-3 rounded-lg mb-6 border border-red-300">{error}</div>}
                
                {/* --- STAT CARDS --- */}
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                    {nutritionStats.map((stat, index) => (
                        <NutritionStatCard key={index} {...stat} />
                    ))}
                </div>

                {/* --- LOGS & WATER TRACKER --- */}
                <div className="grid lg:grid-cols-2 gap-10">
                    {/* LEFT: TODAY'S FOOD LOG */}
                    <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-lg">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="font-semibold text-xl">Today's Food Log</h2>
                            <span className="text-sm text-slate-500">
                                {nutritionData.foodLog.length} entries logged
                            </span>
                        </div>
                        
                        {nutritionData.foodLog.length === 0 ? (
                            <p className="text-slate-500 text-center py-10">No food logged yet. Create a Meal Plan or log food manually.</p>
                        ) : (
                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                                {nutritionData.foodLog.map((item, index) => (
                                    <FoodLogEntry key={index} item={item} />
                                ))}
                            </div>
                        )}
                    </div>
                    
                    {/* RIGHT: WATER TRACKER */}
                    <div className="bg-white border border-slate-200 rounded-xl p-8 shadow-lg">
                        <div className="flex items-center gap-2 mb-6">
                            <Droplet size={18} className="text-blue-500" />
                            <h2 className="font-semibold text-xl">Water Tracker</h2>
                        </div>
                        
                        {/* Water Glasses Row */}
                        <div className="flex justify-between mb-6">
                            {[...Array(MAX_WATER_CUPS)].map((_, index) => (
                                <WaterGlass
                                    key={index}
                                    isFilled={index < waterCupsFilled}
                                    onClick={() => handleWaterGlassClick(index)}
                                />
                            ))}
                        </div>

                        {/* Progress Bar (Full Width) */}
                        <div className="w-full h-3 bg-slate-200 rounded-full mb-6">
                            <div
                                className="h-3 bg-blue-500 rounded-full transition-all duration-500"
                                style={{ width: `${calculatePercentage(nutritionData.currentWaterMl, nutritionData.dailyWaterGoalMl)}%` }}
                            ></div>
                        </div>

                        {/* Quick Log Buttons */}
                        <div className="flex justify-around mt-8">
                            {[250, 500, 750].map((amount) => (
                                <button
                                    key={amount}
                                    // Calls updateWaterIntake with the amount (increment) and the new total
                                    onClick={() => updateWaterIntake(amount, nutritionData.currentWaterMl + amount)} 
                                    className="px-4 py-2 text-sm bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition"
                                >
                                    +{amount}ml
                                </button>
                            ))}
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}

// ----------------------------------------------------------------------------------
// CHILD COMPONENTS (Unchanged)
// ----------------------------------------------------------------------------------

const NutritionStatCard = ({ label, unit, max, current, icon: Icon, color, barColor }) => {
    const percentage = calculatePercentage(current, max);
    const displayCurrent = label === 'Water' ? current.toFixed(1) : Math.round(current);
    const displayMax = label === 'Water' ? max.toFixed(1) : Math.round(max);

    return (
        <div className={`rounded-xl p-6 shadow-md transition-shadow duration-300 ${color.replace('text-', '').replace('-100', '-50')}`}>
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-2">
                    <Icon size={18} className={color.split(' ')[1]} />
                    <span className="font-medium text-slate-700">{label}</span>
                </div>
                <span className={`font-semibold text-sm ${color.split(' ')[1]}`}>
                    {percentage}%
                </span>
            </div>
            
            <p className="text-2xl font-bold mb-2">
                {displayCurrent} <span className="text-lg font-normal text-slate-500">/ {displayMax} {unit}</span>
            </p>

            <div className="w-full bg-slate-200 rounded-full h-2.5">
                <div 
                    className={`h-2.5 rounded-full transition-all duration-700 ${barColor}`}
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>
        </div>
    );
};

const WaterGlass = ({ isFilled, onClick }) => {
    const glassStyle = "w-10 h-10 border-2 border-blue-400 rounded-b-lg relative cursor-pointer transition-transform duration-200 hover:scale-105 overflow-hidden";
    const waterStyle = `absolute bottom-0 w-full h-full bg-blue-400 transition-all duration-500 ease-in-out`;
    const iconStyle = `absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300`;

    return (
        <div className={glassStyle} onClick={onClick}>
            {/* Water Fill */}
            <div 
                className={waterStyle} 
                style={{ height: isFilled ? '100%' : '0%' }}
            ></div>
            
            {/* Icon (visible when filled) */}
            {isFilled && (
                <CheckCircle 
                    size={20} 
                    className={`${iconStyle} text-white`} 
                    style={{ opacity: isFilled ? 1 : 0 }} 
                />
            )}
            
            {/* Empty Water Border Visuals */}
            <div className={`absolute inset-0 border-2 border-blue-400 rounded-b-lg`}></div>
        </div>
    );
};

const FoodLogEntry = ({ item }) => {
    const typeColor = item.isPlanned ? "bg-indigo-100 text-indigo-700" : "bg-emerald-100 text-emerald-700";
    
    return (
        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <div>
                <p className={`font-medium ${item.isPlanned ? 'text-indigo-700' : 'text-gray-800'}`}>
                    {item.name}
                </p>
                <p className="text-xs text-slate-400 mb-1">{item.time || "Time N/A"}</p>
                <div className="flex text-sm text-slate-600 gap-3">
                    <span>Calories: <span className="font-semibold text-orange-600">{item.calories || 0}</span></span>
                    <span>Protein: <span className="font-semibold text-blue-600">{item.protein || 0}g</span></span>
                    <span>Carbs: <span className="font-semibold text-green-600">{item.carbs || 0}g</span></span>
                </div>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${typeColor}`}>
                {item.isPlanned ? `Planned (${item.type})` : item.type || 'Log'}
            </span>
        </div>
    );
};