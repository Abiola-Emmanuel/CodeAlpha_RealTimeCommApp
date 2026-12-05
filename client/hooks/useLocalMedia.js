"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const friendlyError = (err) => {
  switch (err?.name) {
    case "NotAllowedError":
      return "Camera or microphone access was blocked. Allow it in the browser's address bar, then try again.";
    case "NotFoundError":
      return "No camera or microphone was found on this device.";
    case "NotReadableError":
      return "Your camera or microphone is being used by another app.";
    default:
      return err?.message || "Could not access your camera or microphone.";
  }
};

export default function useLocalMedia() {
  const [stream, setStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const streamRef = useRef(null);
  const pendingRef = useRef(null);
  const unmountedRef = useRef(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const start = useCallback(() => {
    if (streamRef.current) return Promise.resolve(streamRef.current);
    if (pendingRef.current) return pendingRef.current;

    setLoading(true);
    setError("");

    pendingRef.current = (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(
            "Camera access needs a secure page (HTTPS or localhost)."
          );
        }

        const media = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
          audio: { echoCancellation: true, noiseSuppression: true },
        });

        if (unmountedRef.current) {
          media.getTracks().forEach((track) => track.stop());
          return null;
        }

        streamRef.current = media;
        setStream(media);
        setMicOn(true);
        setCameraOn(true);
        return media;
      } catch (err) {
        setError(friendlyError(err));
        return null;
      } finally {
        pendingRef.current = null;
        setLoading(false);
      }
    })();

    return pendingRef.current;
  }, []);

  const toggleMic = useCallback(() => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, []);

  const toggleCamera = useCallback(() => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCameraOn(track.enabled);
  }, []);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
      stop();
    };
  }, [stop]);

  return { stream, micOn, cameraOn, loading, error, start, stop, toggleMic, toggleCamera };
}