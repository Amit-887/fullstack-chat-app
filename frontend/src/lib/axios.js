import axios from "axios";

console.log("Axios baseURL:", import.meta.env.MODE === "development" ? "http://localhost:5001/api" : "/api");

export const axiosInstance = axios.create({
  baseURL: import.meta.env.MODE === "development" 
    ? "http://10.10.198.210:5001/api" 
    : "https://your-backend-url.railway.app/api",
  withCredentials: true,
});

// Add a request interceptor to include the token in the Authorization header
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);
