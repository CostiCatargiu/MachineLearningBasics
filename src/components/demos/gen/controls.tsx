"use client";

import type { ReactNode } from "react";

/** One choice out of a few, as a row of buttons. */
export function Choice<T extends string | number>({ label, options, value, onChange }: { label?: string; options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {label && <span className="text-sm text-foreground/80">{label}</span>}
      <div role="group" aria-label={label} className="flex flex-wrap rounded-lg border border-border bg-soft p-0.5">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`rounded-md px-2.5 py-1 text-sm font-medium ${v === value ? "bg-accent text-white" : "hover:bg-soft-strong"}`}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

/** A number that matters, with its name. */
export function Stat({ label, children, tone }: { label: string; children: ReactNode; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-lg border border-border bg-soft px-3 py-2">
      <p className="text-sm text-foreground/75">{label}</p>
      <p className={`text-lg leading-tight font-bold tabular-nums ${tone === "good" ? "text-emerald-300" : tone === "bad" ? "text-rose-300" : ""}`}>{children}</p>
    </div>
  );
}
