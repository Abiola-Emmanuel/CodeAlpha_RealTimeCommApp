"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Plus, Video } from "lucide-react";
import Button from "../../components/ui/Button";
import Footer from "../../components/layout/Footer";
import Header from "../../components/layout/Header";
import Input from "../../components/ui/Input";
import Spinner from "../../components/ui/Spinner";
import RequireAuth from "../../context/RequireAuth";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/api";
import { createRoom, joinRoom } from "../../lib/meetingClient";

function LobbyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [roomCode, setRoomCode] = useState(() => searchParams.get("code") || "");
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");

  async function handleCreate() {
    setWorking("create");
    setError("");
    try {
      const { roomId } = await createRoom();
      router.push(`/meeting/${encodeURIComponent(roomId)}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setWorking("");
    }
  }

  async function handleJoin(event) {
    event.preventDefault();
    const code = roomCode.trim();
    if (!code) {
      setError("Enter a meeting code to join.");
      return;
    }

    setWorking("join");
    setError("");
    try {
      const { roomId } = await joinRoom(code);
      router.push(`/meeting/${encodeURIComponent(roomId)}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setWorking("");
    }
  }

  const busy = Boolean(working);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <Header />
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <section className="w-full max-w-2xl rounded-3xl border border-line bg-surface p-7 shadow-lg shadow-ink/5 sm:p-10">
          <div className="mb-8">
            <p className="text-sm font-bold text-primary">Your meeting space</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Hey{user?.name ? `, ${user.name.split(" ")[0]}` : ""}. Ready to talk?
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
              Start a fresh call in one click, or enter a code to join someone else.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <article className="flex flex-col rounded-2xl border border-line bg-bg p-5">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Video size={20} aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-ink">Start a new meeting</h2>
              <p className="mb-6 mt-2 flex-1 text-sm leading-5 text-muted">
                Create a room and invite up to five other people to join.
              </p>
              <Button onClick={handleCreate} disabled={busy} className="w-full">
                {working === "create" ? <Spinner size="sm" /> : <Plus size={17} aria-hidden="true" />}
                {working === "create" ? "Creating meeting..." : "New meeting"}
              </Button>
            </article>

            <article className="flex flex-col rounded-2xl border border-line bg-bg p-5">
              <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <ArrowRight size={20} aria-hidden="true" />
              </span>
              <h2 className="text-lg font-extrabold text-ink">Join with a code</h2>
              <p className="mb-4 mt-2 text-sm leading-5 text-muted">
                Paste the meeting code someone shared with you.
              </p>
              <form onSubmit={handleJoin} className="mt-auto space-y-3">
                <Input
                  id="room-code"
                  label="Meeting code"
                  value={roomCode}
                  onChange={(event) => {
                    setRoomCode(event.target.value);
                    setError("");
                  }}
                  placeholder="e.g. abc123"
                  autoComplete="off"
                />
                <Button type="submit" variant="outline" disabled={busy} className="w-full">
                  {working === "join" && <Spinner size="sm" />}
                  {working === "join" ? "Joining meeting..." : "Join meeting"}
                </Button>
              </form>
            </article>
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-2xl border border-danger/20 bg-surface px-4 py-3 text-sm font-semibold text-danger">
              {error}
            </p>
          )}
        </section>
      </main>
      <div className="mx-auto w-full max-w-7xl border-t border-line">
        <Footer />
      </div>
    </div>
  );
}

export default function LobbyPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center">
          <Spinner size="lg" className="text-primary" />
        </main>
      }
    >
      <RequireAuth>
        <LobbyContent />
      </RequireAuth>
    </Suspense>
  );
}
