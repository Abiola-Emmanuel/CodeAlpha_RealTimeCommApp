"use client";

import { useEffect, useRef } from "react";
import { MicOff } from "lucide-react";
import Avatar from "../ui/Avatar";

export default function VideoTile({
  stream = null,
  name = "Guest",
  isLocal = false,
  isMuted = false,
  cameraOff = false,
  isSpeaking = false,
  isSharing = false,
  isSpotlight = false,
  className = "",
}) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const showVideo = Boolean(stream) && !cameraOff;

  return (
    <div
      role="group"
      className={`relative isolate min-h-0 overflow-hidden rounded-2xl ${
        isSharing ? "bg-ink" : "bg-tile"
      } ${
        isSpeaking ? "ring-2 ring-primary-bright" : ""
      } ${className}`}
      aria-label={`Video tile for ${name}`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        aria-label={`${name}'s video`}
        className={`absolute inset-0 h-full w-full ${
          isSharing ? "object-contain" : "object-cover"
        } ${isLocal && !isSharing ? "-scale-x-100" : ""} ${showVideo ? "" : "hidden"}`}
      />
      {!showVideo && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Avatar name={name} size="xl" />
        </div>
      )}
      <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
        <span>{name}{isLocal ? " (you)" : ""}</span>
        {isMuted && (
          <>
            <MicOff size={13} aria-hidden="true" />
            <span className="sr-only">Microphone muted</span>
          </>
        )}
      </div>
      {isSpotlight && (
        <div className="absolute right-3 top-3 rounded-full bg-ink/80 px-3 py-1.5 text-xs font-bold text-white shadow-sm">
          {name} is presenting
        </div>
      )}
    </div>
  );
}
