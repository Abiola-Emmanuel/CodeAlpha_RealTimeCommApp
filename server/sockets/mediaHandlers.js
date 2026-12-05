import { createLimiter } from "../utils/socketRateLimit.js";

let sharingSequence = 0;

export const registerMediaHandlers = (io, socket) => {
  const stateLimiter = createLimiter({ max: 20, windowMs: 1000 });

  socket.on("media:state", (payload) => {
    if (!stateLimiter()) return;

    const { micOn, cameraOn, sharing } = payload || {};
    if (
      typeof micOn !== "boolean" ||
      typeof cameraOn !== "boolean" ||
      typeof sharing !== "boolean"
    ) {
      return;
    }

    const roomId = socket.data.roomId;
    if (!roomId) return;

    const wasSharing = socket.data.mediaState?.sharing;
    socket.data.mediaState = { micOn, cameraOn, sharing };
    if (!sharing) {
      socket.data.mediaStateSharingOrder = null;
    } else if (!wasSharing) {
      socket.data.mediaStateSharingOrder = ++sharingSequence;
    }

    socket.to(roomId).emit("media:state", {
      socketId: socket.id,
      micOn,
      cameraOn,
      sharing,
    });
  });

  socket.on("media:request", (callback) => {
    const roomId = socket.data.roomId;
    const room = roomId ? io.sockets.adapter.rooms.get(roomId) : null;
    const states = [...(room || [])]
      .filter((socketId) => socketId !== socket.id)
      .map((socketId) => io.sockets.sockets.get(socketId))
      .filter((peer) => peer?.data.mediaState)
      .sort(
        (a, b) =>
          (a.data.mediaStateSharingOrder || 0) -
          (b.data.mediaStateSharingOrder || 0)
      )
      .map((peer) => ({
        socketId: peer.id,
        ...peer.data.mediaState,
      }));

    callback?.({ success: true, states });
  });
};
