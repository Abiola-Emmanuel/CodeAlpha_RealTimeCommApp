import { Download, FileText, Send } from "lucide-react";
import { useState } from "react";
import IconButton from "../ui/IconButton";
import SidePanel from "./SidePanel";

const noop = () => {};

function formatSize(size) {
  if (typeof size === "string") return size;
  if (typeof size !== "number" || size < 0) return "";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ChatPanel({ messages = [], onSend = noop, open, onClose }) {
  const [text, setText] = useState("");

  function submitMessage(event) {
    event.preventDefault();
    const message = text.trim();
    if (!message) return;
    onSend(message);
    setText("");
  }

  return (
    <SidePanel title="Chat" open={open} onClose={onClose}>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="my-auto text-center text-sm text-muted">Messages sent here are visible to everyone in the meeting.</p>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[90%] rounded-2xl p-3 text-sm ${
              message.isMine ? "ml-auto bg-primary-soft text-primary-ink" : "mr-auto bg-surface-2 text-ink"
            }`}
          >
            {!message.isMine && <p className="mb-1 text-xs font-extrabold">{message.sender}</p>}
            {message.type === "file" ? (
              <div role="group" aria-label={`Shared file ${message.name}`} className="flex items-center gap-2">
                <FileText size={18} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{message.name}</span>
                  {message.size !== undefined && (
                    <span className="block text-xs text-muted">{formatSize(message.size)}</span>
                  )}
                </span>
                <Download size={16} aria-hidden="true" />
              </div>
            ) : (
              <p className="whitespace-pre-wrap break-words">{message.text}</p>
            )}
            {message.time && <p className="mt-1 text-right text-[10px] text-muted">{message.time}</p>}
          </article>
        ))}
      </div>
      <form onSubmit={submitMessage} className="flex items-center gap-2 border-t border-line p-3">
        <label htmlFor="chat-message" className="sr-only">Write a message</label>
        <input
          id="chat-message"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Write a message..."
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm text-ink outline-none focus:border-primary-bright focus:ring-4 focus:ring-primary-soft"
        />
        <IconButton label="Send message" type="submit" disabled={!text.trim()} className="border-0 bg-primary text-white hover:bg-primary-ink disabled:opacity-50">
          <Send size={17} />
        </IconButton>
      </form>
    </SidePanel>
  );
}
