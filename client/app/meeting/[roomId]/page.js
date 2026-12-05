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

function MeetingContent() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const roomParam = params.roomId;
  const roomId = Array.isArray(roomParam) ? roomParam[0] : roomParam;
  const canvasRef = useRef(null);
  const [joined, setJoined] = useState(false);
  const [sharing, setSharing] = useState(false);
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
  const { remoteStreams, callPeers } = useWebRTC({ localStream: stream });
  const micOn = Boolean(stream) && media.micOn;
  const cameraOn = Boolean(stream) && media.cameraOn;
  const toggleMic = stream ? media.toggleMic : start;
  const toggleCamera = stream ? media.toggleCamera : start;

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

    socket.on("room:user-joined", onUserJoined);
    socket.on("room:user-left", onUserLeft);

    return () => {
      socket.off("room:user-joined", onUserJoined);
      socket.off("room:user-left", onUserLeft);
      if (joinedRef.current) socket.emit("room:leave");
    };
  }, []);

  const participants = [
    {
      id: "local",
      name: participantName,
      stream,
      isMuted: !micOn,
      cameraOff: !cameraOn,
      isLocal: true,
      isSpeaking: false,
    },
    ...peers.map((peer) => ({
      id: peer.socketId,
      name: peer.name,
      stream: remoteStreams[peer.socketId] ?? null,
      isMuted: false,
      cameraOff: !remoteStreams[peer.socketId],
      isLocal: false,
      isSpeaking: false,
    })),
  ];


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
    getSocket().emit("room:leave");
    stop();
    router.replace("/lobby");
  }

  function sendMessage(text) {
    setMessages((current) => [
      ...current,
      {
        id: `${Date.now()}-${current.length}`,
        sender: participantName,
        text,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isMine: true,
      },
    ]);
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
            onClick={() => setActivePanel((current) => current === "participants" ? null : "participants")}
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
        {whiteboardOpen ? (
          <WhiteboardPanel
            ref={canvasRef}
            tool={tool}
            color={color}
            size={size}
            onToolChange={setTool}
            onColorChange={setColor}
            onSizeChange={setSize}
            onClear={() => { }}
            participants={participants}
          />
        ) : (
          <VideoGrid participants={participants} />
        )}
      </main>

      <ControlBar
        micOn={micOn}
        cameraOn={cameraOn}
        sharing={sharing}
        whiteboardOpen={whiteboardOpen}
        chatOpen={activePanel === "chat"}
        onToggleMic={toggleMic}
        onToggleCamera={toggleCamera}
        onToggleShare={() => setSharing((value) => !value)}
        onToggleWhiteboard={() => setWhiteboardOpen((value) => !value)}
        onToggleChat={() => setActivePanel((current) => current === "chat" ? null : "chat")}
        onSendFile={() => { }}
        onLeave={leaveMeeting} />

      <ChatPanel
        messages={messages}
        onSend={sendMessage}
        open={activePanel === "chat"}
        onClose={() => setActivePanel(null)}
      />
      <ParticipantsList
        participants={participants}
        open={activePanel === "participants"}
        onClose={() => setActivePanel(null)}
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
