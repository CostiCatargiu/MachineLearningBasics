"use client";

import { useEffect, useRef } from "react";
import { lessonNumber } from "@/content/lessons";
import { CompareClassifiers } from "./CompareClassifiers";
import { Player } from "./Player";
import { PROCEDURES, PROC_BY_ID, PROC_GROUPS } from "./procedures";
import { COMPARE, openProc, useMastered, useOpenProc } from "./store";
import { Thumb } from "./Thumb";

const navItem = (on: boolean) => `flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-sm transition ${on ? "bg-accent font-semibold text-white" : "text-foreground/85 hover:bg-soft-strong"}`;

/** The Procedures lab: a map of the algorithms every machine learning engineer should know, and a player that steps through one. */
export function ProceduresLab() {
  const id = useOpenProc();
  const done = useMastered();
  const navRef = useRef<HTMLElement>(null);
  // the list is longer than a small screen: keep the open procedure in sight
  useEffect(() => {
    const nav = navRef.current;
    const on = nav?.querySelector<HTMLElement>("[aria-current=page]");
    if (!nav || !on) return;
    const top = on.getBoundingClientRect().top - nav.getBoundingClientRect().top + nav.scrollTop;
    nav.scrollTop = Math.max(0, top - nav.clientHeight * 0.6);
  }, [id]);
  if (!id) return <Overview done={done} />;
  const proc = PROC_BY_ID[id];
  return (
    <div className="grid min-w-0 gap-3 lg:grid-cols-[13.5rem_minmax(0,1fr)]" data-proc-lab={id}>
      <nav ref={navRef} aria-label="Procedures" className="min-w-0 lg:sticky lg:top-[calc(var(--pg-sticky,100px)+0.5rem)] lg:max-h-[calc(100vh-var(--pg-sticky,100px)-1rem)] lg:self-start lg:overflow-y-auto">
        <label className="flex items-center gap-2 text-sm lg:hidden">
          <span className="shrink-0 font-medium">Procedure</span>
          <select value={id} onChange={(e) => openProc(e.target.value || null)} className="min-w-0 flex-1 rounded-lg border border-border bg-panel px-2 py-1.5">
            <option value="">Overview</option>
            {PROC_GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {PROCEDURES.filter((p) => p.group === g.id).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                {g.id === "classify" && <option value={COMPARE}>Six classifiers, one dataset</option>}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="hidden rounded-xl border border-border bg-panel/70 p-2 lg:block">
          <button type="button" onClick={() => openProc(null)} className={navItem(false)}>
            ⌂ Overview
          </button>
          {PROC_GROUPS.map((g) => (
            <div key={g.id} className="mt-2">
              <p className="px-2 text-[11px] font-semibold tracking-wide text-foreground/60 uppercase">{g.label}</p>
              {PROCEDURES.filter((p) => p.group === g.id).map((p) => (
                <button key={p.id} type="button" aria-current={p.id === id ? "page" : undefined} onClick={() => openProc(p.id)} className={navItem(p.id === id)} data-proc-nav={p.id}>
                  <span className="min-w-0 flex-1">{p.name.replace(" (NMS)", "").replace("Confusion matrix, precision, recall, F1", "Confusion matrix and F1").replace(", intersection over union", "")}</span>
                  {done.has(p.id) && <span aria-label="mastered">✓</span>}
                </button>
              ))}
              {g.id === "classify" && (
                <button type="button" aria-current={id === COMPARE ? "page" : undefined} onClick={() => openProc(COMPARE)} className={navItem(id === COMPARE)}>
                  Compare six classifiers
                </button>
              )}
            </div>
          ))}
        </div>
      </nav>
      {id === COMPARE ? <CompareClassifiers /> : <Player key={id} proc={proc} />}
    </div>
  );
}

const PIPES: { title: string; about: string; steps: [string, string][] }[] = [
  {
    title: "How a two-stage detector works",
    about: "Follow one image from pixels to graded boxes.",
    steps: [["convolution", "Compute features"], ["pooling", "Shrink the map"], ["region-proposals", "Propose regions"], ["roi-pooling", "Cut out each region"], ["softmax", "Name the class"], ["box-decoding", "Correct the box"], ["nms", "Remove duplicates"], ["average-precision", "Grade the result"]],
  },
  {
    title: "How you build a classifier",
    about: "From a table of examples to a number you can report.",
    steps: [["k-fold", "Split the data"], [COMPARE, "Pick a method"], ["gradient-descent", "Train it"], ["softmax", "Read probabilities"], ["metrics", "Set the threshold"]],
  },
  {
    title: "How a chatbot answers",
    about: "From your question to the next word.",
    steps: [["bpe", "Cut into tokens"], ["vector-search", "Look up passages"], ["self-attention", "Read the context"], ["sampling", "Choose a word"], ["lm-loss", "Grade the model"]],
  },
];

function Overview({ done }: { done: Set<string> }) {
  return (
    <div data-proc-overview>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p className="min-w-0 flex-1 basis-96 text-base text-foreground/85">
          {PROCEDURES.length} algorithms every machine learning engineer should be able to explain and write. Pick a card, or follow one of the three routes.
        </p>
        <div className="w-52" title="A procedure is mastered when all its Predict questions are right">
          <p className="flex justify-between text-sm">
            <span>Mastered</span>
            <b className="tabular-nums">
              {done.size} of {PROCEDURES.length}
            </b>
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-soft-strong">
            <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all" style={{ width: `${(done.size / PROCEDURES.length) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5">
        {PIPES.map((pipe) => (
          <section key={pipe.title} className="grid min-w-0 items-center gap-x-4 gap-y-2 rounded-2xl border border-accent/30 bg-gradient-to-br from-accent/10 to-accent-2/5 px-4 py-2.5 xl:grid-cols-[15rem_minmax(0,1fr)]">
            <div>
              <h2 className="text-base font-semibold">{pipe.title}</h2>
              <p className="text-sm text-foreground/75">{pipe.about}</p>
            </div>
            <ol className="flex flex-wrap gap-y-2">
              {pipe.steps.map(([id, what], i) => (
                <li key={id} className="flex items-center">
                  <button type="button" onClick={() => openProc(id)} className="rounded-xl border border-border bg-panel px-2 py-1 text-left text-sm transition hover:border-accent hover:bg-soft-strong">
                    <span className="block text-[11px] font-semibold text-accent-2">Step {i + 1}</span>
                    <span className="block font-medium">{what}</span>
                  </button>
                  {i < pipe.steps.length - 1 && (
                    <span aria-hidden className="px-0.5 text-foreground/50">
                      →
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      {PROC_GROUPS.map((g) => (
        <section key={g.id} className="mt-5" aria-labelledby={`pg-${g.id}`}>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h2 id={`pg-${g.id}`} className="text-lg font-bold">
              {g.label}
            </h2>
            <p className="text-sm text-foreground/75">{g.about}</p>
          </div>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {PROCEDURES.filter((p) => p.group === g.id).map((p) => (
              <li key={p.id} className="min-w-0">
                <button type="button" onClick={() => openProc(p.id)} className="group flex h-full w-full flex-col overflow-hidden rounded-xl border border-border bg-panel/80 text-left transition hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg" data-proc-card={p.id}>
                  <Thumb id={p.id} className="w-full border-b border-border bg-background/50 p-2" />
                  <span className="flex flex-1 flex-col gap-1 p-3">
                    <span className="flex items-start gap-2 text-base leading-tight font-semibold">
                      <span className="min-w-0 flex-1">{p.name}</span>
                      {done.has(p.id) && <span className="text-sm text-emerald-300">✓</span>}
                    </span>
                    <span className="text-sm leading-snug text-foreground/80">{p.line}</span>
                    <span className="mt-auto pt-1 text-xs text-foreground/60">
                      Lesson {lessonNumber(p.lesson)} · {p.tries.length} examples
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {g.id === "classify" && (
              <li className="min-w-0">
                <button type="button" onClick={() => openProc(COMPARE)} className="flex h-full w-full flex-col justify-center gap-2 rounded-xl border border-accent/40 bg-gradient-to-br from-accent/20 to-accent-2/10 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg" data-proc-card={COMPARE}>
                  <span aria-hidden className="text-3xl">
                    ⚔️
                  </span>
                  <span className="text-lg leading-tight font-bold">Six classifiers, one dataset</span>
                  <span className="text-sm text-foreground/85">Logistic regression, k-NN, tree, forest and two SVMs on the same points: see where each one draws the border and which wins.</span>
                </button>
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}
