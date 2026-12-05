import { Camera, CameraOff, Mic, MicOff } from "lucide-react";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import VideoTile from "./VideoTile";

export default function PreJoin({
  name = "Guest",
  stream = null,
  micOn = true,
  cameraOn = true,
  loading = false,
  error = "",
  onRetry = () => { },
  onToggleMic = () => { },
  onToggleCamera = () => { },
  onJoin = () => { },
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-5 py-10">
      <section className="w-full max-w-3xl rounded-3xl border border-line bg-surface p-5 shadow-xl shadow-ink/5 sm:p-8">
        <div className="mb-5 text-center">
          <p className="text-sm font-bold text-primary">Almost there</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Ready to join?</h1>
          <p className="mt-2 text-sm text-muted">Check your camera and microphone before entering.</p>
        </div>
        <VideoTile
          stream={stream}
          name={name}
          isLocal
          isMuted={!micOn}
          cameraOff={!cameraOn}
          className="aspect-video w-full"
        />
        {loading && !stream && (
          <p role="status" className="mt-4 text-center text-sm text-muted">
            Starting your camera…
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-ink"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetry}
              className="rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-bold text-ink hover:bg-surface-2"
            >
              Try again
            </button>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <IconButton label={micOn ? "Mute microphone" : "Unmute microphone"} onClick={onToggleMic} active={!micOn}>
            {micOn ? <Mic size={19} /> : <MicOff size={19} />}
          </IconButton>
          <IconButton label={cameraOn ? "Turn camera off" : "Turn camera on"} onClick={onToggleCamera} active={!cameraOn}>
            {cameraOn ? <Camera size={19} /> : <CameraOff size={19} />}
          </IconButton>
          <p className="min-w-[7rem] text-center text-sm font-bold text-ink">{name}</p>
          <Button size="lg" onClick={onJoin} className="w-full sm:w-auto">Join meeting</Button>
        </div>
      </section>
    </main>
  );
}