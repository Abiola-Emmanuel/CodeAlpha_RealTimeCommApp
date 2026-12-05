import { createLimiter } from "../utils/socketRateLimit.js";

const SIGNAL_EVENTS = ["signal:offer", "signal:answer", "signal:ice"];

export const registerSignalingHandlers = (io, socket) => {
  const signalLimiter = createLimiter({ max: 200, windowMs: 10000 });

  SIGNAL_EVENTS.forEach((event) => {
    socket.on(event, (payload) => {
      if (!signalLimiter()) return;

      const { to, data } = payload || {};
      const roomId = socket.data.roomId;

      if (!roomId || typeof to !== "string" || data === undefined) return;

      const target = io.sockets.sockets.get(to);
      if (!target || target.data.roomId !== roomId) return;

      target.emit(event, { from: socket.id, data });
    });
  });
};