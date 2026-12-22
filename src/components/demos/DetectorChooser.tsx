"use client";

import Link from "next/link";
import { useState } from "react";
import { DemoFrame } from "./ui";
import { CANDIDATES, QUESTIONS, SCENARIOS, score } from "./choose/chooser";

export function DetectorChooser() {
  const [answers, setAnswers] = useState<number[]>(SCENARIOS[0].answers);
  const ranked = score(answers);
  const best = ranked[0];
  const second = ranked[1];
  const maxAbs = Math.max(...ranked.map((r) => Math.abs(r.total)), 1);
  const scenario = SCENARIOS.findIndex((s) => s.answers.every((a, i) => a === answers[i]));

  return (
    <DemoFrame
      title="Which detector for this job?"
      subtitle="Answer six questions, or start from an example job. Each answer adds or removes points for each family, and the reasons are listed. It is a starting point for your own tests, not a final verdict."
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-foreground/70">Example jobs:</span>
        {SCENARIOS.map((s, i) => (
          <button
            key={s.label}
            type="button"
            onClick={() => setAnswers(s.answers)}
            className={`rounded-full border px-3 py-1 text-xs transition sm:text-sm ${scenario === i ? "border-accent bg-accent/20 font-semibold" : "border-border hover:bg-soft-strong"}`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ol className="space-y-3">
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
                    className={`rounded-lg px-3 py-1.5 text-sm transition ${answers[qi] === oi ? "bg-accent text-white" : "border border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>

        <div className="space-y-4">
          <div className="rounded-xl border border-accent/50 bg-accent/10 p-4" aria-live="polite" data-best={best.id}>
            <p className="text-xs font-bold tracking-wider text-accent-2 uppercase">Start with</p>
            <p className="text-xl font-semibold">{CANDIDATES[best.id].name}</p>
            <p className="text-sm text-foreground/70">
              {CANDIDATES[best.id].family}. Example models: {CANDIDATES[best.id].models}.
            </p>
            <ul className="mt-3 space-y-1 text-sm">
              {best.reasons
                .filter((r) => r.pts > 0)
                .map((r) => (
                  <li key={r.text} className="flex gap-2">
                    <span className="font-mono text-emerald-500 light:text-emerald-700">+{r.pts}</span>
                    <span>{r.text}</span>
                  </li>
                ))}
              {best.reasons
                .filter((r) => r.pts < 0)
                .map((r) => (
                  <li key={r.text} className="flex gap-2">
                    <span className="font-mono text-rose-500 light:text-rose-700">{r.pts}</span>
                    <span>{r.text}</span>
                  </li>
                ))}
            </ul>
            <p className="mt-3 text-sm">
              Runner-up: <b>{CANDIDATES[second.id].name}</b>. Learn more in{" "}
              <Link href={CANDIDATES[best.id].lesson.href} className="text-accent-2 underline">
                {CANDIDATES[best.id].lesson.label}
              </Link>
              .
            </p>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold">Points for each family</p>
            <ul className="space-y-1.5" data-scores>
              {ranked.map((r) => (
                <li key={r.id} className="grid grid-cols-[8.5rem_minmax(0,1fr)_2.5rem] items-center gap-2 text-xs sm:grid-cols-[10rem_minmax(0,1fr)_2.5rem] sm:text-sm">
                  <span className="truncate">{CANDIDATES[r.id].name}</span>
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
