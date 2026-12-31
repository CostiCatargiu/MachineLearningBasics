"use client";

import { useId, useMemo, useState } from "react";
import { ALL_ITEMS, find } from "./finder";
import type { Found, Target } from "./finder";

const COLOR: Record<Found["kind"], string> = {
  Procedure: "bg-accent/20 text-accent",
  Operation: "bg-cyan-400/15 text-cyan-300",
  "Photo filter": "bg-pink-400/15 text-pink-300",
  "Photo recipe": "bg-pink-400/15 text-pink-300",
  Python: "bg-emerald-400/15 text-emerald-300",
  Mission: "bg-amber-400/15 text-amber-300",
  Case: "bg-rose-400/15 text-rose-200",
  Demo: "bg-soft-strong text-foreground/75",
};

/** One search box over every procedure, operation, filter, example, mission and demo. */
export function FindAnything({ onGo }: { onGo: (t: Target) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const id = useId();
  const hits = useMemo(() => find(q), [q]);
  const open = q.trim().length > 0;
  return (
    <div className="relative w-full" data-finder>
      <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-foreground/50" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        role="combobox"
        aria-expanded={open}
        aria-controls={id}
        aria-activedescendant={open && hits[sel] ? `${id}-${sel}` : undefined}
        aria-label="Find anything in the Playground"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setSel(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setSel((s) => Math.max(0, Math.min(hits.length - 1, s + (e.key === "ArrowDown" ? 1 : -1))));
          } else if (e.key === "Enter" && hits[sel]) onGo(hits[sel].to);
          else if (e.key === "Escape") setQ("");
        }}
        placeholder={`Find anything: NMS, blur, k-NN, learning rate… (${ALL_ITEMS.length} items)`}
        className="w-full rounded-xl border border-border bg-panel py-2.5 pr-3 pl-10 text-base shadow-sm outline-none placeholder:text-foreground/50 focus:border-accent"
      />
      {open && (
        <ul id={id} role="listbox" aria-label="Results" className="absolute inset-x-0 top-full z-40 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-panel p-1.5 shadow-2xl">
          {hits.length === 0 && <li className="px-3 py-4 text-sm text-foreground/70">Nothing found for “{q}”. Try one word, such as box, noise or tree.</li>}
          {hits.map((f, i) => (
            <li key={`${f.kind}-${f.title}-${i}`} id={`${id}-${i}`} role="option" aria-selected={i === sel}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setSel(i)} onClick={() => onGo(f.to)} className={`flex w-full items-baseline gap-2.5 rounded-lg px-2.5 py-1.5 text-left ${i === sel ? "bg-accent/15" : ""}`}>
                <span className={`w-24 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold ${COLOR[f.kind]}`}>{f.kind}</span>
                <span className="min-w-0">
                  <span className="text-sm font-semibold">{f.title}</span>
                  <span className="line-clamp-1 text-xs text-foreground/70">{f.line}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
