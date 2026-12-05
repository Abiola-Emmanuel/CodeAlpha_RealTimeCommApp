import "dotenv/config.js";
import http from "http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js"
import { socketAuth } from "./middleware/socketAuth.js";
import { registerRoomHandlers } from "./sockets/roomHandlers.js";
import { registerSignalingHandlers } from "./sockets/signalingHandlers.js";
import { registerChatHandlers } from "./sockets/chatHandlers.js";
import { registerBoardHandlers } from "./sockets/boardHandlers.js";
import { registerMediaHandlers } from "./sockets/mediaHandlers.js";

const missingConfig = ["JWT_SECRET", "MONGO_URI"].filter(
  (key) => !process.env[key]
);

if (missingConfig.length > 0) {
  console.error(`Missing required environment variable(s): ${missingConfig.join(", ")}`);
  process.exit(1);
}

const app = express();
app.set("trust proxy", 1);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  skip: (req) =>
    req.method === "POST" && /^\/auth\/(register|login)\/?$/.test(req.path),
  handler: (_req, res) =>
    res.status(429).json({
      success: false,
      message: "Too many requests, please try again later.",
    }),
});

app.use(helmet());
app.use(cors({ origin: CLIENT_URL }))
app.use("/api", apiRateLimiter);
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" })
})
app.use("/api/auth", authRoutes)
app.use("/api", (_req, res) =>
  res.status(404).json({ success: false, message: "Not found" })
);
app.use((error, _req, res, _next) => {
  console.error("Express request failed:", error.name);
  const status =
    Number.isInteger(error.status) && error.status >= 400 && error.status < 500
      ? error.status
      : 500;
  res.status(status).json({ success: false, message: "Something went wrong" });
});

const server = http.createServer(app)

const io = new Server(server, {
  cors: { origin: CLIENT_URL },
  maxHttpBufferSize: 1e6,
})

io.use(socketAuth);

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.user.name, socket.id);

  registerRoomHandlers(socket);
  registerSignalingHandlers(io, socket);
  registerChatHandlers(socket);
  registerBoardHandlers(io, socket);
  registerMediaHandlers(io, socket);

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