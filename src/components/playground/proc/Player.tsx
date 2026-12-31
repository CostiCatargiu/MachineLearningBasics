"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import CodeCellClient from "@/components/python/CodeCellClient";
import { getLesson, lessonNumber } from "@/content/lessons";
import { Tip } from "../Tip";
import { CodeTrace } from "./CodeTrace";
import { Rich } from "./kit";
import { PROCEDURES } from "./procedures";
import { openProc, setMastered, useMastered } from "./store";
import { readCode, short } from "./types";
import type { AnyProcedure, Params } from "./types";

const SPEEDS = [
  ["slow", "Slow", 1.7],
  ["normal", "Normal", 1],
  ["fast", "Fast", 0.4],
] as const;
type Speed = (typeof SPEEDS)[number][0];

const chip = (on: boolean) => `rounded-lg border px-2.5 py-1 text-sm font-medium transition ${on ? "border-accent bg-accent text-white" : "border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`;

/**
 * Plays one procedure like a debugger: the picture, the line of Python that runs, the variables and one sentence
 * on what happened. In Predict mode it stops before the key steps and asks what will happen.
 */
export function Player({ proc }: { proc: AnyProcedure }) {
  const [params, setParams] = useState<Params>(proc.defaults);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("normal");
  const [mode, setMode] = useState<"watch" | "predict">("watch");
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [pending, setPending] = useState<number | null>(null);
  const [look, setLook] = useState<string | null>(null);
  const [run, setRun] = useState(false);
  const mastered = useMastered();
  const root = useRef<HTMLDivElement>(null);

  const { frames } = useMemo(() => proc.run(params), [proc, params]);
  const code = useMemo(() => readCode(proc.code(params)), [proc, params]);
  const last = frames.length - 1;
  const at = Math.min(i, last);
  const frame = frames[at];
  const asks = useMemo(() => frames.map((f, n) => (f.ask ? n : -1)).filter((n) => n >= 0), [frames]);
  const right = asks.filter((n) => picked[n] === frames[n].ask?.answer).length;
  const answered = asks.filter((n) => picked[n] !== undefined).length;
  const question = pending !== null ? frames[pending]?.ask : undefined;

  /** Goes to step n, or stops at the first open question on the way there. */
  const go = (n: number) => {
    const to = Math.max(0, Math.min(last, n));
    if (mode === "predict" && to > at) {
      const stop = asks.find((k) => k > at && k <= to && picked[k] === undefined);
      if (stop !== undefined) {
        setI(stop - 1 < 0 ? 0 : stop - 1);
        setPending(stop);
        setPlaying(false);
        return;
      }
    }
    setPending(null);
    setI(to);
    if (to === last) setPlaying(false);
  };

  const change = (patch: Params, toEnd = false) => {
    const next = { ...params, ...patch };
    const n = proc.run(next).frames.length;
    setParams(next);
    setPicked({});
    setPending(null);
    setPlaying(false);
    // at the end you keep seeing the result; settings that only move numbers keep the step
    setI(toEnd || at === last ? n - 1 : proc.live ? Math.min(at, n - 1) : 0);
  };

  const answer = (k: number) => {
    if (pending === null) return;
    const now = { ...picked, [pending]: k };
    setPicked(now);
    setI(pending);
    setPending(null);
    if (asks.every((n) => now[n] === frames[n].ask?.answer)) setMastered(proc.id);
  };

  const switchMode = (m: "watch" | "predict") => {
    setMode(m);
    setPicked({});
    setLook(null);
    setPlaying(false);
    setI(0);
    // a question about the very first step has nothing to show yet, so it is asked over that step
    setPending(null);
  };

  const words = frame.note.split(/\s+/).length;
  useEffect(() => {
    if (!playing) return;
    const factor = SPEEDS.find(([s]) => s === speed)![2];
    // long runs of similar steps go faster than short procedures
    const ms = Math.max(frames.length > 16 ? 650 : 1100, frames.length > 16 ? words * 70 : 700 + words * 190) * factor;
    const t = setTimeout(() => go(at + 1), ms);
    return () => clearTimeout(t);
  });

  const onKey = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName) || el.isContentEditable || el.closest(".cm-editor")) return;
    if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "ArrowLeft") go(at - 1);
    else return;
    e.preventDefault();
  };

  const lesson = getLesson(proc.lesson);
  const k = PROCEDURES.indexOf(proc);
  const prev = PROCEDURES[k - 1];
  const next = PROCEDURES[k + 1];
  const View = proc.View;
  const justAnswered = mode === "predict" && picked[at] !== undefined && frame.ask;

  return (
    <div ref={root} onKeyDown={onKey} className="min-w-0" data-proc-player={proc.id} data-step={at} data-steps={frames.length}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-80">
          <h2 className="flex flex-wrap items-center gap-2 text-2xl leading-tight font-bold tracking-tight">
            {proc.name}
            {mastered.has(proc.id) && <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">✓ Mastered</span>}
          </h2>
          <p className="mt-0.5 text-base text-foreground/80">{proc.line}</p>
        </div>
        <div className="flex max-w-full items-stretch overflow-hidden rounded-lg border border-border text-sm" aria-label="Input and output">
          <span className="bg-soft px-3 py-1.5">
            <span className="block text-[11px] font-bold tracking-wider text-foreground/60 uppercase">In</span>
            {proc.input}
          </span>
          <span aria-hidden className="grid place-items-center bg-soft px-1 text-lg text-accent-2">
            →
          </span>
          <span className="bg-accent/10 px-3 py-1.5">
            <span className="block text-[11px] font-bold tracking-wider text-foreground/60 uppercase">Out</span>
            {proc.output}
          </span>
        </div>
      </div>

      {/* examples first: one click shows something worth seeing */}
      <div className="mt-3 rounded-xl border border-accent/30 bg-accent/5 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm font-semibold">Try this:</span>
          {proc.tries.map((t) => (
            <button
              key={t.label}
              type="button"
              data-try
              aria-pressed={look === t.look}
              className={chip(look === t.look)}
              onClick={() => {
                if (mode === "predict") setMode("watch");
                change({ ...proc.defaults, ...t.set }, true);
                setLook(t.look);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 min-h-[1.4rem] text-sm text-foreground/85" aria-live="polite" data-look>
          {look ?? "Each button loads an example and jumps to its result. Then step back to see how it came about."}
        </p>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-panel/80">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-2 border-b border-border px-3 py-2">
            {proc.controls.map((c) =>
              c.kind === "choice" ? (
                <div key={c.id} role="group" aria-label={c.label} className="min-w-0">
                  <span className="mb-1 block text-xs font-medium text-foreground/70">{c.label}</span>
                  <div className="flex flex-wrap gap-1">
                    {c.options.map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={params[c.id] === v}
                        className={`${chip(params[c.id] === v)} !px-2 !py-0.5`}
                        onClick={() => {
                          setLook(null);
                          change({ [c.id]: v });
                        }}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <label key={c.id} className="w-36 text-xs font-medium text-foreground/70">
                  <span className="flex justify-between gap-2">
                    {c.label}
                    <b className="font-mono text-accent-2 tabular-nums">{short(Number(params[c.id]))}</b>
                  </span>
                  <input
                    type="range"
                    min={c.min}
                    max={c.max}
                    step={c.step}
                    value={Number(params[c.id])}
                    onChange={(e) => {
                      setLook(null);
                      change({ [c.id]: Number(Number(e.target.value).toFixed(4)) });
                    }}
                    className="mt-1 w-full"
                  />
                </label>
              ),
            )}
          </div>

          <div className="relative px-2 py-2 max-sm:overflow-x-auto" data-proc-stage>
            <div className="max-sm:w-[34rem]">
              <View s={frame.s} p={params} set={mode === "watch" ? (patch) => { setLook(null); change(patch); } : undefined} />
            </div>
          </div>

          <p className="px-3 pb-1 text-xs text-foreground/60 sm:hidden">Swipe the picture sideways to see all of it.</p>

          <div className="mt-auto border-t border-border bg-background/40 px-3 py-2.5">
            {question && pending !== null ? (
              <div data-proc-question>
                <p className="text-base font-semibold">
                  <span className="mr-2 rounded-md bg-amber-400/20 px-1.5 py-0.5 text-xs font-bold text-amber-300 uppercase">What comes next?</span>
                  {question.q}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {question.options.map((o, n) => (
                    <button key={o} type="button" onClick={() => answer(n)} className="rounded-lg border border-accent/50 bg-panel px-3 py-1.5 text-sm font-medium hover:bg-accent/15" data-option={n}>
                      {o}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="min-h-[3.2rem] text-base leading-snug" aria-live={playing ? "off" : "polite"} data-proc-note>
                {justAnswered && frame.ask && (
                  <b className={picked[at] === frame.ask.answer ? "text-emerald-300" : "text-red-300"}>{picked[at] === frame.ask.answer ? "Right! " : `Not quite, it was “${frame.ask.options[frame.ask.answer]}”. `}</b>
                )}
                <Rich text={frame.note} />
              </p>
            )}
            <input
              type="range"
              min={0}
              max={last}
              value={at}
              onChange={(e) => {
                setPlaying(false);
                go(Number(e.target.value));
              }}
              className="mt-2 w-full"
              aria-label="Step"
              aria-valuetext={`Step ${at + 1} of ${frames.length}`}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <button type="button" className={chip(false)} onClick={() => go(at - 1)} disabled={at === 0} data-prev>
                ← Back
              </button>
              <button
                type="button"
                className="min-w-20 rounded-lg bg-accent px-3 py-1 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
                disabled={pending !== null}
                data-play
                onClick={() => {
                  if (playing) return setPlaying(false);
                  if (at === last) {
                    setI(0);
                    if (mode === "predict") setPicked({});
                  }
                  setPlaying(true);
                }}
              >
                {playing ? "❚❚ Pause" : at === last ? "↻ Replay" : "▶ Play"}
              </button>
              <button type="button" className={chip(false)} onClick={() => go(at + 1)} disabled={at === last || pending !== null} data-next>
                Next →
              </button>
              <span className="ml-1 font-mono text-xs text-foreground/65 tabular-nums">
                {at + 1} / {frames.length}
              </span>
              <span className="ml-auto flex items-center gap-1" role="group" aria-label="Speed">
                {SPEEDS.map(([s, l]) => (
                  <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} className={`rounded-md px-2 py-0.5 text-xs font-medium ${speed === s ? "bg-soft-strong text-foreground" : "text-foreground/60 hover:bg-soft"}`}>
                    {l}
                  </button>
                ))}
              </span>
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="min-h-0 flex-1">
            <CodeTrace lines={code.lines} text={code.text} active={code.at[frame.at] ?? -1} vars={frame.vars} />
          </div>
          <div className="rounded-xl border border-border bg-panel/80 p-3">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mode">
              <Tip text="Step through and read what happens.">
                <button type="button" className={chip(mode === "watch")} aria-pressed={mode === "watch"} onClick={() => switchMode("watch")} data-mode="watch">
                  👁 Watch
                </button>
              </Tip>
              <Tip text="The run stops before the key steps and asks you what happens next. Get all of them right to master the procedure.">
                <button type="button" className={chip(mode === "predict")} aria-pressed={mode === "predict"} onClick={() => switchMode("predict")} data-mode="predict">
                  🎯 Predict
                </button>
              </Tip>
              {mode === "predict" && (
                <span className="ml-auto text-sm font-semibold tabular-nums" data-score>
                  {right} / {asks.length} right
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-foreground/75" data-mode-text>
              {mode === "watch"
                ? `Seen it? Switch to Predict: ${asks.length} question${asks.length === 1 ? "" : "s"} about what happens next.`
                : answered < asks.length
                  ? "Press Next or Play. The run stops before a key step and asks you first."
                  : right === asks.length
                    ? "All right. You have mastered this procedure with these settings."
                    : "Some were wrong. Press Replay at the end, or change a setting, and try again."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-3">
          <h3 className="text-sm font-semibold">🧠 Know by heart</h3>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-foreground/85">
            {proc.remember.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 p-3">
          <h3 className="text-sm font-semibold">🐞 A common mistake</h3>
          <p className="mt-1.5 text-sm text-foreground/85">{proc.bug}</p>
        </div>
        <div className="rounded-xl border border-border bg-panel/70 p-3">
          <h3 className="text-sm font-semibold">🏭 Where you meet it</h3>
          <p className="mt-1.5 text-sm text-foreground/85">{proc.use}</p>
          {lesson && (
            <Link href={`/lessons/${proc.lesson}`} className="mt-2 inline-block text-sm font-medium text-accent-2 hover:underline">
              Lesson {lessonNumber(proc.lesson)}, {lesson.title} →
            </Link>
          )}
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-border bg-panel/70">
        <button type="button" onClick={() => setRun((r) => !r)} aria-expanded={run} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold hover:bg-soft" data-run-toggle>
          <span aria-hidden>🐍</span> Run and change the code
          <span className="font-normal text-foreground/70">the same program, in your browser</span>
          <span aria-hidden className={`ml-auto transition ${run ? "rotate-180" : ""}`}>
            ▾
          </span>
        </button>
        {run && (
          <div className="border-t border-border p-3">
            <CodeCellClient key={code.text} code={code.text} title={`${proc.id.replace(/-/g, "_")}.py`} tips />
          </div>
        )}
      </div>

      <nav className="mt-3 flex flex-wrap justify-between gap-2" aria-label="Procedures">
        {prev ? (
          <button type="button" className={chip(false)} onClick={() => openProc(prev.id)}>
            ← {prev.name}
          </button>
        ) : (
          <span />
        )}
        {next && (
          <button type="button" className={chip(false)} onClick={() => openProc(next.id)}>
            {next.name} →
          </button>
        )}
      </nav>
    </div>
  );
}
