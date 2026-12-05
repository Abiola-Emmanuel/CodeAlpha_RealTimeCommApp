import "dotenv/config.js";
import http from "http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js"
import { socketAuth } from "./middleware/socketAuth.js";
import { registerRoomHandlers } from "./sockets/roomHandlers.js";
import { registerSignalingHandlers } from "./sockets/signalingHandlers.js";
import { registerChatHandlers } from "./sockets/chatHandlers.js";

const app = express();
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

app.use(cors({ origin: CLIENT_URL }))
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" })
})
app.use("/api/auth", authRoutes)

const server = http.createServer(app)

const io = new Server(server, {
  cors: { origin: CLIENT_URL }
})

io.use(socketAuth);

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.user.name, socket.id);

  registerRoomHandlers(socket);
  registerSignalingHandlers(io, socket);
  registerChatHandlers(socket);

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.user.name, socket.id);
  });
});

const PORT = process.env.PORT || 5001;


connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});