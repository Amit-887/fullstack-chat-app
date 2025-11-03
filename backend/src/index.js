import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";

import path from "path";

import { connectDB } from "./lib/db.js";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { app, server } from "./lib/socket.js";

dotenv.config();

const PORT = process.env.PORT || 5001;
const __dirname = path.resolve();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.NODE_ENV === "production" 
      ? ["https://your-frontend-url.netlify.app"] 
      : true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
  })
);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", timestamp: new Date().toISOString() });
});

// Debug endpoint to see all users (for testing)
app.get("/api/debug/users", async (req, res) => {
  try {
    const User = (await import("./models/user.model.js")).default;
    const users = await User.find({}).select("-password");
    res.json({ users, count: users.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Debug endpoint to test Socket.io
app.get("/api/debug/socket", async (req, res) => {
  try {
    const { io } = await import("./lib/socket.js");
    const socketCount = io.engine.clientsCount;
    res.json({ 
      socketCount, 
      message: "Socket.io server is running",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "../frontend/dist")));

  app.get("*", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend", "dist", "index.html"));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log("server is running on PORT:" + PORT);
  console.log("Server accessible at:");
  console.log("- Local: http://localhost:" + PORT);
  console.log("- Network: http://YOUR_IP_ADDRESS:" + PORT);
  connectDB();
});
