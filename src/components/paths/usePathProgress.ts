"use client";

import { getPath, type LearningPath } from "@/content/paths";
import { isLessonDone, useRecords, type Records } from "@/lib/progress";
import { useDoneMissions } from "@/components/playground/missions/store";

export type StepState = { lessonDone: boolean; missionsDone: number; missionsTotal: number; finished: boolean };

export type PathProgress = {
  steps: StepState[];
  lessonsDone: number;
  lessonsTotal: number;
  missionsDone: number;
  missionsTotal: number;
  /** Lessons and missions done, out of all of them, from 0 to 1. */
  fraction: number;
  /** Index of the first unfinished step, or -1 when the path is finished. */
  next: number;
  started: boolean;
};

export function pathProgress(p: LearningPath, records: Records, missions: Set<string>): PathProgress {
  const steps = p.steps.map((s) => {
    const ms = s.missions ?? [];
    const lessonDone = isLessonDone(records, s.lesson);
    const missionsDone = ms.filter((m) => missions.has(m)).length;
    return { lessonDone, missionsDone, missionsTotal: ms.length, finished: lessonDone && missionsDone === ms.length };
  });
  const lessonsDone = steps.filter((s) => s.lessonDone).length;
  const missionsDone = steps.reduce((a, s) => a + s.missionsDone, 0);
  const missionsTotal = steps.reduce((a, s) => a + s.missionsTotal, 0);
  const all = steps.length + missionsTotal;
  return {
    steps,
    lessonsDone,
    lessonsTotal: steps.length,
    missionsDone,
    missionsTotal,
    fraction: all ? (lessonsDone + missionsDone) / all : 0,
    next: steps.findIndex((s) => !s.finished),
    started: lessonsDone + missionsDone > 0,
  };
}

/** The reader's progress on a path: lessons from the progress records, missions from the Playground. Empty on the server. */
export function usePathProgress(id: string): PathProgress | null {
  const records = useRecords();
  const missions = useDoneMissions();
  const p = getPath(id);
  return p ? pathProgress(p, records, missions) : null;
}
