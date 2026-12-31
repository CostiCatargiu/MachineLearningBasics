import Link from "next/link";
import { TAB_LABELS, missionsForLesson } from "@/components/playground/missions";
import { CASES } from "@/components/playground/fix/cases";
import { proceduresForLesson } from "@/components/playground/proc/meta";

/** Lessons that lead to the lab where the reader trains a model on their own pictures. */
const TEACH = ["cnn-architectures", "datasets", "overfitting"];

/**
 * "Practice this in the Playground": the procedures of this lesson, to run step by step, and up to 3 missions
 * built on its examples, broken models to repair, and the lab to train your own model. Renders nothing when there are none.
 */
export function PracticeCard({ slug }: { slug: string }) {
  const missions = missionsForLesson(slug).slice(0, 3);
  const procedures = proceduresForLesson(slug);
  const extras = [
    ...(TEACH.includes(slug) ? [{ icon: "🎥", href: "/playground?tab=teach", title: "Train your own model with the camera", line: "Show it two or three objects, train it in seconds, and see where it looks." }] : []),
    ...CASES.filter((c) => c.lesson === slug).map((c) => ({ icon: c.icon, href: `/playground?tab=fix&case=${c.id}`, title: `Fix the model: ${c.name}`, line: c.says })),
  ];
  if (missions.length === 0 && procedures.length === 0 && extras.length === 0) return null;
  return (
    <div data-wide data-hide-in-slides data-practice-card className="not-prose my-10 rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/10 to-transparent p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-lg font-semibold">Practice this in the Playground</p>
        <Link href="/playground" className="text-sm text-accent-2 underline-offset-2 hover:underline">
          Open the Playground
        </Link>
      </div>
      {procedures.length > 0 && (
        <>
          <p className="mt-1 text-sm text-foreground/70">Run it step by step, with the picture, the line of Python and the variables side by side:</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {procedures.map((p) => (
              <li key={p.id} className="min-w-0">
                <Link
                  href={`/playground?tab=proc&proc=${p.id}`}
                  data-practice-procedure={p.id}
                  className="flex h-full items-start gap-2.5 rounded-xl border border-border bg-panel/70 p-3 transition hover:border-accent/60 hover:bg-soft-strong"
                >
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-accent text-xs text-white">
                    ▶
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm leading-snug font-semibold">{p.name}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-foreground/75">{p.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {missions.length > 0 && (
        <>
          <p className={`${procedures.length > 0 ? "mt-4" : "mt-1"} text-sm text-foreground/70`}>Short missions on this lesson&apos;s examples. Each one loads the example, lists what to do, and ends with one question to check yourself.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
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
        </>
      )}
      {extras.length > 0 && (
        <>
          <p className={`${procedures.length + missions.length > 0 ? "mt-4" : "mt-1"} text-sm text-foreground/70`}>Use what you learned:</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-practice-extras={extras.length}>
            {extras.map((x) => (
              <li key={x.href} className="min-w-0">
                <Link href={x.href} className="flex h-full items-start gap-2.5 rounded-xl border border-border bg-panel/70 p-3 transition hover:border-accent/60 hover:bg-soft-strong">
                  <span aria-hidden className="text-2xl leading-none">
                    {x.icon}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm leading-snug font-semibold">{x.title}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-foreground/75">{x.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
