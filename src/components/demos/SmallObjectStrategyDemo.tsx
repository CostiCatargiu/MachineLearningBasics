"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoFrame } from "./ui";
import { QUESTIONS, SCENARIOS, STRATEGIES, effectiveSize, score } from "./small22/strategy";

const LESSON_LINKS: Record<string, { href: string; label: string }> = {
  train: { href: "/lessons/yolo-family#who-learns-which-object", label: "lesson 21, section 21.4" },
  tile: { href: "/lessons/choosing-a-detector#real-time-budgets", label: "lesson 19, real-time budgets" },
  res: { href: "/lessons/choosing-a-detector#real-time-budgets", label: "lesson 19, real-time budgets" },
  p2: { href: "/lessons/yolo-family#case-studies-on-small-objects", label: "lesson 21, section 21.8" },
  aug: { href: "/lessons/yolo-family#four-eras-of-yolo", label: "lesson 21, Mosaic" },
  sr: { href: "/lessons/detection-metrics", label: "lesson 20, to measure it" },
};

export function SmallObjectStrategyDemo() {
  const [answers, setAnswers] = useState<number[]>(SCENARIOS[1].answers);
  const ranked = score(answers);
  const maxAbs = Math.max(...ranked.map((r) => Math.abs(r.total)), 1);
  const scenario = SCENARIOS.findIndex((s) => s.answers.every((a, i) => a === answers[i]));
  const e640 = effectiveSize(answers, 640);
  const top = ranked.slice(0, 3);

  return (
    <DemoFrame
      title="Which remedy for your small objects?"
      subtitle="Answer the questions or pick an example job. Each answer adds or removes points for each remedy, and every point has its reason. It is a rule of thumb to decide what to test first, not a measurement."
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-foreground/70">Example jobs:</span>
        {SCENARIOS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            data-scenario={i}
            onClick={() => setAnswers(s.answers)}
            className={`rounded-full border px-3 py-1 text-xs transition sm:text-sm ${scenario === i ? "border-accent bg-accent/20 font-semibold" : "border-border hover:bg-soft-strong"}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <ol className="space-y-2.5">
          {QUESTIONS.map((q, qi) => (
            <li key={q.id} className="rounded-xl border border-border bg-background/40 p-3" data-question={q.id}>
              <p className="mb-2 text-sm font-medium">
                <span className="mr-1.5 font-mono text-xs text-foreground/50">{qi + 1}.</span>
                {q.text}
              </p>
              <div className="flex flex-wrap gap-2">
                {q.options.map((o, oi) => (
                  <button
                    key={o.label}
                    type="button"
                    aria-pressed={answers[qi] === oi}
                    onClick={() => setAnswers(answers.map((a, i) => (i === qi ? oi : a)))}
                    className={`rounded-lg px-2.5 py-1 text-sm transition ${answers[qi] === oi ? "bg-accent text-white" : "border border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <div className="space-y-4" aria-live="polite">
          <p className="text-sm">
            Resized to a 640 input, the object is about <b className="font-mono">{e640 < 10 ? e640.toFixed(1) : Math.round(e640)} px</b>.
          </p>
          {top.map((t, rank) => {
            const s = STRATEGIES[t.id];
            return (
              <div key={t.id} data-rank={rank} data-strategy={t.id} className={`rounded-xl border p-3 ${rank === 0 ? "border-accent/60 bg-accent/10" : "border-border bg-background/40"}`}>
                <p className="text-xs font-bold tracking-wider text-accent-2 uppercase">{rank === 0 ? "Try first" : `Then ${rank + 1}.`}</p>
                <p className="font-semibold">
                  {s.name} <span className="font-mono text-sm text-foreground/60">({t.total > 0 ? `+${t.total}` : t.total})</span>
                </p>
                <p className="text-sm text-foreground/70">{s.what}.</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {t.reasons.map((r) => (
                    <li key={r.text} className="flex gap-2">
                      <span className={`w-7 shrink-0 font-mono ${r.pts > 0 ? "text-emerald-500 light:text-emerald-700" : "text-rose-500 light:text-rose-700"}`}>
                        {r.pts > 0 ? `+${r.pts}` : r.pts}
                      </span>
                      <span>{r.text}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-foreground/70">
                  More in <a href={s.href} className="text-accent-2 underline">{s.where}</a> and{" "}
                  <Link href={LESSON_LINKS[t.id].href} className="text-accent-2 underline">
                    {LESSON_LINKS[t.id].label}
                  </Link>
                  .
                </p>
              </div>
            );
          })}

          <div>
            <p className="mb-2 text-sm font-semibold">Points for every remedy</p>
            <ul className="space-y-1.5" data-scores>
              {ranked.map((r) => (
                <li key={r.id} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-xs sm:grid-cols-[11rem_minmax(0,1fr)_2.5rem] sm:text-sm">
                  <span className="truncate">{STRATEGIES[r.id].name}</span>
                  <span className="relative h-3 rounded-sm bg-foreground/5">
                    <span className="absolute inset-y-0 left-1/2 w-px bg-foreground/30" />
                    <span
                      className="absolute inset-y-0 rounded-sm transition-all"
                      style={{
                        left: r.total >= 0 ? "50%" : `${50 - (Math.abs(r.total) / maxAbs) * 50}%`,
                        width: `${(Math.abs(r.total) / maxAbs) * 50}%`,
                        background: r.total >= 0 ? "#34d399" : "#f87171",
                      }}
                    />
                  </span>
                  <span className="text-right font-mono">{r.total > 0 ? `+${r.total}` : r.total}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
