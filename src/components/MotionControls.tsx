"use client";

import { setMotion, useMotionPaused } from "@/lib/motion";

/** The button in the top bar: plays or pauses every animation of the site. */
export function MotionToggle() {
  const paused = useMotionPaused();
  const label = paused ? "Play the animations" : "Pause the animations";
  return (
    <button
      type="button"
      data-motion-toggle
      onClick={() => setMotion(paused ? "on" : "paused")}
      className="grid h-8 w-8 place-items-center rounded-lg text-foreground/70 hover:bg-soft-strong hover:text-foreground"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <circle cx="12" cy="12" r="9.5" />
        {paused ? <path d="M10 8.2v7.6l6-3.8z" fill="currentColor" /> : <path d="M9.8 8.5v7M14.2 8.5v7" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

/** Shown only while the system asks for less motion and the reader has not chosen yet (globals.css hides it otherwise). */
export function MotionNotice() {
  return (
    <div className="motion-ask border-b border-amber-400/30 bg-amber-400/10" role="region" aria-label="Animations">
      <div className="mx-auto flex max-w-[1720px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 text-sm sm:px-6">
        <p className="min-w-0 flex-1 basis-64">
          <b>The animations are paused.</b> Your system asks for less motion.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMotion("on")} className="rounded-lg bg-accent px-3 py-1.5 font-semibold text-white hover:brightness-110">
            ▶ Play animations
          </button>
          <button type="button" onClick={() => setMotion("paused")} className="rounded-lg border border-border bg-background/40 px-3 py-1.5 font-medium hover:bg-soft-strong">
            Keep them paused
          </button>
        </div>
      </div>
    </div>
  );
}
