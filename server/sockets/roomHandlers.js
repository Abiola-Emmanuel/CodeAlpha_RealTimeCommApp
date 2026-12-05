import crypto from "crypto";
import { createLimiter } from "../utils/socketRateLimit.js";

const MAX_PARTICIPANTS = 6;

// roomId -> Map(socketId -> { socketId, userId, name })
const rooms = new Map();

const generateRoomId = () => {
  let id;
  do {
    id = crypto.randomBytes(3).toString("hex"); // e.g. "a3f9c2"
  } while (rooms.has(id));
  return id;
};

export const registerRoomHandlers = (socket) => {
  const createLimiterForSocket = createLimiter({ max: 5, windowMs: 60000 });
  const joinLimiter = createLimiter({ max: 10, windowMs: 60000 });

  const leaveRoom = () => {
    const roomId = socket.data.roomId;
    if (!roomId) return;

    socket.leave(roomId);
    socket.data.roomId = null;

    const room = rooms.get(roomId);
    if (!room) return;

    room.delete(socket.id);

    if (room.size === 0) {
      rooms.delete(roomId);
    } else {
      socket.to(roomId).emit("room:user-left", {
        socketId: socket.id,
        name: socket.user.name,
      });
    }
  };

  const joinRoom = (roomId) => {
    leaveRoom();

    const room = rooms.get(roomId);
    const existing = [...room.values()];
    const me = {
      socketId: socket.id,
      userId: socket.user.id,
      name: socket.user.name,
    };

    room.set(socket.id, me);
    socket.join(roomId);
    socket.data.roomId = roomId;

    socket.to(roomId).emit("room:user-joined", me);

    return existing;
  };

  socket.on("room:create", (callback) => {
    if (!createLimiterForSocket()) {
      return callback?.({ success: false, message: "Slow down" });
    }

    const roomId = generateRoomId();
    rooms.set(roomId, new Map());

    const participants = joinRoom(roomId);
    callback?.({ success: true, roomId, participants });
  });

  socket.on("room:join", ({ roomId } = {}, callback) => {
    if (!joinLimiter()) {
      return callback?.({ success: false, message: "Slow down" });
    }

    const id = String(roomId || "").trim().toLowerCase();
    const room = rooms.get(id);

    if (!room) {
      return callback?.({ success: false, message: "Room not found" });
    }

    if (socket.data.roomId === id) {
      const others = [...room.values()].filter((p) => p.socketId !== socket.id);
      return callback?.({ success: true, roomId: id, participants: others });
    }

    if (room.size >= MAX_PARTICIPANTS) {
      return callback?.({ success: false, message: "Room is full" });
    }

    const participants = joinRoom(id);
    callback?.({ success: true, roomId: id, participants });
  });

  socket.on("room:leave", leaveRoom);
  socket.on("disconnect", leaveRoom);
};