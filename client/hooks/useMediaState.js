"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "../lib/socket";

const isValidState = (state) =>
  typeof state?.socketId === "string" &&
  typeof state.micOn === "boolean" &&
  typeof state.cameraOn === "boolean" &&
  typeof state.sharing === "boolean";

export default function useMediaState({ joined, micOn, cameraOn, sharing }) {
  const [mediaStates, setMediaStates] = useState({});
  const [sharingOrder, setSharingOrder] = useState(null);
  const mediaStatesRef = useRef({});
  const sharingOrderRef = useRef(0);
  const previousSharingRef = useRef(sharing);
  const stateVersionsRef = useRef(new Map());
  const requestedRef = useRef(false);

  const updateMediaStates = useCallback((update) => {
    const next = update(mediaStatesRef.current);
    mediaStatesRef.current = next;
    setMediaStates(next);
  }, []);

  useEffect(() => {
    if (sharing && !previousSharingRef.current) {
      sharingOrderRef.current += 1;
      setSharingOrder(sharingOrderRef.current);
    } else if (!sharing) {
      setSharingOrder(null);
    }
    previousSharingRef.current = sharing;
  }, [sharing]);

  useEffect(() => {
    if (!joined) {
      requestedRef.current = false;
      mediaStatesRef.current = {};
      stateVersionsRef.current.clear();
      return;
    }

    const socket = getSocket();
    let active = true;

    const onMediaState = (state) => {
      if (!isValidState(state)) return;
      const { socketId, micOn: remoteMicOn, cameraOn: remoteCameraOn, sharing: remoteSharing } = state;
      const version = (stateVersionsRef.current.get(socketId) || 0) + 1;
      stateVersionsRef.current.set(socketId, version);

      updateMediaStates((current) => {
        const previous = current[socketId];
        return {
          ...current,
          [socketId]: {
            micOn: remoteMicOn,
            cameraOn: remoteCameraOn,
            sharing: remoteSharing,
            sharingOrder: remoteSharing
              ? previous?.sharing
                ? previous.sharingOrder
                : ++sharingOrderRef.current
              : null,
          },
        };
      });
    };

    const onUserLeft = ({ socketId }) => {
      if (typeof socketId !== "string") return;
      stateVersionsRef.current.delete(socketId);
      updateMediaStates((current) => {
        const next = { ...current };
        delete next[socketId];
        return next;
      });
    };

    socket.on("media:state", onMediaState);
    socket.on("room:user-left", onUserLeft);

    if (!requestedRef.current) {
      requestedRef.current = true;
      const versionsAtRequest = new Map(stateVersionsRef.current);
      socket.timeout(5000).emit("media:request", (error, response) => {
        if (!active || error || !response?.success || !Array.isArray(response.states)) return;

        updateMediaStates((current) => {
          const next = { ...current };
          response.states.forEach((state) => {
            if (!isValidState(state)) return;
            const { socketId, micOn: remoteMicOn, cameraOn: remoteCameraOn, sharing: remoteSharing } = state;
            if (
              (stateVersionsRef.current.get(socketId) || 0) !==
              (versionsAtRequest.get(socketId) || 0)
            ) {
              return;
            }

            const previous = current[socketId];
            next[socketId] = {
              micOn: remoteMicOn,
              cameraOn: remoteCameraOn,
              sharing: remoteSharing,
              sharingOrder: remoteSharing
                ? previous?.sharing
                  ? previous.sharingOrder
                  : ++sharingOrderRef.current
                : null,
            };
          });
          return next;
        });
      });
    }

    return () => {
      active = false;
      socket.off("media:state", onMediaState);
      socket.off("room:user-left", onUserLeft);
    };
  }, [joined, updateMediaStates]);

  useEffect(() => {
    if (!joined) return;
    getSocket().emit("media:state", { micOn, cameraOn, sharing });
  }, [joined, micOn, cameraOn, sharing]);

  return { mediaStates, sharingOrder };
}
