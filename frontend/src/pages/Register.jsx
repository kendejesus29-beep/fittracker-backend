import { useState } from "react";
import axios from "../api/axiosConfig";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Calendar, Target, Ruler, Weight, Lock, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";

const calculateAge = (dobString) => {
  if (!dobString) return "";
  const today = new Date();
  const birthDate = new Date(dobString);
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age > 0 ? age.toString() : "";
};

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "", email: "", age: "", weight: "", height: "", birthday: "", goal: "", password: "", confirmPassword: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "birthday") {
      setFormData((prev) => ({ ...prev, [name]: value, age: calculateAge(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) return toast.error("Passwords do not match");
    if (!formData.goal) return toast.error("Please select a fitness goal");

    setLoading(true);
    try {
      const payload = {
        fullName: formData.fullName,
        email: formData.email,
        password: formData.password,
        fitnessGoal: formData.goal,
        age: Number(formData.age),
        weightKg: Number(formData.weight),
        heightCm: Number(formData.height),
        dob: formData.birthday,
      };
      await axios.post("/api/auth/register", payload);
      toast.success("Account created! Welcome.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-[2.5rem] shadow-xl p-8 border border-slate-100">
        <button onClick={() => navigate("/login")} className="flex items-center gap-2 text-slate-400 hover:text-indigo-600 mb-6 font-bold transition">
          <ArrowLeft size={18} /> Back
        </button>

        <h1 className="text-3xl font-black text-slate-900">Create Account</h1>
        <p className="text-slate-500 mb-8 font-medium">Start your fitness journey today.</p>

        <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2 relative">
            <User className="absolute left-4 top-4 text-slate-400" size={18} />
            <input name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Full Name" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" required />
          </div>

          <div className="md:col-span-2 relative">
            <Mail className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" required />
          </div>

          <div className="relative">
            <Calendar className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="date" name="birthday" value={formData.birthday} onChange={handleChange} className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" required />
          </div>

          <div className="relative">
            <div className="absolute left-4 top-4 text-slate-400 text-sm font-bold">AGE:</div>
            <input type="number" name="age" value={formData.age} readOnly className="w-full pl-16 pr-4 py-4 bg-slate-100 border-none rounded-2xl font-bold text-indigo-600" placeholder="Age" />
          </div>

          <div className="relative">
            <Weight className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="number" name="weight" value={formData.weight} onChange={handleChange} placeholder="Weight (kg)" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" />
          </div>

          <div className="relative">
            <Ruler className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="number" name="height" value={formData.height} onChange={handleChange} placeholder="Height (cm)" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" />
          </div>

          <div className="md:col-span-2 relative">
            <Target className="absolute left-4 top-4 text-slate-400" size={18} />
            <select name="goal" value={formData.goal} onChange={handleChange} className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl appearance-none" required>
              <option value="">Select Fitness Goal</option>
              <option>Weight Loss</option><option>Muscle Gain</option><option>Strength Gain</option><option>General Fitness</option>
            </select>
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Password" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" required />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-4 text-slate-400" size={18} />
            <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Confirm" className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl" required />
          </div>

          <button type="submit" disabled={loading} className="md:col-span-2 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition flex justify-center items-center">
            {loading ? <Loader2 className="animate-spin" /> : "CREATE ACCOUNT"}
          </button>
        </form>
      </div>
    </div>
  );
}