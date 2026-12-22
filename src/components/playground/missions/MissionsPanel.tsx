"use client";

import { useState } from "react";
import { MISSIONS, lessonInfo } from "../missions";
import type { Mission } from "../missions";
import { Tip } from "../Tip";

/**
 * The missions of one lab as compact cards: the question, the lesson, the level and the time, with a tick
 * when done. Shown in the "Missions" panel of the lab header. Filters by lesson when the lab has missions
 * from more than three lessons.
 */
export function MissionsPanel({
  missions,
  done,
  openId,
  onPick,
}: {
  missions: Mission[];
  done: Set<string>;
  openId: string | null;
  onPick: (m: Mission) => void;
}) {
  const [lesson, setLesson] = useState<string>("all");
  const lessons = [...new Set(missions.map((m) => m.lesson))].sort((a, b) => lessonInfo(a).number - lessonInfo(b).number);
  const shown = missions.filter((m) => lesson === "all" || m.lesson === lesson);
  const doneHere = missions.filter((m) => done.has(m.id)).length;
  const doneAll = MISSIONS.filter((m) => done.has(m.id)).length;
  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium transition ${
      on ? "border-accent bg-accent/15 text-foreground" : "border-border bg-panel/60 text-foreground/75 hover:border-accent/50 hover:text-foreground"
    }`;

  return (
    <section aria-label="Missions" className="min-w-0" data-missions>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-xs text-foreground/75">A mission loads a lesson&apos;s example into the lab and lists what to do.</p>
        <p className="ml-auto text-xs text-foreground/70" data-mission-progress>
          {doneHere} of {missions.length} done here, {doneAll} of {MISSIONS.length} in all
        </p>
      </div>
      {lessons.length > 3 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filter missions by lesson">
          <Tip text="List the missions of every lesson.">
            <button type="button" aria-pressed={lesson === "all"} onClick={() => setLesson("all")} className={chip(lesson === "all")}>
              All lessons
            </button>
          </Tip>
          {lessons.map((l) => {
            const info = lessonInfo(l);
            return (
              <Tip key={l} text={`List only the missions from lesson ${info.number}. Press again to list all.`}>
                <button type="button" aria-pressed={lesson === l} onClick={() => setLesson(lesson === l ? "all" : l)} className={chip(lesson === l)}>
                  {info.number}. {info.title}
                </button>
              </Tip>
            );
          })}
        </div>
      )}
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((m) => (
          <li key={m.id} className="min-w-0">
            <MissionCard mission={m} done={done.has(m.id)} on={openId === m.id} onPick={() => onPick(m)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One mission as a button: the question, then the lesson, the level and the time. */
export function MissionCard({ mission: m, done, on, onPick, lab }: { mission: Mission; done: boolean; on: boolean; onPick: () => void; lab?: string }) {
  return (
    <Tip text={`Load this example${lab ? ` in the ${lab}` : ""} with its steps, about ${m.minutes} minutes, from lesson ${lessonInfo(m.lesson).number}.${done ? " You have done it already." : ""}`}>
    <button
      type="button"
      data-mission={m.id}
      aria-pressed={on}
      onClick={onPick}
      className={`flex h-full w-full min-w-0 flex-col gap-1 rounded-lg border px-2.5 py-2 text-left transition ${
        on ? "border-accent bg-accent/10" : "border-border bg-inset hover:border-accent/50 hover:bg-soft-strong"
      }`}
    >
      <span className="flex items-start gap-2">
        <span className="min-w-0 flex-1 text-sm leading-snug font-semibold">{m.title}</span>
        {done ? (
          <span className="grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white" data-done-tick>
            <span aria-hidden>✓</span>
            <span className="sr-only">(done)</span>
          </span>
        ) : null}
      </span>
      <span className="mt-auto flex flex-wrap gap-1 text-[11px] text-foreground/75">
        {lab && <span className="rounded-full bg-accent/15 px-1.5 py-px font-medium text-foreground/85">{lab}</span>}
        <span className="rounded-full bg-soft-strong px-1.5 py-px font-medium">Lesson {lessonInfo(m.lesson).number}</span>
        <span className="rounded-full bg-soft-strong px-1.5 py-px">{m.level === "starter" ? "Starter" : "Deeper"}</span>
        <span className="rounded-full bg-soft-strong px-1.5 py-px">{m.minutes} min</span>
      </span>
    </button>
    </Tip>
  );
}
