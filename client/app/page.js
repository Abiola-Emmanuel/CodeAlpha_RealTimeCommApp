"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MonitorUp, Paperclip, PencilLine } from "lucide-react";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import { SITE } from "../constants/site";

const features = [
  {
    icon: MonitorUp,
    title: "Share your screen",
    description: "Present a window or your whole screen, and stop whenever you like.",
  },
  {
    icon: PencilLine,
    title: "Think on a whiteboard",
    description: "Sketch together and see every stroke appear for everyone.",
  },
  {
    icon: Paperclip,
    title: "Drop in files",
    description: "Send a file to the whole call without leaving the meeting.",
  },
];

function VideoPlaceholder({ initials, name, large = false, speaking = false }) {
  return (
    <div
      className={`relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-tile ${
        speaking ? "ring-2 ring-primary-bright" : ""
      }`}
    >
      {large ? (
        <div className="absolute bottom-0 flex flex-col items-center">
          <span className="h-10 w-10 rounded-full bg-tile-figure sm:h-12 sm:w-12" />
          <span className="-mt-0.5 h-16 w-24 rounded-t-full bg-tile-figure sm:h-20 sm:w-28" />
        </div>
      ) : (
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-tile-figure text-xs font-extrabold text-ink">
          {initials}
        </span>
      )}
      <span className="absolute bottom-2 left-2 rounded-full bg-surface px-2.5 py-1 text-[10px] font-bold text-ink">
        {name}
      </span>
    </div>
  );
}

function ProductPreview() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto mt-8 w-full max-w-[560px] rounded-3xl border border-line bg-surface p-2.5 shadow-xl shadow-ink/10 sm:mt-9"
    >
      <div className="mb-2.5 flex h-4 items-center gap-1.5 px-1">
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
        <span className="h-1.5 w-1.5 rounded-full bg-line" />
      </div>
      <div className="flex h-[145px] gap-2 sm:h-[142px]">
        <VideoPlaceholder initials="A" name="Amara" large speaking />
        <div className="flex w-[32%] flex-col gap-2">
          <VideoPlaceholder initials="CO" name="Chidi" />
          <VideoPlaceholder initials="ZK" name="Zainab" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState("");

  function joinWithCode(event) {
    event.preventDefault();
    const code = roomCode.trim();
    if (!code) {
      setError("Enter a meeting code to join.");
      return;
    }
    router.push(`/lobby?code=${encodeURIComponent(code)}`);
  }

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center px-5 pb-8 pt-5 sm:px-8 sm:pt-8">
        <section className="w-full text-center" aria-labelledby="hero-title">
          <p className="mx-auto inline-flex rounded-full bg-primary-soft px-3 py-1.5 text-[11px] font-bold text-primary-ink">
            Video · Screen share · Files · Whiteboard
          </p>
          <h1
            id="hero-title"
            className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl md:text-6xl"
          >
            Hop on a call.
            <br />
            <span className="text-primary">Skip the setup.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted sm:text-base">
            Create a meeting in one click and share the code. Everything runs in the browser, for up to six people.
          </p>
          <form
            onSubmit={joinWithCode}
            className="mx-auto mt-5 flex w-full max-w-[390px] items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-4 shadow-lg shadow-ink/5"
          >
            <label htmlFor="meeting-code" className="sr-only">Meeting code</label>
            <input
              id="meeting-code"
              type="text"
              value={roomCode}
              onChange={(event) => {
                setRoomCode(event.target.value);
                setError("");
              }}
              placeholder="Enter a meeting code"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
            />
            <Button type="submit" size="sm">Join</Button>
          </form>
          {error && (
            <p className="mt-2 rounded-xl border border-danger/20 bg-surface px-3 py-2 text-sm font-semibold text-danger" role="alert">
              {error}
            </p>
          )}
          <p className="mt-3 text-xs font-semibold text-primary-ink">
            <button type="button" onClick={() => router.push("/lobby")} className="hover:text-primary">
              or start a new meeting
            </button>
          </p>
          <ProductPreview />
        </section>

        <section id="features" className="mx-auto mt-8 grid w-full max-w-[980px] gap-6 sm:grid-cols-3 sm:gap-8">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="text-left">
              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Icon size={17} strokeWidth={2.25} aria-hidden="true" />
              </span>
              <h2 className="text-sm font-extrabold text-ink">{title}</h2>
              <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
            </article>
          ))}
        </section>
      </main>
      <div className="mx-auto w-full max-w-7xl border-t border-line">
        <Footer />
      </div>
      <span className="sr-only">{SITE.tagline}</span>
    </div>
  );
}
