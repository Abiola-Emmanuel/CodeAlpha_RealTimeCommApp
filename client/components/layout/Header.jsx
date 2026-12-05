"use client";

import Link from "next/link";
import { Video } from "lucide-react";
import { SITE } from "../../constants/site";
import { useAuth } from "../../context/AuthContext";
import Button from "../ui/Button";

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-5 sm:px-8">
      <Link href="/" className="flex items-center gap-2 font-extrabold text-ink" aria-label={`${SITE.name} home`}>
        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-primary text-white">
          <Video size={17} strokeWidth={2.5} />
        </span>
        <span className="text-[19px]">{SITE.name}</span>
      </Link>

      <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-9 text-sm font-semibold text-primary-ink md:flex" aria-label="Main navigation">
        <Link href="/#features" className="hover:text-primary">Features</Link>
        <Link href="/#security" className="hover:text-primary">Security</Link>
      </nav>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <button type="button" onClick={logout} className="text-sm font-bold text-ink hover:text-primary">
              Sign out
            </button>
            <Link href="/lobby">
              <Button variant="dark" size="sm">Start a meeting</Button>
            </Link>
          </>
        ) : (
          <>
            <Link href="/login" className="text-sm font-bold text-ink hover:text-primary">Sign in</Link>
            <Link href="/lobby">
              <Button variant="dark" size="sm">Start a meeting</Button>
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
