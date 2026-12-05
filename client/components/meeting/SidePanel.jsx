import { X } from "lucide-react";
import IconButton from "../ui/IconButton";

export default function SidePanel({ title, open, onClose, children }) {
  return (
    <aside
      aria-label={title}
      aria-hidden={!open}
      inert={!open}
      className={`fixed bottom-24 right-3 top-20 z-20 flex w-[min(24rem,calc(100%-1.5rem))] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-xl shadow-ink/15 transition-transform duration-300 sm:right-6 ${
        open ? "translate-x-0" : "pointer-events-none translate-x-[calc(100%+2rem)]"
      }`}
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-extrabold text-ink">{title}</h2>
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose} className="h-9 w-9">
          <X size={17} />
        </IconButton>
      </div>
      {children}
    </aside>
  );
}
