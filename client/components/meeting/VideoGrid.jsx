import { Users } from "lucide-react";
import VideoTile from "./VideoTile";

export default function VideoGrid({ participants = [] }) {
  if (participants.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-3xl border border-line bg-surface text-center">
        <Users size={28} className="text-muted" aria-hidden="true" />
        <p className="mt-3 font-bold text-ink">Waiting for people to join</p>
        <p className="mt-1 text-sm text-muted">Share the meeting code to invite others.</p>
      </div>
    );
  }

  if (participants.length === 1) {
    const person = participants[0];
    return (
      <div className="animate-tile-in">
        <VideoTile {...person} className="min-h-[55vh] w-full" />
      </div>
    );
  }

  if (participants.length === 2) {
    return (
      <div className="grid min-h-[55vh] grid-cols-1 gap-3 md:grid-cols-2">
        {participants.map((person) => (
          <VideoTile key={person.id} {...person} className="min-h-[40vh] animate-tile-in" />
        ))}
      </div>
    );
  }

  const speaker = participants.find((person) => person.isSpeaking) || participants[0];
  const filmstrip = participants.filter((person) => person.id !== speaker.id);

  return (
    <div className="flex min-h-[60vh] flex-col gap-3 md:flex-row">
      <VideoTile
        key={speaker.id}
        {...speaker}
        className="min-h-[45vh] flex-1 animate-tile-in md:min-h-[60vh]"
      />
      <div className="grid grid-cols-2 gap-3 md:w-48 md:grid-cols-1">
        {filmstrip.map((person) => (
          <VideoTile
            key={person.id}
            {...person}
            className="min-h-36 animate-tile-in md:min-h-0 md:flex-1"
          />
        ))}
      </div>
    </div>
  );
}
