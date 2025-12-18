const mongoose = require("mongoose");

const WorkoutExerciseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    duration: { type: Number, default: 60 }, // seconds
  },
  { _id: false }
);

const WorkoutSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: {
      type: String,
      enum: ["cardio", "stretch", "relax", "custom"],
      required: true,
    },
    duration: { type: Number }, // minutes (total)
    calories: { type: Number },
    intensity: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    exercises: [WorkoutExerciseSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Workout", WorkoutSchema);
