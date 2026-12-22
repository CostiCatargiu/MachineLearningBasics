"use client";

import { Children, isValidElement, useState, type ReactNode } from "react";

/** Marker for one step inside <Steps>. */
export function Step({ children }: { title?: string; children: ReactNode }) {
  return <>{children}</>;
}

/**
 * Reveals a derivation or explanation one step at a time:
 * <Steps title="Deriving the gradient"><Step title="Write the loss">…</Step><Step>…</Step></Steps>
 * Earlier steps stay visible (dimmed), so the whole argument builds up on screen.
 */
export function Steps({ title, children }: { title?: string; children: ReactNode }) {
  const steps = Children.toArray(children).filter(isValidElement) as React.ReactElement<{ title?: string; children: ReactNode }>[];
  const [shown, setShown] = useState(1);
  const all = shown >= steps.length;

  return (
    <div data-wide className="my-8 rounded-2xl border border-border bg-panel/70">
      <div className="not-prose flex items-center gap-3 border-b border-border px-5 py-3">
        <span className="rounded-md bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wider text-violet-300 uppercase">Step by step</span>
        {title && <h4 className="font-semibold">{title}</h4>}
        <span className="ml-auto font-mono text-xs text-foreground/50">
          {Math.min(shown, steps.length)} / {steps.length}
        </span>
      </div>
      <div className="space-y-4 px-5 py-4">
        {steps.slice(0, shown).map((s, i) => (
          <div key={i} className={`pop-in flex gap-4 transition-opacity ${i < shown - 1 && !all ? "opacity-60" : ""}`}>
            <span className="not-prose grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent/20 text-sm font-bold text-accent">{i + 1}</span>
            <div className="prose prose-sm min-w-0 flex-1 dark:prose-invert prose-p:my-1">
              {s.props.title && <p className="!mt-0 font-semibold">{s.props.title}</p>}
              {s.props.children}
            </div>
          </div>
        ))}
      </div>
      <div className="not-prose flex gap-2 border-t border-border px-5 py-3">
        <button
          onClick={() => setShown((n) => Math.min(steps.length, n + 1))}
          disabled={all}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:brightness-110 disabled:opacity-40"
        >
          Next step →
        </button>
        <button onClick={() => setShown(steps.length)} disabled={all} className="rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-soft disabled:opacity-40">
          Show all
        </button>
        <button onClick={() => setShown(1)} className="ml-auto rounded-lg px-3 py-1.5 text-sm text-foreground/60 hover:bg-soft">
          Restart
        </button>
      </div>
    </div>
  );
}
