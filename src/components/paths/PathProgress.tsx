"use client";

import Link from "next/link";
import { getPath } from "@/content/paths";
import { textOn } from "@/lib/contrast";
import { usePathProgress } from "./usePathProgress";

/** Bar with "4 of 16 lessons · 2 of 12 missions". The server renders it empty; the browser fills it in after hydration. */
export function PathBar({ id, color }: { id: string; color: string }) {
  const pr = usePathProgress(id);
  if (!pr) return null;
  const pct = Math.round(pr.fraction * 100);
  return (
    <div>
      <div
        className="h-2 overflow-hidden rounded-full bg-soft-strong"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Path progress"
      >
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <p className="mt-1.5 text-xs text-foreground/60">
        {pr.lessonsDone} of {pr.lessonsTotal} lessons · {pr.missionsDone} of {pr.missionsTotal} missions
      </p>
    </div>
  );
}

/** "Start", "Continue" or "Review": a link to the first unfinished step. */
export function PathAction({ id, color }: { id: string; color: string }) {
  const pr = usePathProgress(id);
  const p = getPath(id);
  if (!p || !pr) return null;
  const finished = pr.next < 0;
  const step = p.steps[finished ? 0 : pr.next];
  const s = pr.steps[finished ? 0 : pr.next];
  const missionLeft = s.lessonDone ? (step.missions ?? []).length > 0 : false;
  const label = finished ? "Review the path" : pr.started ? "Continue" : "Start";
  // A step whose lesson is done but whose missions are not leads to the path page, where the missions are listed.
  const href = finished || missionLeft ? `/paths/${id}#step-${(finished ? 0 : pr.next) + 1}` : `/lessons/${step.lesson}`;
  return (
    <Link
      href={href}
      className="inline-block rounded-lg px-4 py-2 text-sm font-semibold hover:brightness-110"
      style={{ background: color, color: textOn(color) }}
    >
      {label} →
    </Link>
  );
}
