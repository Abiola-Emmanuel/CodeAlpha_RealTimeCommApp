import { Lock } from "lucide-react";

export default function Footer() {
  return (
    <footer className="flex min-h-16 w-full items-center justify-between px-5 text-xs font-medium text-muted sm:px-8">
      <p id="security" className="flex items-center gap-2">
        <Lock size={12} aria-hidden="true" />
        Calls are encrypted in transit between participants.
      </p>
      <p className="hidden sm:block">A CodeAlpha internship project</p>
    </footer>
  );
}
