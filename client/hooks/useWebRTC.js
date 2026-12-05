import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "../lib/socket";

const ICE_SERVERS = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
];

export default function useWebRTC({ localStream }) {
  const [remoteStreams, setRemoteStreams] = useState({});
  const peersRef = useRef(new Map()); // socketId -> { pc, pending: [] }
  const localStreamRef = useRef(localStream);
  const screenTrackRef = useRef(null);
  const [screenStream, setScreenStream] = useState(null);
  const channelsRef = useRef(new Map()); // peerId -> RTCDataChannel
  const dataListenersRef = useRef(new Set());

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  const closePeer = useCallback((peerId) => {
    const entry = peersRef.current.get(peerId);
    if (entry) {
      entry.pc.close();
      peersRef.current.delete(peerId);
    }

    channelsRef.current.delete(peerId);

    setRemoteStreams((current) => {
      const next = { ...current };
      delete next[peerId];
      return next;
    });
  }, []);

  const setupChannel = useCallback((peerId, channel) => {
    channel.binaryType = "arraybuffer";
    channelsRef.current.set(peerId, channel);

    channel.onmessage = (event) => {
      dataListenersRef.current.forEach((listener) => listener(peerId, event.data));
    };
    channel.onclose = () => {
      if (channelsRef.current.get(peerId) === channel) channelsRef.current.delete(peerId);
    };
  }, []);


  const createPeer = useCallback((peerId) => {
    const existing = peersRef.current.get(peerId);
    if (existing) return existing;

    const socket = getSocket();
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry = { pc, pending: [] };
    peersRef.current.set(peerId, entry);

    const stream = localStreamRef.current;
    if (stream) {
      // If we're already sharing our screen, new joiners get the screen, not the camera.
      const screenTrack = screenTrackRef.current;
      stream.getTracks().forEach((track) => {
        const toSend = track.kind === "video" && screenTrack ? screenTrack : track;
        pc.addTrack(toSend, stream);
      });
    } else {
      // No camera: still receive the other person's audio and video.
      pc.addTransceiver("audio", { direction: "recvonly" });
      pc.addTransceiver("video", { direction: "recvonly" });
    }

    // The caller (new joiner) creates the channel. The other side receives it.
    pc.ondatachannel = (event) => setupChannel(peerId, event.channel);

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("signal:ice", { to: peerId, data: event.candidate.toJSON() });
      }
    };

    pc.ontrack = (event) => {
      const remote = event.streams[0];
      if (!remote) return;
      setRemoteStreams((current) => ({ ...current, [peerId]: remote }));
    };

    pc.onconnectionstatechange = () => {
      console.log("peer", peerId, pc.connectionState);
    };

    return entry;
  }, [setupChannel]);


  const replaceVideoTrack = useCallback(async (track) => {
    for (const { pc } of peersRef.current.values()) {
      const transceiver = pc.getTransceivers().find((t) => t.receiver.track.kind === "video");
      if (transceiver) await transceiver.sender.replaceTrack(track);
    }
  }, []);

  const stopShare = useCallback(async () => {
    const track = screenTrackRef.current;
    if (!track) return;
    screenTrackRef.current = null;
    track.onended = null;
    track.stop();
    await replaceVideoTrack(localStreamRef.current?.getVideoTracks()[0] ?? null);
    setScreenStream(null);
  }, [replaceVideoTrack]);

  const startShare = useCallback(async () => {
    if (screenTrackRef.current) return;
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const track = display.getVideoTracks()[0];
      screenTrackRef.current = track;
      // Fires when the user clicks the browser's own "Stop sharing" bar.
      track.onended = () => stopShare();
      await replaceVideoTrack(track);
      setScreenStream(display);
    } catch (err) {
      // The user cancelled the picker. Nothing to do.
      if (err.name !== "NotAllowedError") console.error("Screen share failed", err);
    }
  }, [replaceVideoTrack, stopShare]);

  // We are the new joiner: send an offer to everyone already in the room.
  const callPeers = useCallback(
    async (peerIds) => {
      for (const peerId of peerIds) {
        try {
          const { pc } = createPeer(peerId);
          setupChannel(peerId, pc.createDataChannel("data"));
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          getSocket().emit("signal:offer", { to: peerId, data: pc.localDescription.toJSON() });
        } catch (err) {
          console.error("Could not call", peerId, err);
        }
      }
    },
    [createPeer, setupChannel]
  );

  const sendFile = useCallback(async (file, onProgress) => {
    const CHUNK_SIZE = 16 * 1024;
    const MAX_BUFFERED = 1024 * 1024;

    const channels = [...channelsRef.current.values()].filter((c) => c.readyState === "open");
    if (channels.length === 0) throw new Error("There is nobody else in the meeting");

    const waitForDrain = (channel) =>
      new Promise((resolve) => {
        channel.bufferedAmountLowThreshold = 256 * 1024;
        const done = () => {
          channel.removeEventListener("bufferedamountlow", done);
          channel.removeEventListener("close", done);
          resolve();
        };
        channel.addEventListener("bufferedamountlow", done);
        channel.addEventListener("close", done);
      });

    const id = crypto.randomUUID();
    const meta = JSON.stringify({ type: "file-meta", id, name: file.name, size: file.size, mime: file.type });
    channels.forEach((c) => c.send(meta));

    let offset = 0;
    let lastReported = 0;
    while (offset < file.size) {
      const chunk = await file.slice(offset, offset + CHUNK_SIZE).arrayBuffer();
      for (const channel of channels) {
        // Wait if this connection's send buffer is full, so we don't overflow it.
        while (channel.readyState === "open" && channel.bufferedAmount > MAX_BUFFERED) {
          await waitForDrain(channel);
        }
        if (channel.readyState === "open") channel.send(chunk);
      }
      offset += chunk.byteLength;
      const progress = offset / file.size;
      if (progress - lastReported >= 0.02 || progress === 1) {
        lastReported = progress;
        onProgress?.(progress);
      }
    }

    const end = JSON.stringify({ type: "file-end", id });
    channels.forEach((c) => c.readyState === "open" && c.send(end));
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const flushPending = async (entry) => {
      for (const candidate of entry.pending) {
        await entry.pc.addIceCandidate(candidate);
      }
      entry.pending = [];
    };

    const onOffer = async ({ from, data }) => {
      try {
        const entry = createPeer(from);
        await entry.pc.setRemoteDescription(data);
        await flushPending(entry);
        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        socket.emit("signal:answer", { to: from, data: entry.pc.localDescription.toJSON() });
      } catch (err) {
        console.error("Offer handling failed", err);
      }
    };

    const onAnswer = async ({ from, data }) => {
      try {
        const entry = peersRef.current.get(from);
        if (!entry) return;
        await entry.pc.setRemoteDescription(data);
        await flushPending(entry);
      } catch (err) {
        console.error("Answer handling failed", err);
      }
    };

    const onIce = async ({ from, data }) => {
      try {
        const entry = createPeer(from);
        if (entry.pc.remoteDescription) {
          await entry.pc.addIceCandidate(data);
        } else {
          entry.pending.push(data);
        }
      } catch (err) {
        console.error("ICE handling failed", err);
      }
    };

    const onUserLeft = ({ socketId }) => closePeer(socketId);

    socket.on("signal:offer", onOffer);
    socket.on("signal:answer", onAnswer);
    socket.on("signal:ice", onIce);
    socket.on("room:user-left", onUserLeft);

    const peers = peersRef.current;
    return () => {
      socket.off("signal:offer", onOffer);
      socket.off("signal:answer", onAnswer);
      socket.off("signal:ice", onIce);
      socket.off("room:user-left", onUserLeft);
      peers.forEach((entry) => entry.pc.close());
      peers.clear();
    };
  }, [createPeer, closePeer]);

  // Send a string or binary chunk to every connected person.
  const broadcastData = useCallback((data) => {
    channelsRef.current.forEach((channel) => {
      if (channel.readyState === "open") channel.send(data);
    });
  }, []);

  // Listen for anything that arrives. Returns a function that stops listening.
  const onData = useCallback((listener) => {
    dataListenersRef.current.add(listener);
    return () => dataListenersRef.current.delete(listener);
  }, []);

  return { remoteStreams, callPeers, screenStream, startShare, stopShare, broadcastData, sendFile, onData };
}