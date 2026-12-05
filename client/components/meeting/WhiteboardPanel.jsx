"use client";

import { forwardRef } from "react";
import {
  Eraser,
  MousePointer2,
  PencilLine,
  Square,
  Trash2,
  Type,
} from "lucide-react";
import Avatar from "../ui/Avatar";
import IconButton from "../ui/IconButton";

const noop = () => {};
const tools = [
  { id: "select", label: "Select", Icon: MousePointer2 },
  { id: "pen", label: "Pen", Icon: PencilLine },
  { id: "eraser", label: "Eraser", Icon: Eraser },
  { id: "shape", label: "Shapes", Icon: Square },
  { id: "text", label: "Text", Icon: Type },
];
const colors = [
  { id: "primary-bright", label: "Emerald", className: "bg-primary-bright" },
  { id: "ink", label: "Ink", className: "bg-ink" },
  { id: "amber", label: "Amber", className: "bg-amber" },
];

const WhiteboardPanel = forwardRef(function WhiteboardPanel(
  {
    tool = "pen",
    color = "primary-bright",
    size = 4,
    onToolChange = noop,
    onColorChange = noop,
    onSizeChange = noop,
    onClear = noop,
    participants = [],
  },
  canvasRef
) {
  return (
    <div className="flex min-h-[65vh] w-full gap-3 md:gap-4">
      <div className="z-10 flex shrink-0 flex-col items-center gap-2 self-start rounded-2xl border border-line bg-surface p-2 shadow-lg shadow-ink/10 sm:p-2.5">
        {tools.map(({ id, label, Icon }) => (
          <IconButton
            key={id}
            label={label}
            active={tool === id}
            onClick={() => onToolChange(id)}
            className="h-10 w-10 border-0"
          >
            <Icon size={19} />
          </IconButton>
        ))}
        <span className="my-1 h-px w-8 bg-line" />
        {colors.map(({ id, label, className }) => (
          <button
            key={id}
            type="button"
            aria-label={`${label} color`}
            aria-pressed={color === id}
            title={label}
            onClick={() => onColorChange(id)}
            className={`flex h-9 w-9 items-center justify-center rounded-full ${
              color === id ? "ring-2 ring-primary-bright ring-offset-2 ring-offset-surface" : ""
            }`}
          >
            <span className={`h-6 w-6 rounded-full ${className}`} />
          </button>
        ))}
        <span className="my-1 h-px w-8 bg-line" />
        <label htmlFor="whiteboard-size" className="sr-only">Brush size</label>
        <input
          id="whiteboard-size"
          type="range"
          min="1"
          max="12"
          value={size}
          onChange={(event) => onSizeChange(Number(event.target.value))}
          className="h-20 w-2 cursor-pointer accent-primary [writing-mode:vertical-lr] sm:h-24"
          aria-label="Brush size"
        />
        <IconButton label="Clear whiteboard" onClick={onClear} className="h-10 w-10 border-0 text-muted">
          <Trash2 size={17} />
        </IconButton>
      </div>

      <div className="whiteboard-grid relative h-[70vh] min-h-[65vh] min-w-0 flex-1 overflow-hidden rounded-3xl border border-line bg-surface">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Whiteboard canvas"
          className="absolute inset-0 h-full w-full"
        />
        <div className="pointer-events-none absolute right-3 top-3 flex gap-2 sm:right-5 sm:top-4">
          {participants.slice(0, 2).map((person) => (
            <div
              key={person.id}
              className="flex h-[68px] w-[86px] items-center justify-center rounded-2xl border-2 border-surface bg-tile shadow-md sm:h-20 sm:w-[108px]"
            >
              <Avatar name={person.name} size="sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

export default WhiteboardPanel;
