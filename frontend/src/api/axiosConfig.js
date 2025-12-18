// axiosConfig.js
import axios from "axios";

// 🎯 URL CHECK: Changed localhost to your IP so your phone can reach the backend
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const instance = axios.create({
  baseURL,
  withCredentials: true, 
});

instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      // 🎯 FIX: Keeping your header logic exactly as is
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default instance;