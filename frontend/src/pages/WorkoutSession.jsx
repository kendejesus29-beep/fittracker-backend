import { useState, useEffect, useCallback } from "react"; // Added useCallback
import { useLocation, useNavigate, useParams } from "react-router-dom";
import axios from "../api/axiosConfig";

const BREAK_DURATION = 15; // break in seconds
const COUNTDOWN_DURATION = 3; // countdown before exercise starts

// ✅ UPDATED DEFAULT DURATION to 3 minutes (180 seconds)
const DEFAULT_EXERCISE_DURATION = 180; 

export default function WorkoutSession() {
  const { state } = useLocation();
  const { id } = useParams();
  const navigate = useNavigate();
  // Retrieve token for secure API calls
  const token = localStorage.getItem("token");

  const [workout, setWorkout] = useState(state || null);
  const [loading, setLoading] = useState(!state);
  const [error, setError] = useState("");

  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);

  const [started, setStarted] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [isCountdown, setIsCountdown] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN_DURATION);

  const [completedExercises, setCompletedExercises] = useState([]);
  const [exerciseTimes, setExerciseTimes] = useState([]); // Track actual seconds per exercise
  const [totalTime, setTotalTime] = useState(0);

  // Function to determine exercise duration, prioritizing API value, otherwise using the default (180s)
  const getDurationSeconds = (ex) => {
    const dur = Number(ex?.duration);
    // Use the exercise's duration if valid, otherwise use the new 180-second default
    return !isNaN(dur) && dur > 0 ? dur : DEFAULT_EXERCISE_DURATION; 
  };

  const formatTime = (s) => {
    const seconds = Number(s);
    if (isNaN(seconds) || seconds < 0) return "00:00";
    const m = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };
  
  const startCountdown = () => {
    setIsRunning(false);
    setIsCountdown(true);
    setCountdown(COUNTDOWN_DURATION);
  };

  // Helper function to manage workout completion (wrapped in useCallback for handleNext)
  const handleEndWorkout = useCallback((finalExercise) => {
    setIsRunning(false);
    setIsCountdown(false);

    // Filter out potential nulls and pass all required completion data
    const finalCompleted = [...completedExercises, finalExercise].filter(Boolean);

    navigate("/workout-complete", {
      state: {
        workout,
        completedExercises: finalCompleted,
        exerciseTimes: exerciseTimes.slice(0, workout.exercises.length), 
        totalTime,
      },
    });
    // Notify other components (like the Dashboard) to refresh stats
    window.dispatchEvent(new Event("workout:completed"));
  }, [navigate, workout, completedExercises, exerciseTimes, totalTime]);


  // handleNext (Wrapped in useCallback to stabilize dependencies)
  const handleNext = useCallback(() => {
    if (!workout || workout.exercises.length === 0) return;

    const current = workout.exercises[currentIndex];
    const nextIndex = currentIndex + 1;

    if (isBreak) {
      // START NEXT EXERCISE
      setIsBreak(false);
      
      if (nextIndex < workout.exercises.length) {
        setCurrentIndex(nextIndex);
        setTimeLeft(getDurationSeconds(workout.exercises[nextIndex])); 
        startCountdown();
      } else {
        // End if skipping break after the last exercise
        handleEndWorkout(current);
      }
      return;
    }

    // END CURRENT EXERCISE
    setCompletedExercises((prev) => [...prev, current]);

    if (nextIndex < workout.exercises.length) {
      // START BREAK
      setIsBreak(true);
      setTimeLeft(BREAK_DURATION);
      setIsRunning(true);
    } else {
      // End of workout
      handleEndWorkout(current);
    }
  }, [workout, currentIndex, isBreak, handleEndWorkout]);

  const handleStartWorkout = () => {
    setStarted(true);
    startCountdown();
  };

  // Fetch workout (UPDATED: Added token to API call)
  useEffect(() => {
    if (workout) {
      if (workout.exercises && workout.exercises.length > 0) {
        setTimeLeft(getDurationSeconds(workout.exercises[0]));
      }
      return;
    }
    
    if (!id) {
        setError("Workout ID is missing.");
        setLoading(false);
        return;
    }

    const fetchWorkout = async () => {
      try {
        setLoading(true);
        // CRITICAL: Added Authorization header with the token
        const res = await axios.get(`/api/workouts/id/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        const data = res.data;

        data.exercises = (data.exercises || []).map((ex) => ({
          ...ex,
          // Use getDurationSeconds to calculate duration (in seconds)
          duration: getDurationSeconds(ex),
        }));

        setWorkout(data);
        if (data.exercises.length > 0) {
          setTimeLeft(data.exercises[0].duration);
        } else {
          setError("This workout contains no exercises.");
        }
      } catch (err) {
        console.error("Failed to fetch workout:", err);
        setError("Workout not found or failed to load.");
      } finally {
        setLoading(false);
      }
    };

    if (token) {
        fetchWorkout();
    } else {
        // Handle case where required data is missing
        setError("Authentication required to load workout details.");
        setLoading(false);
    }
    
  }, [id, workout, token]); // Added token to dependencies

  // Countdown before exercise (Logic remains unchanged)
  useEffect(() => {
    if (!isCountdown) return;

    if (countdown <= 0) {
      setIsCountdown(false);
      setIsRunning(true);
      return;
    }

    const timer = setInterval(() => setCountdown((c) => Math.max(c - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [isCountdown, countdown]);

  // Timer for exercise / break (Logic remains unchanged, dependency updated)
  useEffect(() => {
    if (!isRunning || isCountdown) return;

    if (timeLeft <= 0) {
      handleNext();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((t) => Math.max(t - 1, 0));
      setTotalTime((t) => t + 1);
      // Track current exercise time
      if (!isBreak) {
        setExerciseTimes((prev) => {
          const newTimes = [...prev];
          newTimes[currentIndex] = (newTimes[currentIndex] || 0) + 1;
          return newTimes;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, timeLeft, isCountdown, isBreak, currentIndex, handleNext]); // Added handleNext dependency

  if (loading) return <div className="p-6">Loading workout...</div>;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!workout) return null;

  const currentExercise = workout.exercises[currentIndex];
  const nextIndex = currentIndex + 1;

  const overallProgress =
    workout.exercises.length > 0
      ? (completedExercises.length / workout.exercises.length) * 100
      : 0;

  const currentDuration = isBreak ? BREAK_DURATION : currentExercise.duration;

  // Current exercise progress calculation remains the same
  const exerciseProgress = currentDuration > 0
    ? ((currentDuration - timeLeft) / currentDuration) * 100
    : 0;

  return (
    <div className="min-h-screen bg-gray-100 flex justify-center items-center p-6">
      <div className="bg-white w-full max-w-md rounded-xl shadow-lg p-6">
        {/* HEADER */}
        <div className="text-center mb-5">
          <span className="px-3 py-1 text-sm bg-blue-100 text-blue-600 rounded-full">
            {workout.intensity || "High Intensity"}
          </span>

          <h1 className="text-4xl font-bold mt-2">
            {isCountdown ? countdown : formatTime(timeLeft)}
          </h1>

          <p className="text-gray-500">
            {!started
              ? "Ready to start"
              : isCountdown
              ? "Get Ready"
              : isBreak
              ? "Break Time"
              : "Exercise Time"}
          </p>
        </div>

        {/* PROGRESS */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span>Overall Progress</span>
            <span>{Math.round(overallProgress)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 bg-blue-500 rounded-full"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {/* CURRENT EXERCISE PROGRESS */}
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-1">
            <span>Current Exercise Progress</span>
            <span>{Math.round(exerciseProgress)}%</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full">
            <div
              className="h-2 bg-indigo-500 rounded-full"
              style={{ width: `${exerciseProgress}%` }}
            />
          </div>
        </div>

        {/* CARD */}
        <div className="bg-blue-50 rounded-lg p-4 mb-4 text-center">
          <h2 className="text-lg font-semibold">
            {isBreak ? "Rest" : currentExercise.name}
          </h2>
          <p className="text-sm text-gray-500">
            {isBreak
              ? `Prepare for next exercise (${formatTime(BREAK_DURATION)})`
              : `Target: ${formatTime(currentExercise.duration)}`}
          </p>
        </div>
        
        {/* NEXT UP */}
        {nextIndex < workout.exercises.length && (
            <div className="text-center text-sm text-gray-500 mb-6">
                Next Up: {workout.exercises[nextIndex].name}
            </div>
        )}


        {/* CONTROLS */}
        <div className="space-y-2 mb-4">
          {!started ? (
            <button
              onClick={handleStartWorkout}
              className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition"
            >
              Start Workout
            </button>
          ) : (
            <button
              onClick={() => setIsRunning((r) => !r)}
              disabled={isCountdown}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              {isRunning ? "Pause Workout" : "Resume Workout"}
            </button>
          )}

          <button
            onClick={handleNext}
            disabled={!started || isCountdown}
            className="w-full border border-gray-300 bg-white text-gray-700 py-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition"
          >
            {isBreak ? "Skip Rest" : "Skip Exercise"}
          </button>
        </div>
      </div>
    </div>
  );
}