import Link from "next/link";
import { TAB_LABELS, missionsForLesson } from "@/components/playground/missions";

/** "Practice this in the Playground": up to 3 missions built on this lesson's examples. Renders nothing when there are none. */
export function PracticeCard({ slug }: { slug: string }) {
  const missions = missionsForLesson(slug).slice(0, 3);
  if (missions.length === 0) return null;
  return (
    <div data-wide data-hide-in-slides data-practice-card className="not-prose my-10 rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/10 to-transparent p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-lg font-semibold">Practice this in the Playground</p>
        <Link href="/playground" className="text-sm text-accent-2 underline-offset-2 hover:underline">
          All missions
        </Link>
      </div>
      <p className="mt-1 text-sm text-foreground/70">Short missions on this lesson&apos;s examples. Each one loads the example, lists what to do, and ends with one question to check yourself.</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-3">
        {missions.map((m) => (
          <li key={m.id} className="min-w-0">
            <Link
              href={`/playground?mission=${m.id}`}
              data-practice-mission={m.id}
              className="flex h-full flex-col gap-2 rounded-xl border border-border bg-panel/70 p-3 transition hover:border-accent/60 hover:bg-soft-strong"
            >
              <span className="text-sm leading-snug font-semibold">{m.title}</span>
              <span className="mt-auto flex flex-wrap gap-1 text-xs text-foreground/70">
                <span className="rounded-full bg-soft-strong px-2 py-0.5">{TAB_LABELS[m.tab]}</span>
                <span className="rounded-full bg-soft-strong px-2 py-0.5">{m.minutes} min</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
