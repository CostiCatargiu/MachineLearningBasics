"use client";

import { STATIC_SITE } from "@/lib/site";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut, useUser } from "@/lib/user";
import { clearLocalProgress } from "@/lib/progress";

export function AccountMenu() {
  const { status, user } = useUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (STATIC_SITE)
    return (
      <Link href="/account" className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-white hover:brightness-110" aria-label="My progress">
        <span className="hidden sm:inline">My progress</span>
        <span className="sm:hidden">Progress</span>
      </Link>
    );

  if (status === "loading") return <span className="h-8 w-8 animate-pulse rounded-full bg-soft-strong" />;

  if (!user) {
    return (
      <Link href="/login" className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110">
        Sign in
      </Link>
    );
  }

  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-xs font-bold text-white ring-2 ring-transparent hover:ring-accent/40"
        aria-label="Account menu"
        aria-expanded={open}
      >
        {initials}
      </button>
      {open && (
        <div className="pop-in absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-panel shadow-2xl" onClick={() => setOpen(false)}>
          <div className="border-b border-border px-4 py-3">
            <p className="truncate font-medium">{user.name}</p>
            <p className="truncate text-xs text-foreground/55">{user.email}</p>
            {user.role === "teacher" && (
              <span className="mt-1 inline-block rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 uppercase">Instructor</span>
            )}
          </div>
          <div className="p-1 text-sm">
            <Link href="/account" className="block rounded-lg px-3 py-2 hover:bg-soft-strong">
              My progress
            </Link>
            {user.role === "teacher" && (
              <Link href="/teacher" className="block rounded-lg px-3 py-2 hover:bg-soft-strong">
                Instructor dashboard
              </Link>
            )}
            <button
              onClick={async () => {
                await signOut();
                // On shared computers, don't leave this person's progress in the browser.
                clearLocalProgress();
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-red-300 hover:bg-soft-strong"
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
