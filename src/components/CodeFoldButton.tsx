"use client";

import { setCodePref, useCodePref } from "@/lib/codefold";

/** "Hide code" / "Show code": folds every code block on every page, remembered in this browser. */
export function CodeFoldButton({ count }: { count?: number }) {
  const pref = useCodePref();
  const folded = pref === "folded";
  return (
    <button
      onClick={() => setCodePref(folded ? "open" : "folded")}
      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
        folded ? "border-accent/50 bg-accent/10 text-accent" : "border-border text-foreground/70 hover:bg-soft-strong hover:text-foreground"
      }`}
      aria-pressed={folded}
      title={folded ? "Show every code block again" : "Fold every code block so the page is shorter. Each block can still be opened on its own."}
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        {folded ? <path d="M5 4L1.5 8 5 12M11 4l3.5 4-3.5 4" /> : <path d="M3 6l5 4 5-4M3 2.5h10M3 13.5h10" />}
      </svg>
      {folded ? "Show code" : "Hide code"}
      {count ? <span className="rounded bg-soft-strong px-1 tabular-nums text-foreground/60">{count}</span> : null}
    </button>
  );
}
