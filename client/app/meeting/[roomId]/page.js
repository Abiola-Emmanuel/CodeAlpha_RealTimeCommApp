"use client";

import { useRef, useState, useEffect } from "react";
import useLocalMedia from "../../../hooks/useLocalMedia.js";
import { useParams, useRouter } from "next/navigation";
import { Copy, Video } from "lucide-react";
import Avatar from "../../../components/ui/Avatar";
import Button from "../../../components/ui/Button";
import ChatPanel from "../../../components/meeting/ChatPanel";
import ControlBar from "../../../components/meeting/ControlBar";
import ParticipantsList from "../../../components/meeting/ParticipantsList";
import PreJoin from "../../../components/meeting/PreJoin";
import VideoGrid from "../../../components/meeting/VideoGrid";
import WhiteboardPanel from "../../../components/meeting/WhiteboardPanel";
import RequireAuth from "../../../context/RequireAuth";
import { useAuth } from "../../../context/AuthContext";
import { connectSocket, getSocket } from "../../../lib/socket";
import { joinRoom } from "../../../lib/meetingClient";
import useWebRTC from "../../../hooks/useWebRTC.js";
import useFileTransfer, { formatSize } from "../../../hooks/useFileTransfer.js";
import useMediaState from "../../../hooks/useMediaState.js";
import useWhiteboard from "../../../hooks/useWhiteboard.js";

function MeetingContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const roomParam = params.roomId;
  const roomId = Array.isArray(roomParam) ? roomParam[0] : roomParam;
  const canvasRef = useRef(null);
  const [joined, setJoined] = useState(false);
  const [whiteboardOpen, setWhiteboardOpen] = useState(false);
  const [activePanel, setActivePanel] = useState(null);
  const [copyNotice, setCopyNotice] = useState("");
  const [tool, setTool] = useState("pen");
  const [color, setColor] = useState("primary-bright");
  const [size, setSize] = useState(4);
  const [messages, setMessages] = useState([]);
  const participantName = user?.name || "You";
  const [peers, setPeers] = useState([]);
  const [joinError, setJoinError] = useState("");
  const joiningRef = useRef(false);
  const joinedRef = useRef(false);
  const media = useLocalMedia();
  const { stream, start, stop } = media;
  const { remoteStreams, callPeers, screenStream, startShare, stopShare, sendFile, onData } = useWebRTC({ localStream: stream });
  const { files, share } = useFileTransfer({ sendFile, onData, peers });
  const fileInputRef = useRef(null);
  const whiteboard = useWhiteboard({ canvasRef, active: joined && whiteboardOpen, joined, tool, color, size });
  const sharing = Boolean(screenStream); const micOn = Boolean(stream) && media.micOn;
  const cameraOn = Boolean(stream) && media.cameraOn;
  const toggleMic = stream ? media.toggleMic : start;
  const toggleCamera = stream ? media.toggleCamera : start;
  const { mediaStates, sharingOrder } = useMediaState({ joined, micOn, cameraOn, sharing });
  const activePanelRef = useRef(null);
  const [chatUnread, setChatUnread] = useState(0);

  useEffect(() => {
    start();
  }, [start]);

  useEffect(() => {
    const socket = getSocket();

    const onUserJoined = (person) => {
      setPeers((current) =>
        current.some((p) => p.socketId === person.socketId) ? current : [...current, person]
      );
    };
    const onUserLeft = ({ socketId }) => {
      setPeers((current) => current.filter((p) => p.socketId !== socketId));
    };

    const onChatMessage = (msg) => {
      setMessages((current) => [
        ...current,
        {
          id: msg.id,
          sender: msg.sender,
          text: msg.text,
          time: new Date(msg.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isMine: false,
        },
      ]);
      if (activePanelRef.current !== "chat") {
        setChatUnread((current) => current + 1);
      }
    };

    socket.on("room:user-joined", onUserJoined);
    socket.on("room:user-left", onUserLeft);
    socket.on("chat:message", onChatMessage);


    return () => {
      socket.off("room:user-joined", onUserJoined);
      socket.off("room:user-left", onUserLeft);
      socket.off("chat:message", onChatMessage);
      if (joinedRef.current) socket.emit("room:leave");
    };
  }, []);

  const participants = [
    {
      id: "local",
      name: participantName,
      isMuted: !micOn,
      stream: screenStream ?? stream,
      cameraOff: sharing ? false : !cameraOn,
      isSharing: sharing,
      sharingOrder,
      isLocal: true,
      isSpeaking: false,
    },
    ...peers.map((peer) => {
      const state = mediaStates[peer.socketId];
      const remoteStream = remoteStreams[peer.socketId] ?? null;
      const isSharing = state?.sharing === true;

      return {
        id: peer.socketId,
        name: peer.name,
        stream: remoteStream,
        isMuted: state?.micOn === false,
        cameraOff: !isSharing && (!remoteStream || state?.cameraOn === false),
        isSharing,
        sharingOrder: state?.sharingOrder ?? null,
        isLocal: false,
        isSpeaking: false,
      };
    }),
  ];

  function togglePanel(panel) {
    const next = activePanelRef.current === panel ? null : panel;
    activePanelRef.current = next;
    setActivePanel(next);
    if (next === "chat") setChatUnread(0);
  }

  function closePanel() {
    activePanelRef.current = null;
    setActivePanel(null);
  }

  async function copyValue(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      setCopyNotice(`${label} copied`);
      window.setTimeout(() => setCopyNotice(""), 1800);
    } catch {
      setCopyNotice(`Unable to copy the ${label.toLowerCase()}. Check browser clipboard permissions.`);
    }
  }

  async function handleJoin() {
    if (joiningRef.current) return;
    joiningRef.current = true;
    setJoinError("");
    try {
      await connectSocket();
      const res = await joinRoom(roomId);
      setPeers(res.participants);
      callPeers(res.participants.map((p) => p.socketId));
      joinedRef.current = true;
      setJoined(true);
    } catch (err) {
      setJoinError(err.message);
    } finally {
      joiningRef.current = false;
    }
  }

  function leaveMeeting() {
    joinedRef.current = false;
    stopShare();
    getSocket().emit("room:leave");
    stop();
    router.replace("/lobby");
  }

  function sendMessage(text) {
    const clean = text.trim();
    if (!clean) return;

    getSocket().emit("chat:message", { text: clean });

    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        sender: participantName,
        text: clean,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isMine: true,
      },
    ]);
  }

  async function handleFilePicked(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      await share(file);
    } catch (err) {
      setCopyNotice(err.message);
      window.setTimeout(() => setCopyNotice(""), 2500);
    }
  }

  if (!joined) {
    return (
      <PreJoin
        name={participantName}
        stream={stream}
        micOn={micOn}
        cameraOn={cameraOn}
        loading={media.loading}
        error={joinError || media.error}
        onRetry={joinError ? handleJoin : start}
        onJoin={handleJoin}
        onToggleMic={toggleMic}
        onToggleCamera={toggleCamera}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="sticky top-0 z-10 grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center border-b border-line bg-surface px-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => router.push("/lobby")}
            aria-label="Return to lobby"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white hover:bg-primary-ink"
          >
            <Video size={18} />
          </button>
          <button
            type="button"
            onClick={() => copyValue(roomId || "", "Meeting code")}
            className="inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-bg px-3 py-2 text-xs font-extrabold text-ink hover:bg-surface-2 sm:text-sm"
            aria-label={`Copy meeting code ${roomId}`}
          >
            <span className="max-w-20 truncate sm:max-w-none">{roomId}</span>
            <Copy size={14} aria-hidden="true" />
          </button>
        </div>

        <h1 className="px-2 text-center text-sm font-extrabold text-ink sm:text-base">
          {whiteboardOpen ? "Whiteboard" : "Meeting"}
        </h1>

        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => togglePanel("participants")}
            className="flex -space-x-2"
            aria-label={`Show participants (${participants.length})`}
          >
            {participants.slice(0, 4).map((person, index) => (
              <Avatar key={person.id} name={person.name} size="sm" className={`h-8 w-8 border-2 border-surface text-[10px] sm:h-9 sm:w-9 ${index > 1 ? "hidden sm:inline-flex" : ""}`} />
            ))}
          </button>
          <Button
            size="sm"
            className="px-3 sm:px-5"
            onClick={() => copyValue(window.location.href, "Invite link")}
          >
            {copyNotice === "Invite link copied" ? "Copied" : "Invite"}
          </Button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1500px] flex-1 flex-col px-3 pb-28 pt-4 sm:px-6 sm:pt-5">
        {copyNotice && (
          <p role="status" aria-live="polite" className="fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-lg">
            {copyNotice}
          </p>
        )}
        {whiteboardOpen && (
          <WhiteboardPanel
            ref={canvasRef}
            tool={tool}
            color={color}
            size={size}
            onToolChange={setTool}
            onColorChange={setColor}
            onSizeChange={setSize}
            onClear={whiteboard.clear}
            participants={participants}
          />
        )}
        <div className={whiteboardOpen ? "hidden" : "contents"}>
          <VideoGrid participants={participants} />
        </div>
      </main>

      <ControlBar
        micOn={micOn}
        cameraOn={cameraOn}
        sharing={sharing}
        whiteboardOpen={whiteboardOpen}
        chatOpen={activePanel === "chat"}
        chatUnread={chatUnread}
        onToggleMic={toggleMic}
        onToggleCamera={toggleCamera}
        onToggleShare={() => (sharing ? stopShare() : startShare())} onToggleWhiteboard={() => setWhiteboardOpen((value) => !value)}
        onToggleChat={() => togglePanel("chat")}
        onSendFile={() => fileInputRef.current?.click()}
        onLeave={leaveMeeting} />

      <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePicked} />

      {files.length > 0 && (
        <div className="fixed bottom-24 left-3 z-30 w-72 max-w-[calc(100%-1.5rem)] space-y-3 rounded-2xl border border-line bg-surface p-3 shadow-xl sm:bottom-28">
          <p className="text-xs font-extrabold text-muted">Shared files</p>
          {files.slice(-4).map((file) => (
            <div key={file.id} className="space-y-1">
              <p className="truncate text-sm font-bold text-ink">{file.name}</p>
              <p className="text-xs text-muted">
                {file.direction === "sent" ? "You sent" : `From ${file.from}`} · {formatSize(file.size)}
                {file.status === "failed" && " · failed"}
              </p>
              {file.status === "receiving" || file.status === "sending" ? (
                <div className="h-1.5 rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.round(file.progress * 100)}%` }}
                  />
                </div>
              ) : file.url ? (
                <a href={file.url} download={file.name} className="text-xs font-extrabold text-primary hover:underline">
                  Download
                </a>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <ChatPanel
        messages={messages}
        onSend={sendMessage}
        open={activePanel === "chat"}
        onClose={closePanel}
      />
      <ParticipantsList
        participants={participants}
        open={activePanel === "participants"}
        onClose={closePanel}
      />
    </div>
  );
}

export default function MeetingPage() {
  return (
    <RequireAuth>
      <MeetingContent />
    </RequireAuth>
  );
}
