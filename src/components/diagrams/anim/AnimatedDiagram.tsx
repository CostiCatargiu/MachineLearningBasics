"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { setMotionPref, useMotionPref, useStartPaused } from "@/lib/motion";

export type AnimStep = {
  /** Short caption shown under the diagram while this step is on screen. */
  label: ReactNode;
  /** How long the step stays on screen, in milliseconds (default 1800). */
  ms?: number;
};

type Props = {
  steps: AnimStep[];
  /** Renders the picture for one step. Change opacity, transform, fill or stroke between steps: they animate smoothly. */
  children: (step: number) => ReactNode;
  /** Describes the whole animation for screen readers. */
  ariaLabel: string;
  /** Short title shown above the picture. */
  title?: ReactNode;
  /** Text under the controls, as for a static diagram. */
  caption?: ReactNode;
  /** Limits the width: "full" (default), "md" (about 48rem) or "sm" (about 36rem). */
  size?: "full" | "md" | "sm";
};

const PauseIcon = () => (
  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
    <rect x="3" y="2" width="3.5" height="12" rx="1" />
    <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
  </svg>
);
const PlayIcon = () => (
  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
    <path d="M4 2.5v11l9-5.5z" />
  </svg>
);

/**
 * A looping, step-by-step animated diagram: it plays like a GIF while it is on screen and shows a
 * caption for every step. A Pause button in the header (or a click on the picture) stops it; the
 * arrows step through it by hand. It starts paused when the reader chose "Pause all animations"
 * or the operating system asks for reduced motion.
 */
export function AnimatedDiagram({ steps, children, ariaLabel, title, caption, size = "full" }: Props) {
  const [step, setStep] = useState(0);
  // null until the reader presses play or pause here; until then the site-wide setting decides.
  const [paused, setPaused] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const startPaused = useStartPaused();
  const pref = useMotionPref();
  const rootRef = useRef<HTMLElement>(null);
  const stopped = paused ?? startPaused;
  const playing = visible && !stopped;
  const ms = steps[step]?.ms ?? 1800;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % steps.length), ms);
    return () => window.clearTimeout(t);
  }, [playing, step, ms, steps.length]);

  const toggle = () => setPaused(!stopped);
  const go = (to: number) => {
    setPaused(true);
    setStep((to + steps.length) % steps.length);
  };

  const width = { full: "", md: "mx-auto max-w-3xl", sm: "mx-auto max-w-xl" }[size];
  const btn = "grid h-7 w-7 shrink-0 place-items-center rounded-md text-foreground/70 hover:bg-soft-strong hover:text-foreground";

  return (
    <figure ref={rootRef} data-wide data-animated data-paused={stopped ? "" : undefined} className={`not-prose my-8 ${width}`}>
      <div className="diagram-frame overflow-hidden rounded-2xl border border-border bg-panel/60 text-foreground">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold sm:px-4">
          <span className="rounded-md bg-accent-2/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accent-2 uppercase">Animated</span>
          <span className="min-w-0 flex-1 truncate">{title}</span>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={stopped}
            data-anim-toggle
            className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              stopped ? "border-accent/60 bg-accent/15 text-foreground hover:bg-accent/25" : "border-border bg-background/40 text-foreground/80 hover:bg-soft-strong"
            }`}
            title={stopped ? "Play the animation" : "Pause the animation (or click the picture)"}
          >
            {stopped ? <PlayIcon /> : <PauseIcon />}
            {stopped ? "Play" : "Pause"}
          </button>
        </div>
        <div
          className="anim-stage cursor-pointer overflow-x-auto p-4 sm:p-6"
          role="img"
          aria-label={ariaLabel}
          onClick={toggle}
          title={stopped ? "Click to play" : "Click to pause"}
        >
          {children(step)}
        </div>
        <div className="flex items-center gap-3 border-t border-border bg-background/30 px-3 py-2 sm:px-4">
          <button type="button" className={btn} onClick={() => go(step - 1)} aria-label="Previous step">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M10 3L5 8l5 5" />
            </svg>
          </button>
          <button type="button" className={btn} onClick={() => go(step + 1)} aria-label="Next step">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M6 3l5 5-5 5" />
            </svg>
          </button>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex gap-1" role="tablist" aria-label="Steps">
              {steps.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  aria-label={`Step ${i + 1}`}
                  onClick={() => go(i)}
                  className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/15"
                >
                  {i < step && <span className="absolute inset-0 bg-accent-2/70" />}
                  {i === step &&
                    (playing ? (
                      <span key={step} className="anim-progress absolute inset-0 origin-left bg-accent-2" style={{ animationDuration: `${ms}ms` }} />
                    ) : (
                      <span className="absolute inset-0 bg-accent-2" />
                    ))}
                </button>
              ))}
            </div>
            <p className="min-h-[1.25rem] text-xs leading-snug text-foreground/75 sm:text-sm" aria-live="polite">
              <span className="mr-1.5 font-mono text-[11px] text-foreground/45">
                {step + 1}/{steps.length}
              </span>
              {steps[step]?.label}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMotionPref(pref === "paused" ? "auto" : "paused")}
            className="hidden shrink-0 rounded-md px-2 py-1 text-[11px] text-foreground/50 hover:bg-soft-strong hover:text-foreground sm:block"
            title="Applies to every animation on the site, and is remembered in this browser"
          >
            {pref === "paused" ? "Autoplay animations" : "Pause all animations"}
          </button>
        </div>
      </div>
      {caption && <figcaption className="mt-2 text-center text-sm text-foreground/60">{caption}</figcaption>}
    </figure>
  );
}
