import { Server } from "socket.io";
import http from "http";
import express from "express";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for debugging
    methods: ["GET", "POST"],
    credentials: true,
  },
});

export function getReceiverSocketId(userId) {
  return userSocketMap[userId];
}

// used to store online users
const userSocketMap = {}; // {userId: socketId}

io.on("connection", (socket) => {
  console.log("A user connected", socket.id);

  const userId = socket.handshake.query.userId;
  console.log("User ID from query:", userId);
  
  if (userId && userId !== "undefined") {
    userSocketMap[userId] = socket.id;
    console.log("Updated userSocketMap:", userSocketMap);
  }

  // io.emit() is used to send events to all the connected clients
  const onlineUsers = Object.keys(userSocketMap);
  console.log("Emitting online users:", onlineUsers);
  io.emit("getOnlineUsers", onlineUsers);

  socket.on("disconnect", () => {
    console.log("A user disconnected", socket.id);
    delete userSocketMap[userId];
    const onlineUsers = Object.keys(userSocketMap);
    console.log("After disconnect, online users:", onlineUsers);
    io.emit("getOnlineUsers", onlineUsers);
  });
});

export { io, app, server };
