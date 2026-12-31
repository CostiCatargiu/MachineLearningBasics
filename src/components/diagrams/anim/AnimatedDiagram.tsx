"use client";

import { isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { EnlargeButton, EnlargeDialog } from "../../content/Enlarge";
import { setMotion, useMotionChanges, useMotionPaused } from "@/lib/motion";

export type AnimStep = {
  /** Short caption shown under the diagram while this step is on screen. */
  label: ReactNode;
  /** Shortest time the step stays on screen, in milliseconds (default 1800). Long captions get the time it takes to read them. */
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
  /** For a wide picture without its own phone layout: keep it readable on phones and let it scroll sideways. */
  phoneScroll?: boolean;
};

/** The plain text of a caption, to estimate how long it takes to read. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** A step lasts at least as long as its caption takes to read: a moment to look, then about 250 words a minute. */
function stepTime(step: AnimStep | undefined) {
  const words = textOf(step?.label).split(/\s+/).filter(Boolean).length;
  return Math.max(step?.ms ?? 1800, 900 + words * 240);
}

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
 * arrows step through it by hand. It waits while the animations of the site are paused (src/lib/motion.ts).
 */
export function AnimatedDiagram({ steps, children, ariaLabel, title, caption, size = "full", phoneScroll }: Props) {
  const [step, setStep] = useState(0);
  // Set when the reader presses play or pause here. It counts until the site-wide setting changes.
  const changes = useMotionChanges();
  const [byHand, setByHand] = useState<{ paused: boolean; changes: number } | null>(null);
  const setPaused = (paused: boolean) => setByHand({ paused, changes });
  const [visible, setVisible] = useState(false);
  const [enlarged, setEnlarged] = useState(false);
  const sitePaused = useMotionPaused();
  const rootRef = useRef<HTMLElement>(null);
  const stopped = byHand?.changes === changes ? byHand.paused : sitePaused;
  const playing = visible && !stopped;
  const ms = stepTime(steps[step]);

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

  const frame = (inDialog: boolean) => (
    <div data-playing={stopped ? undefined : ""} className="diagram-frame overflow-hidden rounded-2xl border border-border bg-panel/60 text-foreground">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2 text-sm font-semibold sm:px-4">
        <span className="hidden rounded-md sm:inline bg-accent-2/15 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-accent-2 uppercase">Animated</span>
        <span className="min-w-0 flex-1 leading-snug">{title}</span>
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
        {!inDialog && <EnlargeButton onClick={() => setEnlarged(true)} />}
      </div>
      <div
        className={`anim-stage cursor-pointer overflow-x-auto p-4 sm:p-6 ${phoneScroll ? "max-sm:[&_svg]:w-[36rem] max-sm:[&_svg]:max-w-none" : ""}`}
        role="img"
        aria-label={ariaLabel}
        onClick={toggle}
        title={stopped ? "Click to play" : "Click to pause"}
      >
        {children(step)}
      </div>
      <div className="flex items-start gap-2 border-t border-border bg-background/30 px-3 py-2.5 sm:gap-3 sm:px-4">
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
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-2">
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
          {/* Every caption sits in the same grid cell, so the box is as tall as the longest one and the page never jumps. */}
          <div className="grid text-sm leading-snug sm:text-[0.95rem]">
            {steps.map((s, i) => (
              <p
                key={i}
                aria-hidden={i !== step}
                aria-live={i === step && stopped ? "polite" : undefined}
                className={`col-start-1 row-start-1 transition-opacity duration-300 ${i === step ? "text-foreground/90" : "invisible opacity-0"}`}
              >
                <span className="mr-2 inline-block rounded bg-accent-2/15 px-1.5 font-mono text-[11px] leading-5 font-semibold text-accent-2">
                  {i + 1}/{steps.length}
                </span>
                {s.label}
              </p>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMotion(sitePaused ? "on" : "paused")}
          className="hidden shrink-0 rounded-md px-2 py-1 text-[11px] text-foreground/50 hover:bg-soft-strong hover:text-foreground sm:block"
          title="Applies to every animation on the site, and is remembered in this browser"
        >
          {sitePaused ? "Play all animations" : "Pause all animations"}
        </button>
      </div>
    </div>
  );

  return (
    <figure ref={rootRef} data-wide data-animated data-paused={stopped ? "" : undefined} className={`not-prose my-8 ${width}`}>
      {frame(false)}
      {enlarged && (
        <EnlargeDialog label={ariaLabel} onClose={() => setEnlarged(false)}>
          {frame(true)}
        </EnlargeDialog>
      )}
      {caption && <figcaption className="mt-2 text-center text-sm text-foreground/60">{caption}</figcaption>}
    </figure>
  );
}
