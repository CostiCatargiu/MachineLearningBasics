"use client";

import Link from "next/link";
import { useState } from "react";
import { lessonHref, lessonInfo, nextMission } from "../missions";
import type { Mission } from "../missions";
import { Tip } from "../Tip";
import { setMissionDone, useWideScreen } from "./store";

/** A fixed order of the 3 options per mission, so the right answer is not always in the same place. */
function optionOrder(id: string): number[] {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = h % 3;
  return [0, 1, 2].map((i) => (i + r) % 3);
}

/**
 * The open mission: steps with checkboxes, what to look for, one check question with feedback, and links
 * back to the lesson and on to the next mission. On screens of 1280 px and wider the parent places it as a
 * sticky panel on the right of the tool (one column, scrolling inside); below that it is a bar above the
 * tool in two columns. On phones it starts folded to one line, so it never covers the tool.
 */
export function MissionBar({
  mission,
  done,
  onLoad,
  onCompare,
  onNext,
  onClose,
}: {
  mission: Mission;
  done: Set<string>;
  onLoad: () => void;
  onCompare?: () => void;
  onNext: (m: Mission) => void;
  onClose: () => void;
}) {
  const wide = useWideScreen();
  // the parent keys this component by mission id, so a new mission starts with fresh state
  // folded: null means the default for the screen (open on wide screens, folded on phones)
  const [s, setState] = useState<{ ticks: boolean[]; pick: number | null; folded: boolean | null }>({ ticks: [], pick: null, folded: null });
  const folded = s.folded ?? !wide;
  const isDone = done.has(mission.id);
  const info = lessonInfo(mission.lesson);
  const next = nextMission(mission.id, done);
  const right = s.pick === mission.check.answer;
  const update = (patch: Partial<typeof s>) => setState({ ...s, ...patch });
  const answer = (i: number) => {
    update({ pick: i });
    if (i === mission.check.answer) setMissionDone(mission.id, true);
  };
  const compare = mission.tab !== "python" ? mission.compare : undefined;
  const small = "rounded-md border border-border bg-panel/70 px-2 py-0.5 text-xs font-medium hover:bg-soft-strong";

  return (
    <section aria-labelledby="mission-title" data-mission-bar={mission.id} className="min-w-0 rounded-xl border border-accent/40 bg-accent/5 p-2.5 sm:p-3">
      <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-[11px] font-semibold tracking-wider text-accent-2 uppercase">
            Mission · Lesson {info.number}, {info.title}
          </p>
          <h2 id="mission-title" className="mt-0.5 text-base leading-snug font-semibold">
            {mission.title}
            {isDone && (
              <span className="ml-1.5 inline-flex translate-y-[-1px] items-center rounded-full bg-emerald-600 px-1.5 py-px align-middle text-[11px] font-semibold text-white" data-mission-done>
                ✓ Done
              </span>
            )}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Tip text={folded ? "Open the steps, what to look for and the check question." : "Fold the mission to one line, to give the lab more room."}>
            <button type="button" onClick={() => update({ folded: !folded })} aria-expanded={!folded} aria-controls="mission-body" className={small} data-mission-fold>
              {folded ? "Show the steps" : "Fold"}
            </button>
          </Tip>
          <Tip text="Leave the mission. The lab keeps its current settings and your progress is saved.">
            <button type="button" onClick={onClose} className={small} aria-label="Close the mission" data-mission-close>
              Close
            </button>
          </Tip>
        </div>
      </div>

      {!folded && (
        <div id="mission-body" className="mt-2 grid gap-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:grid-cols-1">
          <div className="flex min-w-0 flex-col gap-1.5">
            <ol className="flex flex-col gap-1" aria-label="Steps">
              {mission.steps.map((step, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer gap-2 rounded-md border border-border bg-panel/70 px-2 py-1 text-sm leading-snug">
                    <Tip text="Tick a step when you have done it. Only for you; it is not saved.">
                      <input
                        type="checkbox"
                        checked={!!s.ticks[i]}
                        onChange={(e) => {
                          const ticks = mission.steps.map((_, j) => (j === i ? e.target.checked : !!s.ticks[j]));
                          update({ ticks });
                        }}
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--accent)]"
                      />
                    </Tip>
                    <span className={`min-w-0 ${s.ticks[i] ? "text-foreground/60 line-through decoration-foreground/40" : "text-foreground/90"}`}>
                      <b className="mr-1">{i + 1}.</b>
                      {step}
                    </span>
                  </label>
                </li>
              ))}
            </ol>
            <div className="flex flex-wrap gap-1.5">
              <Tip text="Load the mission's example and settings again, undoing your changes in the lab.">
                <button type="button" onClick={onLoad} className="rounded-md border border-accent/50 px-2 py-0.5 text-xs font-medium text-accent-2 hover:bg-accent/10" data-mission-load>
                  {mission.tab === "python" ? "Open the example again" : "Start again"}
                </button>
              </Tip>
              {compare && onCompare && (
                <Tip text="Load the second setting of this mission, to compare it with the first.">
                  <button type="button" onClick={onCompare} className="rounded-md border border-accent/50 px-2 py-0.5 text-xs font-medium text-accent-2 hover:bg-accent/10" data-mission-compare>
                    {compare.label}
                  </button>
                </Tip>
              )}
            </div>
            <div className="rounded-md border border-border bg-panel/70 px-2 py-1.5 text-sm leading-snug">
              <p className="font-semibold">What to look for</p>
              <p className="mt-0.5 text-foreground/85">{mission.lookFor}</p>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-1.5">
            <fieldset className="rounded-md border border-border bg-panel/70 px-2 pt-0.5 pb-2" data-mission-check>
              <legend className="px-1 text-sm font-semibold">Check yourself</legend>
              <p className="text-sm leading-snug text-foreground/90">{mission.check.question}</p>
              <div className="mt-1.5 flex flex-col gap-1">
                {optionOrder(mission.id).map((i) => {
                  const o = mission.check.options[i];
                  const chosen = s.pick === i;
                  const tone = chosen ? (i === mission.check.answer ? "border-emerald-500 bg-emerald-500/15" : "border-amber-500 bg-amber-500/15") : "border-border hover:bg-soft-strong";
                  return (
                    <Tip key={i} text="Choose this answer. You see at once whether it is right, and why.">
                      <button type="button" aria-pressed={chosen} onClick={() => answer(i)} className={`rounded-md border px-2 py-1 text-left text-sm leading-snug transition ${tone}`} data-option={i}>
                        {o}
                      </button>
                    </Tip>
                  );
                })}
              </div>
              <div aria-live="polite">
                {s.pick !== null && (
                  <p className={`mt-1.5 rounded-md p-2 text-sm leading-snug ${right ? "bg-emerald-500/10" : "bg-amber-500/10"}`} data-feedback={right ? "right" : "wrong"}>
                    <b className={right ? "text-emerald-300" : "text-amber-300"}>{right ? "Right. " : `Not quite. The answer is "${mission.check.options[mission.check.answer]}". `}</b>
                    {mission.check.why}
                  </p>
                )}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-1.5">
              <Link href={lessonHref(mission)} className="rounded-md border border-border bg-panel/70 px-2.5 py-1 text-sm font-medium hover:bg-soft-strong" data-mission-lesson>
                ← Back to lesson {info.number}
              </Link>
              {next && next.id !== mission.id && (
                <Tip text={`Open the next mission you have not done: ${next.title}`}>
                  <button type="button" onClick={() => onNext(next)} className="rounded-md bg-accent px-2.5 py-1 text-sm font-semibold text-white hover:brightness-110" data-mission-next>
                    Next mission →
                  </button>
                </Tip>
              )}
              <label className="ml-auto flex items-center gap-1.5 text-xs text-foreground/75">
                <Tip text="Keep a tick on this mission in the lists. Saved in this browser only.">
                  <input type="checkbox" checked={isDone} onChange={(e) => setMissionDone(mission.id, e.target.checked)} className="h-3.5 w-3.5 accent-[var(--accent)]" data-mission-done-box />
                </Tip>
                Mark as done
              </label>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
