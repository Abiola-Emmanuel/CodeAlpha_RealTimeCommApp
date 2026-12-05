"use client";

import { useEffect, useRef } from "react";
import useLocalMedia from "@/hooks/useLocalMedia";

export default function MediaTest() {
  const { stream, micOn, cameraOn, loading, error, start, toggleMic, toggleCamera } =
    useLocalMedia();
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <main style={{ padding: 24 }}>
      <h1>Media test</h1>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: 480, background: "#000", borderRadius: 16 }}
      />
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button onClick={start} disabled={loading || !!stream}>Start camera</button>
        <button onClick={toggleMic} disabled={!stream}>{micOn ? "Mute" : "Unmute"}</button>
        <button onClick={toggleCamera} disabled={!stream}>{cameraOn ? "Camera off" : "Camera on"}</button>
      </div>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
    </main>
  );
}