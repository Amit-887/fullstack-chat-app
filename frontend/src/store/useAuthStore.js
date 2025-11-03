import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

const BASE_URL = import.meta.env.MODE === "development" 
  ? "http://10.10.198.210:5001" 
  : "https://your-backend-url.railway.app";

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");

      set({ authUser: res.data });
      get().connectSocket();
    } catch (error) {
      console.log("Error in checkAuth:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      // Store token in localStorage
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }
      set({ authUser: res.data });
      toast.success("Account created successfully");
      get().connectSocket();
    } catch (error) {
      console.log("Error in signup:", error);
      console.log("Error details:", {
        message: error.message,
        code: error.code,
        response: error.response,
        request: error.request
      });
      toast.error(error.response?.data?.message || error.message || "An error occurred during signup");
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      // Store token in localStorage
      if (res.data.token) {
        localStorage.setItem("token", res.data.token);
      }
      set({ authUser: res.data });
      toast.success("Logged in successfully");

      get().connectSocket();
    } catch (error) {
      console.log("Error in login:", error);
      toast.error(error.response?.data?.message || "An error occurred during login");
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      localStorage.removeItem("token");
      set({ authUser: null });
      toast.success("Logged out successfully");
      get().disconnectSocket();
    } catch (error) {
      console.log("Error in logout:", error);
      toast.error(error.response?.data?.message || "An error occurred during logout");
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response?.data?.message || "An error occurred during profile update");
    } finally {
      set({ isUpdatingProfile: false });
    }
  },

  connectSocket: () => {
    const { authUser, socket } = get();
    console.log("Attempting to connect socket for user:", authUser);
    
    if (!authUser) {
      console.log("No auth user, skipping socket connection");
      return;
    }

    if (socket?.connected) {
      console.log("Socket already connected, skipping");
      return;
    }

    // Disconnect existing socket if any
    if (socket) {
      console.log("Disconnecting existing socket");
      socket.disconnect();
    }

    console.log("Connecting to socket at:", BASE_URL, "with userId:", authUser._id);
    const newSocket = io(BASE_URL, {
      query: {
        userId: authUser._id,
      },
      forceNew: true,
    });

    newSocket.on("connect", () => {
      console.log("Socket connected successfully:", newSocket.id);
    });

    newSocket.on("connect_error", (error) => {
      console.log("Socket connection error:", error);
    });

    newSocket.on("disconnect", (reason) => {
      console.log("Socket disconnected:", reason);
    });

    set({ socket: newSocket });

    newSocket.on("getOnlineUsers", (userIds) => {
      console.log("Received online users:", userIds);
      set({ onlineUsers: userIds });
    });

    // Listen for new messages globally to update user list order
    newSocket.on("newMessage", () => {
      // Import and call getUsers from chat store to refresh user list
      import("./useChatStore.js").then(({ useChatStore }) => {
        useChatStore.getState().getUsers();
      });
    });
  },
  disconnectSocket: () => {
    if (get().socket?.connected) get().socket.disconnect();
  },
}));
