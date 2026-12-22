"use client";

import type { ReactNode } from "react";
import { useFold } from "@/components/python/useFold";

/** The frame and fold button of a plain code block. The label and line count come from the server. */
export function FoldFrame({ label, lines, children }: { label: string; lines: number; children: ReactNode }) {
  const fold = useFold();
  return (
    <div data-wide {...fold.attrs} className="not-prose my-6 overflow-hidden rounded-xl border border-border bg-[#282c34]">
      <button
        onClick={fold.toggle}
        className="fold-toggle flex w-full items-center gap-2 border-b border-white/10 bg-black/20 px-3 py-1.5 text-left hover:bg-black/30"
        aria-expanded={!fold.folded}
        title={fold.folded ? "Show the code" : "Hide the code"}
      >
        <svg viewBox="0 0 16 16" className="fold-chevron h-3.5 w-3.5 shrink-0 text-[#9aa3bd]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M4 6l4 4 4-4" />
        </svg>
        <span className="truncate font-mono text-xs text-[#9aa3bd]">{label}</span>
        <span className="fold-hint ml-auto hidden shrink-0 text-xs text-[#7d859c]">
          {lines} {lines === 1 ? "line" : "lines"} hidden
        </span>
      </button>
      {children}
    </div>
  );
}
