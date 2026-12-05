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

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  const closePeer = useCallback((peerId) => {
    const entry = peersRef.current.get(peerId);
    if (entry) {
      entry.pc.close();
      peersRef.current.delete(peerId);
    }
    setRemoteStreams((current) => {
      const next = { ...current };
      delete next[peerId];
      return next;
    });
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
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
    } else {
      // No camera: still receive the other person's audio and video.
      pc.addTransceiver("audio", { direction: "recvonly" });
      pc.addTransceiver("video", { direction: "recvonly" });
    }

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
  }, []);

  // We are the new joiner: send an offer to everyone already in the room.
  const callPeers = useCallback(
    async (peerIds) => {
      for (const peerId of peerIds) {
        try {
          const { pc } = createPeer(peerId);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          getSocket().emit("signal:offer", { to: peerId, data: pc.localDescription.toJSON() });
        } catch (err) {
          console.error("Could not call", peerId, err);
        }
      }
    },
    [createPeer]
  );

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

  return { remoteStreams, callPeers };
}