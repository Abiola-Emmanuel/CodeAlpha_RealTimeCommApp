import { MicOff } from "lucide-react";
import Avatar from "../ui/Avatar";
import SidePanel from "./SidePanel";

export default function ParticipantsList({ participants = [], open, onClose }) {
  return (
    <SidePanel title={`Participants (${participants.length})`} open={open} onClose={onClose}>
      <ul className="flex-1 space-y-1 overflow-y-auto p-3">
        {participants.map((person) => (
          <li key={person.id} className="flex items-center gap-3 rounded-2xl px-3 py-3 hover:bg-bg">
            <Avatar name={person.name} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink">
              {person.name}{person.isLocal ? " (you)" : ""}
            </span>
            {person.isMuted && (
              <>
                <MicOff size={15} className="text-muted" aria-hidden="true" />
                <span className="sr-only">Microphone muted</span>
              </>
            )}
          </li>
        ))}
        {participants.length === 0 && (
          <li className="p-4 text-center text-sm text-muted">No participants yet.</li>
        )}
      </ul>
    </SidePanel>
  );
}
