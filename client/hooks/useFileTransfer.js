import { useCallback, useEffect, useRef, useState } from "react";

export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function useFileTransfer({ sendFile, onData, peers }) {
  const [files, setFiles] = useState([]);
  const filesRef = useRef(files);
  const incomingRef = useRef(new Map()); // peerId -> file being received
  const sendingRef = useRef(false);
  const peersRef = useRef(peers);

  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Free the memory behind download links when leaving.
  useEffect(() => {
    return () => filesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url));
  }, []);

  const patch = useCallback((id, changes) => {
    setFiles((current) => current.map((f) => (f.id === id ? { ...f, ...changes } : f)));
  }, []);

  useEffect(() => {
    return onData((peerId, data) => {
      if (typeof data === "string") {
        let msg;
        try {
          msg = JSON.parse(data);
        } catch {
          return;
        }

        if (msg.type === "file-meta") {
          if (typeof msg.size !== "number" || msg.size <= 0 || msg.size > MAX_FILE_SIZE) return;
          const name = String(msg.name || "file").slice(0, 200);
          const sender = peersRef.current.find((p) => p.socketId === peerId)?.name ?? "Someone";
          incomingRef.current.set(peerId, {
            id: msg.id,
            size: msg.size,
            mime: String(msg.mime || ""),
            chunks: [],
            received: 0,
            lastShown: 0,
          });
          setFiles((current) => [
            ...current,
            { id: msg.id, name, size: msg.size, from: sender, direction: "received", progress: 0, status: "receiving", url: null },
          ]);
        } else if (msg.type === "file-end") {
          const incoming = incomingRef.current.get(peerId);
          if (!incoming || incoming.id !== msg.id) return;
          incomingRef.current.delete(peerId);
          const blob = new Blob(incoming.chunks, { type: incoming.mime || "application/octet-stream" });
          patch(incoming.id, { progress: 1, status: "done", url: URL.createObjectURL(blob) });
        }
        return;
      }

      // Binary data: a chunk of the file currently coming from this person.
      const incoming = incomingRef.current.get(peerId);
      if (!incoming) return;
      incoming.chunks.push(data);
      incoming.received += data.byteLength;

      if (incoming.received > incoming.size) {
        incomingRef.current.delete(peerId);
        patch(incoming.id, { status: "failed" });
        return;
      }

      const progress = incoming.received / incoming.size;
      if (progress - incoming.lastShown >= 0.02) {
        incoming.lastShown = progress;
        patch(incoming.id, { progress });
      }
    });
  }, [onData, patch]);

  const share = useCallback(
    async (file) => {
      if (file.size === 0) throw new Error("That file is empty");
      if (file.size > MAX_FILE_SIZE) throw new Error("File is too large (25 MB max)");
      if (sendingRef.current) throw new Error("Wait for the current file to finish sending");

      sendingRef.current = true;
      const id = `out-${Date.now()}`;
      setFiles((current) => [
        ...current,
        { id, name: file.name, size: file.size, from: "You", direction: "sent", progress: 0, status: "sending", url: null },
      ]);

      try {
        await sendFile(file, (progress) => patch(id, { progress }));
        patch(id, { progress: 1, status: "done" });
      } catch (err) {
        patch(id, { status: "failed" });
        throw err;
      } finally {
        sendingRef.current = false;
      }
    },
    [sendFile, patch]
  );

  return { files, share };
}