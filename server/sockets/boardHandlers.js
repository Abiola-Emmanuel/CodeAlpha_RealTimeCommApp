

import { createLimiter } from "../utils/socketRateLimit.js";

const MAX_STROKES = 3000;
const MAX_POINTS_PER_STROKE = 5000;
const MAX_TOTAL_POINTS = 150000;
const MAX_BATCH = 200;
const TOOLS = new Set(["pen", "eraser"]);
const COLORS = new Set(["primary-bright", "ink", "amber"]);

// roomId -> { strokes: Map(strokeId -> stroke), points: number }
const boards = new Map();
let sweeper = null;

const isPoint = (p) =>
  p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.abs(p.x) <= 10 && Math.abs(p.y) <= 10;

const cleanPoint = (p) => ({ x: p.x, y: p.y });

const publicStroke = ({ id, tool, color, size, points }) => ({ id, tool, color, size, points });

export const registerBoardHandlers = (io, socket) => {
  const strokeStartLimiter = createLimiter({ max: 20, windowMs: 1000 });
  const strokePointsLimiter = createLimiter({ max: 60, windowMs: 1000 });
  const clearLimiter = createLimiter({ max: 3, windowMs: 5000 });

  // Every minute, forget boards whose room no longer exists.
  if (!sweeper) {
    sweeper = setInterval(() => {
      for (const roomId of boards.keys()) {
        if (!io.sockets.adapter.rooms.has(roomId)) boards.delete(roomId);
      }
    }, 60000);
    sweeper.unref();
  }

  const getBoard = () => {
    const roomId = socket.data.roomId;
    if (!roomId) return null;
    if (!boards.has(roomId)) boards.set(roomId, { strokes: new Map(), points: 0 });
    return { roomId, board: boards.get(roomId) };
  };

  socket.on("board:request", (callback) => {
    const found = getBoard();
    if (!found) return callback?.({ success: false, strokes: [] });
    callback?.({ success: true, strokes: [...found.board.strokes.values()].map(publicStroke) });
  });

  socket.on("board:stroke-start", (payload) => {
    if (!strokeStartLimiter()) return;

    const found = getBoard();
    if (!found) return;
    const { roomId, board } = found;
    const { id, tool, color, size, point } = payload || {};

    if (typeof id !== "string" || id.length > 64 || board.strokes.has(id)) return;
    if (!TOOLS.has(tool) || !COLORS.has(color) || !Number.isFinite(size) || !isPoint(point)) return;
    if (board.strokes.size >= MAX_STROKES || board.points >= MAX_TOTAL_POINTS) return;

    const stroke = {
      id,
      owner: socket.id,
      tool,
      color,
      size: Math.min(Math.max(size, 1), 12),
      points: [cleanPoint(point)],
    };
    board.strokes.set(id, stroke);
    board.points += 1;
    socket.to(roomId).emit("board:stroke-start", publicStroke(stroke));
  });

  socket.on("board:stroke-points", (payload) => {
    if (!strokePointsLimiter()) return;

    const found = getBoard();
    if (!found) return;
    const { roomId, board } = found;
    const { id, points } = payload || {};

    const stroke = typeof id === "string" ? board.strokes.get(id) : null;
    if (!stroke || stroke.owner !== socket.id || !Array.isArray(points)) return;

    const room = Math.min(
      MAX_POINTS_PER_STROKE - stroke.points.length,
      MAX_TOTAL_POINTS - board.points
    );
    const accepted = points.slice(0, MAX_BATCH).filter(isPoint).map(cleanPoint).slice(0, Math.max(0, room));
    if (accepted.length === 0) return;

    stroke.points.push(...accepted);
    board.points += accepted.length;
    socket.to(roomId).emit("board:stroke-points", { id, points: accepted });
  });

  socket.on("board:clear", () => {
    if (!clearLimiter()) return;

    const found = getBoard();
    if (!found) return;
    found.board.strokes.clear();
    found.board.points = 0;
    socket.to(found.roomId).emit("board:clear");
  });
};