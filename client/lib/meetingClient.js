import { connectSocket } from "./socket";

function request(socket, event, payload) {
  return new Promise((resolve, reject) => {
    const callback = (err, res) => {
      if (err) return reject(new Error("The server took too long to respond"));
      if (!res?.success) return reject(new Error(res?.message || res?.error || "Request failed"));
      resolve(res);
    };
    const args = payload === undefined ? [callback] : [payload, callback];
    socket.timeout(5000).emit(event, ...args);
  });
}

export async function createRoom() {
  const socket = await connectSocket();
  return request(socket, "room:create");
}

export async function joinRoom(roomId) {
  const socket = await connectSocket();
  return request(socket, "room:join", { roomId });
}