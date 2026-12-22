"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { eras, tracks, type Track } from "@/content/history";
import type { Importance } from "./data";

type Props = {
  activeEra: string | null;
  counts: Record<string, number>;
  track: Track | "all";
  importance: Importance;
  shown: number;
  total: number;
  onEra: (id: string) => void;
  onTrack: (t: Track | "all") => void;
  onImportance: (v: Importance) => void;
};

const chip = (on: boolean) =>
  `flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
    on ? "border-foreground bg-foreground text-background" : "border-border bg-panel/60 text-foreground/70 hover:bg-soft-strong hover:text-foreground"
  }`;

export function EraNavigator({ activeEra, counts, track, importance, shown, total, onEra, onTrack, onImportance }: Props) {
  const strip = useRef<HTMLDivElement>(null);

  // Keep the current era visible when the strip scrolls sideways on narrow screens.
  useEffect(() => {
    const box = strip.current;
    const btn = box?.querySelector<HTMLElement>(`[data-nav-era="${activeEra}"]`);
    if (!box || !btn || box.scrollWidth <= box.clientWidth) return;
    box.scrollTo({ left: btn.offsetLeft - (box.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
  }, [activeEra]);

  return (
    <nav aria-label="Eras and topics" className="sticky top-14 z-20 -mx-5 border-b border-border bg-background/90 px-5 pt-3 pb-3 backdrop-blur sm:-mx-8 sm:px-8">
      <div ref={strip} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
        {eras.map((era, i) => {
          const on = activeEra === era.id;
          const n = counts[era.id] ?? 0;
          return (
            <button
              key={era.id}
              type="button"
              data-nav-era={era.id}
              onClick={() => onEra(era.id)}
              disabled={n === 0}
              aria-current={on ? "true" : undefined}
              className={`group relative min-w-[9.5rem] flex-1 overflow-hidden rounded-xl border px-3 pt-2.5 pb-2 text-left transition disabled:cursor-not-allowed disabled:opacity-35 ${
                on ? "bg-panel shadow-sm" : "border-border bg-panel/40 hover:bg-panel/80"
              }`}
              style={on ? { borderColor: era.color } : undefined}
            >
              <span
                className={`absolute inset-x-0 top-0 transition-all ${on ? "h-1" : "h-0.5 opacity-60"}`}
                style={{ background: era.color }}
                aria-hidden
              />
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-xs font-bold text-foreground/60 dark:text-(--era)" style={{ "--era": era.color } as CSSProperties}>
                  {i + 1}
                </span>
                <span className={`truncate text-sm font-semibold ${on ? "" : "text-foreground/80"}`}>{era.shortTitle ?? era.title}</span>
              </span>
              <span className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-foreground/50">
                <span className="truncate">{era.years}</span>
                <span className="shrink-0 rounded-full bg-soft-strong px-1.5 font-mono text-foreground/70">{n}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex shrink-0 rounded-full border border-border bg-panel/60 p-0.5 text-xs font-medium" role="group" aria-label="Importance">
          {(["all", "turning"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onImportance(v)}
              aria-pressed={importance === v}
              className={`flex items-center gap-1 rounded-full px-3 py-1 whitespace-nowrap transition ${
                importance === v ? "bg-foreground text-background" : "text-foreground/70 hover:text-foreground"
              }`}
            >
              {v === "turning" && (
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
                  <path d="M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.2.9-4.4-3.3-3 4.4-.5z" />
                </svg>
              )}
              {v === "all" ? "All milestones" : "Turning points"}
            </button>
          ))}
        </div>
        <p className="ml-auto shrink-0 text-xs text-foreground/55 lg:order-last" aria-live="polite">
          <span className="font-semibold text-foreground">{shown}</span> of {total}
          <span className="hidden sm:inline"> milestones</span>
        </p>
        <div className="-mx-1 flex min-w-0 basis-full gap-1.5 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,black_85%,transparent)] [scrollbar-width:none] lg:basis-0 lg:flex-1 lg:flex-wrap lg:[mask-image:none]">
          <span className="hidden h-5 w-px shrink-0 self-center bg-border lg:block" aria-hidden />
          <button type="button" onClick={() => onTrack("all")} className={chip(track === "all")} aria-pressed={track === "all"}>
            All topics
          </button>
          {tracks.map((t) => (
            <button key={t.id} type="button" onClick={() => onTrack(t.id)} className={chip(track === t.id)} aria-pressed={track === t.id}>
              <span className="h-2 w-2 rounded-full" style={{ background: t.color }} aria-hidden />
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
