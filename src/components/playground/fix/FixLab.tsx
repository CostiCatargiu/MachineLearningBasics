"use client";

import { useState } from "react";
import Link from "next/link";
import { getLesson, lessonNumber } from "@/content/lessons";
import { CASES, CASE_BY_ID, pct } from "./cases";
import type { FixCase } from "./cases";
import { ExhibitView } from "./Exhibits";
import { openCase, saveStars, useOpenCase, useStars } from "./store";

function Stars({ n, big }: { n: number; big?: boolean }) {
  return (
    <span role="img" aria-label={`${n} of 3 stars`} className={`whitespace-nowrap ${big ? "text-2xl" : "text-xs"}`}>
      {[1, 2, 3].map((i) => (
        <span key={i} aria-hidden className={i <= n ? "text-amber-400" : "text-foreground/25"}>
          ★
        </span>
      ))}
    </span>
  );
}

/** "Fix the model": twelve broken models. Read the complaint, open clues, name the fault, then pick the repair that really works. */
export function FixLab() {
  const id = useOpenCase();
  const stars = useStars();
  const total = [...stars.values()].reduce((a, b) => a + b, 0);
  // a new number starts the same case again
  const [round, setRound] = useState(0);
  return (
    <section data-demo="fix-the-model" aria-label="Fix the model" className="not-prose">
      <div className="mb-3 rounded-2xl border border-border bg-panel/80 p-2.5">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 px-0.5 text-sm">
          <span>
            <b>{stars.size} of {CASES.length}</b> cases solved
          </span>
          <span data-fix-total={total}>
            <b>{total}</b> of {CASES.length * 3} stars
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {CASES.map((c) => {
            const on = c.id === id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                data-case={c.id}
                onClick={() => openCase(c.id)}
                className={`flex min-w-0 items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${on ? "border-accent bg-accent/15" : "border-border bg-soft hover:border-accent/50 hover:bg-soft-strong"}`}
              >
                <span aria-hidden className="text-lg leading-none">
                  {c.icon}
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm leading-tight ${on ? "font-semibold" : "font-medium"}`}>{c.name}</span>
                  <Stars n={stars.get(c.id) ?? 0} />
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <Case key={`${id}-${round}`} c={CASE_BY_ID[id]} onAgain={() => setRound((r) => r + 1)} />
      <p className="mt-2 text-sm text-foreground/70">The stories are invented. The numbers are real: each fault and each repair was run on a small model, with the script scripts/build-cases.py.</p>
    </section>
  );
}

function Step({ n, title, note, children }: { n: number; title: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-panel/80 p-3 sm:p-4">
      <h2 className="mb-2 flex flex-wrap items-center gap-x-2 text-base font-bold">
        <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white">
          {n}
        </span>
        {title}
        {note && <span className="text-sm font-normal text-foreground/70">{note}</span>}
      </h2>
      {children}
    </div>
  );
}

const choice = "w-full rounded-lg border px-3 py-2 text-left text-sm transition";

function Case({ c, onAgain }: { c: FixCase; onAgain: () => void }) {
  const [opened, setOpened] = useState<number[]>([]);
  const [clue, setClue] = useState<number | null>(null);
  /** Clues opened before the fault was found; later ones are free. */
  const [paid, setPaid] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [tried, setTried] = useState<number[]>([]);
  const found = picked.includes(c.answer);
  const good = c.repairs.findIndex((r) => r.good);
  const solved = tried.includes(good);
  const stars = 1 + Number(picked.length === 1) * 1 + Number(tried.length === 1 && paid <= 3) * 1;
  const last = picked[picked.length - 1];
  const next = CASES[(CASES.indexOf(c) + 1) % CASES.length];
  const lesson = getLesson(c.lesson);

  const look = (i: number) => {
    setClue(i);
    if (opened.includes(i)) return;
    setOpened([...opened, i]);
    if (!found) setPaid(paid + 1);
  };
  const tryRepair = (i: number) => {
    if (tried.includes(i) || solved) return;
    const all = [...tried, i];
    setTried(all);
    if (c.repairs[i].good) saveStars(c.id, 1 + Number(picked.length === 1) + Number(all.length === 1 && paid <= 3));
  };

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2 lg:grid-rows-[auto_1fr]" data-fix-case={c.id} data-solved={solved}>
      <div className="flex min-w-0 flex-col gap-3">
        <Step n={1} title={c.name}>
          <blockquote className="flex gap-3 text-[15px] leading-relaxed">
            <span aria-hidden className="text-4xl leading-none">
              {c.icon}
            </span>
            <span>“{c.says}”</span>
          </blockquote>
          <dl className="mt-3 grid grid-cols-2 gap-2">
            {c.facts.map(([label, v, tone]) => (
              <div key={label} className="rounded-lg border border-border bg-soft px-3 py-2">
                <dt className="text-sm text-foreground/75">{label}</dt>
                <dd className={`text-xl font-bold tabular-nums ${tone === "good" ? "text-emerald-300" : tone === "bad" ? "text-rose-300" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
        </Step>
        <Step n={2} title="Look for clues" note={found ? "" : "Not every clue matters."}>
          <div className="flex flex-wrap gap-1.5">
            {c.clues.map((k, i) => (
              <button
                key={k.label}
                type="button"
                aria-pressed={clue === i}
                data-clue={i}
                onClick={() => look(i)}
                className={`rounded-lg border px-2.5 py-1.5 text-sm font-medium transition ${clue === i ? "border-accent bg-accent text-white" : opened.includes(i) ? "border-accent/50 bg-accent/10" : "border-border bg-soft hover:bg-soft-strong"}`}
              >
                <span aria-hidden>{opened.includes(i) ? "" : "🔎 "}</span>
                {k.label}
              </button>
            ))}
          </div>
          <div className="mt-3" aria-live="polite">
            {clue === null ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-foreground/75">Open a clue. Three stars are possible with up to three clues.</p>
            ) : (
              <div data-exhibit>
                <ExhibitView e={c.clues[clue].show} />
                <p className="mt-2 border-l-4 border-amber-400 pl-2.5 text-sm leading-snug">{c.clues[clue].read}</p>
              </div>
            )}
          </div>
        </Step>
      </div>

      <div className="flex min-w-0 flex-col gap-3 lg:row-span-2">
        <Step n={3} title="What is broken?" note={opened.length ? "" : "Open at least one clue first."}>
          <div className="flex flex-col gap-1.5">
            {c.faults.map((f, i) => {
              const on = picked.includes(i);
              const right = on && i === c.answer;
              return (
                <button
                  key={f.text}
                  type="button"
                  data-fault={i}
                  disabled={!opened.length || found || on}
                  onClick={() => setPicked([...picked, i])}
                  className={`${choice} ${right ? "border-emerald-400 bg-emerald-400/15 font-semibold" : on ? "border-rose-400/70 bg-rose-400/10" : "border-border bg-soft enabled:hover:border-accent/60 enabled:hover:bg-soft-strong disabled:opacity-55"}`}
                >
                  {on && <span aria-hidden>{right ? "✓ " : "✕ "}</span>}
                  {f.text}
                </button>
              );
            })}
          </div>
          <div aria-live="polite">
            {last !== undefined && (
              <p className="mt-2.5 text-sm leading-snug" data-fault-why>
                <b>{found ? "Right. " : "Not this one. "}</b>
                {c.faults[last].why}
              </p>
            )}
          </div>
        </Step>
        {found && (
          <Step n={4} title="Which repair works?" note="Each one was really tried.">
            <div className="flex flex-col gap-1.5">
              {c.repairs.map((r, i) => {
                const on = tried.includes(i);
                return (
                  <div key={r.text} className={`rounded-lg border ${on ? (r.good ? "border-emerald-400 bg-emerald-400/10" : "border-rose-400/70 bg-rose-400/5") : "border-border bg-soft"}`}>
                    <button type="button" data-repair={i} disabled={on || solved} onClick={() => tryRepair(i)} className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${on ? "" : "enabled:hover:bg-soft-strong disabled:opacity-55"}`}>
                      {on && <span aria-hidden>{r.good ? "✓ " : "✕ "}</span>}
                      {r.text}
                    </button>
                    {on && (
                      <div className="px-3 pb-2.5 text-sm" data-repair-result>
                        <p className="mb-1 text-foreground/75">{c.measure}</p>
                        {(["before", "after"] as const).map((k, j) => (
                          <div key={k} className="mb-1 grid grid-cols-[3.2rem_minmax(0,1fr)_4rem] items-center gap-2">
                            <span>{k}</span>
                            <span className="h-3 overflow-hidden rounded-full bg-soft-strong">
                              <span className="block h-full rounded-full" style={{ width: `${r.score[j] * 100}%`, background: j ? (r.good ? "#34d399" : "#f472b6") : "#94a3b8" }} />
                            </span>
                            <b className="text-right tabular-nums">{pct(r.score[j])}</b>
                          </div>
                        ))}
                        <p className="mt-1.5 leading-snug">{r.result}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Step>
        )}
      </div>
        {solved && (
          <div className="min-w-0 rounded-2xl border-2 border-emerald-400/70 bg-emerald-400/10 p-3 sm:p-4 lg:col-start-1" data-fix-solved>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Case solved</h2>
              <Stars n={stars} big />
            </div>
            <p className="mb-2 text-sm text-foreground/80">One star for the solution, one for the right fault at first try, one for the right repair at first try with at most three clues.</p>
            {c.after && (
              <div className="mb-2 rounded-lg border border-border bg-panel p-2.5">
                <p className="mb-1 text-sm font-semibold">After the repair</p>
                <ExhibitView e={c.after} />
              </div>
            )}
            <p className="border-l-4 border-emerald-400 pl-2.5 text-sm leading-snug">
              <b>Remember. </b>
              {c.remember}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" data-next-case onClick={() => openCase(next.id)} className="rounded-lg border border-accent bg-accent px-3.5 py-1.5 text-sm font-semibold text-white hover:opacity-90">
                Next case: {next.name}
              </button>
              <button type="button" data-again onClick={onAgain} className="rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium hover:bg-soft-strong">
                Try again
              </button>
              {lesson && (
                <Link href={`/lessons/${c.lesson}`} className="text-sm font-medium text-accent-2 underline-offset-2 hover:underline">
                  Lesson {lessonNumber(c.lesson)}: {lesson.title}
                </Link>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
