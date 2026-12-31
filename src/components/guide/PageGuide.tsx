"use client";

import Link from "next/link";
import { useState } from "react";
import type { GuideId, PageExample } from "@/content/pageGuides";
import { runSteps } from "./runSteps";
import { setGuideClosed, useGuideClosed } from "./hidden";

const card = "flex h-full w-full flex-col rounded-xl border border-border bg-panel px-3 py-2 text-left transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-md";

/**
 * "How to use this page": what it is for, three steps to start, what to look for, and examples that open a telling
 * place or set the page's own filters. Close it once and it stays a small button on that kind of page.
 */
export function PageGuide({
  id,
  what = "this page",
  use,
  steps,
  look,
  examples,
  className = "",
}: {
  id: GuideId;
  what?: string;
  use: string;
  steps: string[];
  look: string;
  examples: PageExample[];
  className?: string;
}) {
  const closed = useGuideClosed(id);
  const [seen, setSeen] = useState<string | null>(null);

  const show = async (e: PageExample) => {
    if (!("steps" in e)) return;
    setSeen(e.see);
    const main = document.querySelector("main");
    if (!main) return;
    await runSteps(main, e.steps, () => true).catch(() => {});
    document.querySelector(e.goto)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const text = (e: PageExample) => (
    <>
      <span className="text-sm font-semibold">{e.label}</span>
      <span className="mt-0.5 text-sm leading-snug text-foreground/70">{e.see}</span>
    </>
  );

  return (
    <section aria-label={`How to use ${what}`} data-page-guide={id} data-hide-in-slides className={`not-prose ${className}`}>
      <button
        type="button"
        onClick={() => setGuideClosed(id, false)}
        aria-expanded={!closed}
        className="pg-closed items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-sm font-medium hover:bg-accent/20"
        data-guide-open
      >
        <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-accent text-xs font-bold text-white">
          ?
        </span>
        How to use {what}
      </button>
      <div className="pg-open rounded-2xl border border-accent/35 bg-gradient-to-br from-accent/10 to-accent-2/5 p-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span aria-hidden className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-white">
            ?
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold">How to use {what}</h2>
            <p className="text-sm leading-relaxed text-foreground/85">{use}</p>
          </div>
          <button type="button" onClick={() => setGuideClosed(id, true)} className="shrink-0 rounded-lg px-2 py-1 text-sm text-foreground/70 hover:bg-soft-strong" data-guide-close>
            Hide
          </button>
        </div>
        <div className="mt-3 grid gap-x-6 gap-y-3 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <h3 className="text-xs font-bold tracking-wider text-foreground/60 uppercase">How to start</h3>
            <ol className="mt-1.5 grid gap-1.5">
              {steps.map((s, i) => (
                <li key={s} className="flex gap-2 text-sm leading-snug text-foreground/90">
                  <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/20 text-xs font-bold">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="border-l-4 border-amber-400 pl-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground/60 uppercase">What to look for</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{look}</p>
          </div>
        </div>
        {examples.length > 0 && (
          <div className="mt-3">
            <h3 className="text-xs font-bold tracking-wider text-foreground/60 uppercase">Try one of these</h3>
            <ul className={`mt-1.5 grid gap-2 sm:grid-cols-2 ${examples.length === 3 ? "lg:grid-cols-3" : "xl:grid-cols-4"}`}>
              {examples.map((e) => (
                <li key={e.label} className="min-w-0">
                  {"href" in e ? (
                    <Link href={e.href} className={card} data-page-example>
                      {text(e)}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => show(e)} className={card} data-page-example>
                      {text(e)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
            <p className="sr-only" aria-live="polite">
              {seen}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
