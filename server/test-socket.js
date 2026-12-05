import { io } from "socket.io-client";

const token = process.argv[2];

const socket = io("http://localhost:5001", { auth: { token } });

socket.on("connect", () => {
  console.log("Connected, socket id:", socket.id);
  setTimeout(() => socket.disconnect(), 1000);
});

socket.on("connect_error", (err) => {
  console.log("Rejected:", err.message);
  socket.close();
});