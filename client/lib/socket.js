import { io } from "socket.io-client";

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SERVER_URL, {
      autoConnect: false,
      auth: (cb) => cb({ token: localStorage.getItem("token") }),
    });
  }
  return socket;
}

export function connectSocket() {
  const s = getSocket();
  if (s.connected) return Promise.resolve(s);

  return new Promise((resolve, reject) => {
    const onConnect = () => {
      s.off("connect_error", onError);
      resolve(s);
    };
    const onError = (err) => {
      s.off("connect", onConnect);
      s.disconnect();
      reject(new Error(err.message || "Could not connect to the server"));
    };
    s.once("connect", onConnect);
    s.once("connect_error", onError);
    s.connect();
  });
}

export function disconnectSocket() {
  if (socket) socket.disconnect();
}