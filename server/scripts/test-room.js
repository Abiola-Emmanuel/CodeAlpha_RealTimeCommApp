import { io } from "socket.io-client";

const [tokenA, tokenB] = process.argv.slice(2);
if (!tokenA || !tokenB) {
  console.log("Usage: node test-room.js TOKEN_A TOKEN_B");
  process.exit(1);
}
const URL = "http://localhost:5001";

const a = io(URL, { auth: { token: tokenA } });
const b = io(URL, { auth: { token: tokenB } });

a.on("room:user-joined", (u) => console.log("A sees join:", u.name));
a.on("room:user-left", (u) => console.log("A sees leave:", u.name));

b.on("connect", () => {
  b.emit("room:join", { roomId: "nope" }, (res) => {
    console.log("B joins a wrong room:", res.message);
  });
});

a.on("connect", () => {
  a.emit("room:create", (res) => {
    console.log("A created room:", res.roomId);

    b.emit("room:join", { roomId: res.roomId }, (joinRes) => {
      console.log("B joined, people already there:", joinRes.participants.map((p) => p.name));

      setTimeout(() => b.emit("room:leave"), 500);
      setTimeout(() => {
        a.disconnect();
        b.disconnect();
      }, 1200);
    });
  });
});