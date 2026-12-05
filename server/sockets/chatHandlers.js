import crypto from "crypto";
import { createLimiter } from "../utils/socketRateLimit.js";

const MAX_LENGTH = 1000;

export const registerChatHandlers = (socket) => {
  const messageLimiter = createLimiter({ max: 10, windowMs: 5000 });

  socket.on("chat:message", (payload, callback) => {
    if (!messageLimiter()) {
      return callback?.({ success: false, message: "Slow down" });
    }

    const roomId = socket.data.roomId;
    const text = typeof payload?.text === "string" ? payload.text.trim() : "";

    if (!roomId) return callback?.({ success: false, message: "Not in a room" });
    if (!text) return callback?.({ success: false, message: "Message is empty" });
    if (text.length > MAX_LENGTH) {
      return callback?.({ success: false, message: "Message is too long" });
    }

    const message = {
      id: crypto.randomUUID(),
      senderId: socket.id,
      sender: socket.user.name,
      text,
      time: Date.now(),
    };

    socket.to(roomId).emit("chat:message", message);
    callback?.({ success: true });
  });
};