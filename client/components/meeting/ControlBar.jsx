import {
  Camera,
  CameraOff,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  Paperclip,
  PencilLine,
  PhoneOff,
} from "lucide-react";
import IconButton from "../ui/IconButton";

const noop = () => { };

export default function ControlBar({
  micOn = true,
  cameraOn = true,
  sharing = false,
  whiteboardOpen = false,
  chatOpen = false,
  chatUnread = 0,
  onToggleMic = noop,
  onToggleCamera = noop,
  onToggleShare = noop,
  onToggleWhiteboard = noop,
  onToggleChat = noop,
  onSendFile = noop,
  onLeave = noop,
}) {
  return (
    <div className="fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-0.5 rounded-full border border-line bg-surface p-2 shadow-xl shadow-ink/15 sm:bottom-6 sm:gap-2 sm:p-2.5">
      <IconButton label={micOn ? "Mute microphone" : "Unmute microphone"} onClick={onToggleMic} active={!micOn} className="h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11">
        {micOn ? <Mic size={19} /> : <MicOff size={19} />}
      </IconButton>
      <IconButton label={cameraOn ? "Turn camera off" : "Turn camera on"} onClick={onToggleCamera} active={!cameraOn} className="h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11">
        {cameraOn ? <Camera size={19} /> : <CameraOff size={19} />}
      </IconButton>
      <IconButton label={sharing ? "Stop sharing screen" : "Share screen"} onClick={onToggleShare} active={sharing} className="h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11">
        <MonitorUp size={19} />
      </IconButton>
      <IconButton label={whiteboardOpen ? "Close whiteboard" : "Open whiteboard"} onClick={onToggleWhiteboard} active={whiteboardOpen} className={whiteboardOpen ? "h-9 w-9 border-0 bg-primary text-white hover:bg-primary-ink sm:h-11 sm:w-11" : "h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11"}>
        <PencilLine size={19} />
      </IconButton>
      <IconButton label="Send a file" onClick={onSendFile} className="h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11">
        <Paperclip size={19} />
      </IconButton>
      <IconButton
        label={
          chatOpen
            ? "Close chat"
            : chatUnread > 0
              ? `Open chat, ${chatUnread} unread ${chatUnread === 1 ? "message" : "messages"}`
              : "Open chat"
        }
        onClick={onToggleChat}
        active={chatOpen}
        className="relative h-9 w-9 border-0 bg-surface-2 sm:h-11 sm:w-11"
      >
        <MessageSquare size={19} />
        {chatUnread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white shadow-sm"
          >
            {chatUnread > 99 ? "99+" : chatUnread}
          </span>
        )}
      </IconButton>
      <button
        type="button"
        onClick={onLeave}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-3 text-sm font-extrabold text-white hover:bg-danger/90 sm:h-11 sm:px-5"
        aria-label="Leave meeting"
      >
        <PhoneOff size={17} aria-hidden="true" />
        <span className="hidden sm:inline">Leave</span>
      </button>
    </div>
  );
}
