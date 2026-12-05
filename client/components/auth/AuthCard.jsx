import Link from "next/link";
import { Video } from "lucide-react";
import { SITE } from "../../constants/site";

export default function AuthCard({ title, description, children, footer }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Link
        href="/"
        className="mb-7 flex items-center gap-2 font-extrabold text-ink"
        aria-label={`${SITE.name} home`}
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
          <Video size={19} strokeWidth={2.5} />
        </span>
        <span className="text-xl">{SITE.name}</span>
      </Link>

      <section className="w-full max-w-md rounded-3xl border border-line bg-surface p-7 shadow-lg shadow-ink/5 sm:p-9">
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
        </div>
        {children}
        <div className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
          {footer}
        </div>
      </section>
    </main>
  );
}
