import { useCallback, useEffect, useRef } from "react";
import { getSocket } from "../lib/socket";

const COLORS = { "primary-bright": "#0fa968", ink: "#12182b", amber: "#f5a524" };
const DRAWABLE = new Set(["pen", "eraser"]);

// Draw stroke.points from (fromIndex - 1) to the end. Points are fractions of the canvas width.
function drawStroke(ctx, stroke, fromIndex, canvasWidth) {
  const points = stroke.points;
  if (points.length === 0) return;

  const scale = canvasWidth / 1000;
  ctx.save();
  ctx.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = COLORS[stroke.color] ?? COLORS.ink;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = stroke.size * (stroke.tool === "eraser" ? 4 : 1) * scale;

  const start = Math.max(fromIndex - 1, 0);
  const first = points[start];
  ctx.beginPath();
  ctx.moveTo(first.x * canvasWidth, first.y * canvasWidth);
  if (points.length - start === 1) ctx.lineTo(first.x * canvasWidth, first.y * canvasWidth); // a dot
  for (let i = start + 1; i < points.length; i++) {
    ctx.lineTo(points[i].x * canvasWidth, points[i].y * canvasWidth);
  }
  ctx.stroke();
  ctx.restore();
}

export default function useWhiteboard({ canvasRef, active, joined, tool, color, size }) {
  const strokesRef = useRef([]);
  const byIdRef = useRef(new Map());
  const settingsRef = useRef({ tool, color, size });

  useEffect(() => {
    settingsRef.current = { tool, color, size };
  }, [tool, color, size]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokesRef.current.forEach((stroke) => drawStroke(ctx, stroke, 0, canvas.width));
  }, [canvasRef]);

  const drawNew = useCallback(
    (stroke, fromIndex) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      drawStroke(canvas.getContext("2d"), stroke, fromIndex, canvas.width);
    },
    [canvasRef]
  );

  const replaceStrokes = useCallback(
    (strokes) => {
      strokesRef.current = strokes;
      byIdRef.current = new Map(strokes.map((s) => [s.id, s]));
      redraw();
    },
    [redraw]
  );

  // Strokes from other people. These stay active even while the whiteboard is closed.
  useEffect(() => {
    const socket = getSocket();

    const onStart = (stroke) => {
      if (byIdRef.current.has(stroke.id)) return;
      strokesRef.current.push(stroke);
      byIdRef.current.set(stroke.id, stroke);
      drawNew(stroke, 0);
    };
    const onPoints = ({ id, points }) => {
      const stroke = byIdRef.current.get(id);
      if (!stroke) return;
      const from = stroke.points.length;
      stroke.points.push(...points);
      drawNew(stroke, from);
    };
    const onClear = () => replaceStrokes([]);

    socket.on("board:stroke-start", onStart);
    socket.on("board:stroke-points", onPoints);
    socket.on("board:clear", onClear);
    return () => {
      socket.off("board:stroke-start", onStart);
      socket.off("board:stroke-points", onPoints);
      socket.off("board:clear", onClear);
    };
  }, [drawNew, replaceStrokes]);

  // When we join, ask the server for everything drawn so far.
  useEffect(() => {
    if (!joined) return;
    getSocket()
      .timeout(5000)
      .emit("board:request", (err, res) => {
        if (err || !res?.success) return;
        replaceStrokes(res.strokes);
      });
  }, [joined, replaceStrokes]);

  // Drawing on the canvas, only while the whiteboard is open.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!active || !canvas) return;
    const socket = getSocket();

    canvas.style.touchAction = "none";
    canvas.style.cursor = "crosshair";

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      redraw();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let current = null; // the stroke I'm drawing right now
    let pending = []; // points not yet sent
    let timer = null;

    const toPoint = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.width,
      };
    };

    const flush = () => {
      timer = null;
      if (!current || pending.length === 0) return;
      socket.emit("board:stroke-points", { id: current.id, points: pending });
      pending = [];
    };

    const onDown = (event) => {
      const { tool, color, size } = settingsRef.current;
      if (!DRAWABLE.has(tool) || event.button > 0) return;
      canvas.setPointerCapture(event.pointerId);

      const point = toPoint(event);
      current = { id: crypto.randomUUID(), tool, color, size, points: [point] };
      strokesRef.current.push(current);
      byIdRef.current.set(current.id, current);
      drawNew(current, 0);
      socket.emit("board:stroke-start", { id: current.id, tool, color, size, point });
    };

    const onMove = (event) => {
      if (!current) return;
      const point = toPoint(event);
      const from = current.points.length;
      current.points.push(point);
      drawNew(current, from);
      pending.push(point);
      if (!timer) timer = setTimeout(flush, 30);
    };

    const onUp = () => {
      if (!current) return;
      if (timer) clearTimeout(timer);
      flush();
      current = null;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, [active, canvasRef, redraw, drawNew]);

  const clear = useCallback(() => {
    replaceStrokes([]);
    getSocket().emit("board:clear");
  }, [replaceStrokes]);

  return { clear };
}