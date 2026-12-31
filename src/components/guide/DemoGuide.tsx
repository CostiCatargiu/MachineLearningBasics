"use client";

import { Fragment, createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { runSteps } from "./runSteps";
import type { DemoGuideData } from "./types";

type Ctx = { guide: DemoGuideData; active: number | null; run: number; pick: (i: number | null) => void };
const GuideContext = createContext<Ctx | null>(null);

/**
 * Gives a demo its guide: what it is for, how to start, and ready-made examples. DemoFrame shows them.
 * An example first puts the demo back in its starting state (a new key mounts it again), then moves its
 * controls, so the result is always the one the guide describes.
 */
export function DemoGuideProvider({ guide, children }: { guide: DemoGuideData; children: ReactNode }) {
  const [active, setActive] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const value = useMemo<Ctx>(
    () => ({
      guide,
      active,
      run,
      pick: (i) => {
        setActive(i);
        setRun((n) => n + 1);
      },
    }),
    [guide, active, run],
  );
  return (
    <GuideContext value={value}>
      <Fragment key={run}>{children}</Fragment>
    </GuideContext>
  );
}

/** Runs the chosen example on the demo inside `root`, once after each mount. */
function useExample(root: RefObject<HTMLElement | null>) {
  const ctx = useContext(GuideContext);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "failed">("idle");
  useEffect(() => {
    const el = root.current;
    if (!el || !ctx || ctx.active === null) return;
    let live = true;
    // the pressed button was replaced when the demo started again: give the new one the focus back
    el.querySelector<HTMLElement>(`[data-guide-example="${ctx.active}"]`)?.focus({ preventScroll: true });
    const steps = ctx.guide.examples[ctx.active].steps;
    // one frame later, so the demo has drawn its starting state
    const t = setTimeout(() => {
      setStatus("running");
      runSteps(el, steps, () => live).then(
        () => live && setStatus("done"),
        () => live && setStatus("failed"),
      );
    }, 60);
    return () => {
      live = false;
      clearTimeout(t);
    };
    // the provider mounts the demo again for every run, so this runs once per example
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return status;
}

/** The help of one demo, inside its frame: the ready-made examples, and on demand what the demo is for and how to start. */
export function DemoGuideBar({ root }: { root: RefObject<HTMLElement | null> }) {
  const ctx = useContext(GuideContext);
  const status = useExample(root);
  const more = useRef<HTMLDetailsElement>(null);
  if (!ctx) return null;
  const { guide, active, pick } = ctx;
  const chosen = active === null ? null : guide.examples[active];
  return (
    <div className="border-b border-border bg-soft/60 px-5 py-2.5" data-demo-guide data-guide-status={status} data-hide-in-slides>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-sm font-semibold">Try an example:</span>
        {guide.examples.map((e, i) => (
          <button
            key={e.label}
            type="button"
            aria-pressed={active === i}
            onClick={() => pick(i)}
            data-guide-example={i}
            className={`rounded-full border px-3 py-1 text-sm font-medium transition ${active === i ? "border-accent bg-accent text-white" : "border-accent/40 bg-panel text-foreground/85 hover:border-accent hover:bg-accent/10"}`}
          >
            {e.label}
          </button>
        ))}
        {chosen && (
          <button type="button" onClick={() => pick(null)} className="rounded-full px-2 py-1 text-sm text-foreground/70 underline-offset-2 hover:underline" data-guide-reset>
            Start again
          </button>
        )}
      </div>
      <div aria-live="polite">
        {chosen && (
          <p className="mt-2 border-l-4 border-amber-400 pl-3 text-sm leading-relaxed text-foreground/90" data-guide-look>
            <b>Look: </b>
            {chosen.look}
          </p>
        )}
      </div>
      <details ref={more} className="group mt-1.5" data-guide-more>
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-sm text-accent-2 [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="transition group-open:rotate-90">
            ›
          </span>
          <span className="underline-offset-2 hover:underline">How to use this demo</span>
        </summary>
        <dl className="mt-1.5 grid gap-x-6 gap-y-1.5 pb-1 text-sm leading-relaxed text-foreground/85 md:grid-cols-2">
          <div>
            <dt className="font-semibold text-foreground">What it is for</dt>
            <dd>{guide.use}</dd>
          </div>
          <div>
            <dt className="font-semibold text-foreground">How to start</dt>
            <dd>{guide.start}</dd>
          </div>
        </dl>
      </details>
    </div>
  );
}
