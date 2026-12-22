"use client";

import { isLessonDone, record, unmark, useRecords } from "@/lib/progress";

/** Completed lesson slugs, from this browser (and the server when signed in). */
export function useProgress() {
  const records = useRecords();
  const done = Object.keys(records)
    .filter((k) => k.startsWith("lesson:") && records[k].score >= 1)
    .map((k) => k.slice("lesson:".length));
  const toggle = (slug: string) => (isLessonDone(records, slug) ? unmark("lesson", slug) : record("lesson", slug, 1, 1));
  return { done, toggle, records };
}

export function DoneBadge({ slug }: { slug: string }) {
  const records = useRecords();
  if (!isLessonDone(records, slug)) return null;
  return <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-xs font-medium text-emerald-300">✓ Done</span>;
}

/** Small circle in the course sidebar: filled with a check once the lesson is complete. */
export function LessonCheck({ slug }: { slug: string }) {
  const records = useRecords();
  return isLessonDone(records, slug) ? (
    <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-[9px] font-bold text-white">✓</span>
  ) : (
    <span className="h-4 w-4 shrink-0 rounded-full border-2 border-foreground/20" />
  );
}

export function ProgressSummary({ total }: { total: number }) {
  const { done } = useProgress();
  const pct = total ? Math.round((done.length / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 w-40 overflow-hidden rounded-full bg-soft-strong">
        <div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm text-foreground/70">
        {done.length}/{total} lessons done
      </span>
    </div>
  );
}

/** Progress ring for a module card: completed lessons out of the module's lessons. */
export function ModuleProgress({ slugs, color }: { slugs: string[]; color: string }) {
  const records = useRecords();
  const n = slugs.filter((s) => isLessonDone(records, s)).length;
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid h-11 w-11 place-items-center" title={`${n} of ${slugs.length} lessons done`}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth="4" />
        <circle
          cx="20"
          cy="20"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - n / slugs.length)}
          className="transition-all duration-500"
        />
      </svg>
      <span className="text-[11px] font-semibold">
        {n}/{slugs.length}
      </span>
    </div>
  );
}

export function MarkComplete({ slug }: { slug: string }) {
  const { done, toggle } = useProgress();
  const isDone = done.includes(slug);
  return (
    <button
      onClick={() => toggle(slug)}
      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
        isDone ? "bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30" : "bg-accent text-white hover:brightness-110"
      }`}
    >
      {isDone ? "✓ Completed" : "Mark lesson as complete"}
    </button>
  );
}
