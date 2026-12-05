import { io } from "socket.io-client";

const [tokenA, tokenB, tokenC] = process.argv.slice(2);
if (!tokenA || !tokenB || !tokenC) {
  console.log("Need 3 tokens: node test-signal.js TOKEN_A TOKEN_B TOKEN_C");
  process.exit(1);
}

const URL = "http://localhost:5001";
const a = io(URL, { auth: { token: tokenA } });
const b = io(URL, { auth: { token: tokenB } });
const c = io(URL, { auth: { token: tokenC } });

[a, b, c].forEach((s, i) => {
  const name = "ABC"[i];
  s.on("connect", () => console.log(name, "connected", s.id));
  s.on("connect_error", (e) => console.log(name, "connect error:", e.message));
});

a.on("signal:offer", (msg) => console.log("A got offer:", msg.data, "from B?", msg.from === b.id));
c.on("signal:offer", () => console.log("C got an offer (BAD)"));

setTimeout(() => {
  console.log("A creating room...");
  a.emit("room:create", (res) => {
    console.log("A created:", res);
    b.emit("room:join", { roomId: res.roomId }, (joinRes) => {
      console.log("B join result:", joinRes);
      b.emit("signal:offer", { to: a.id, data: "hello from B" });
      b.emit("signal:offer", { to: c.id, data: "should be blocked" });
    });
  });
}, 1000);

setTimeout(() => {
  console.log("done");
  process.exit(0);
}, 5000);