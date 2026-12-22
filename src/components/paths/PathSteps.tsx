"use client";

import Link from "next/link";
import { getLesson, lessonNumber } from "@/content/lessons";
import { getPath } from "@/content/paths";
import { MISSION_BY_ID } from "@/components/playground/missions";
import { useDoneMissions } from "@/components/playground/missions/store";
import { useRecords } from "@/lib/progress";
import { pathProgress } from "./usePathProgress";

/** The steps of a path, top to bottom, with ticks and "Next up" from the reader's progress. */
export function PathSteps({ id }: { id: string }) {
  const records = useRecords();
  const done = useDoneMissions();
  const p = getPath(id);
  if (!p) return null;
  const pr = pathProgress(p, records, done);
  return (
    <ol className="relative mt-10 space-y-4">
      {p.steps.map((s, i) => {
        const lesson = getLesson(s.lesson);
        if (!lesson) return null;
        const st = pr.steps[i];
        const next = i === pr.next;
        return (
          <li
            key={s.lesson}
            id={`step-${i + 1}`}
            className={`relative scroll-mt-24 rounded-2xl border p-4 sm:p-5 ${next ? "border-2 bg-panel" : "border-border bg-panel/50"}`}
            style={next ? { borderColor: p.color } : undefined}
          >
            <div className="flex gap-3 sm:gap-4">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
                  st.lessonDone ? "bg-emerald-500 text-white" : "border-2 border-foreground/25 text-foreground/70"
                }`}
                aria-label={st.lessonDone ? "Lesson done" : `Step ${i + 1}`}
              >
                {st.lessonDone ? "✓" : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                {next && (
                  <p className="mb-1 text-xs font-bold tracking-wider uppercase" style={{ color: p.color }}>
                    Next up
                  </p>
                )}
                <p className="text-xs font-semibold text-foreground/55">
                  Lesson {lessonNumber(s.lesson)} · {lesson.minutes} min
                </p>
                <h2 className="mt-0.5 text-lg leading-snug font-semibold">
                  <Link href={`/lessons/${s.lesson}`} className="hover:text-accent-2">
                    {lesson.emoji} {lesson.title}
                  </Link>
                </h2>
                <p className="mt-1 text-sm text-foreground/70">{s.why}</p>
                {s.missions && s.missions.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-foreground/55">Then try:</span>
                    {s.missions.map((mid) => {
                      const m = MISSION_BY_ID[mid];
                      if (!m) return null;
                      const isDone = done.has(mid);
                      return (
                        <Link
                          key={mid}
                          href={`/playground?mission=${mid}`}
                          className={`max-w-full rounded-md border px-2 py-1 text-xs break-words hover:border-accent/60 ${
                            isDone ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-border bg-soft text-foreground/80"
                          }`}
                        >
                          {isDone ? "✓ " : "🎯 "}
                          {m.title}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
