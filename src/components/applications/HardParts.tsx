import Link from "next/link";
import { lessonLink } from "@/components/overview/data";

type Item = { title: string; icon: string; color: string; problem: string; advice: string; lesson: string };

const items: Item[] = [
  {
    title: "Latency and edge hardware",
    icon: "⏱️",
    color: "#22d3ee",
    problem: "A car, a camera or a robot can't wait for a server, and it has a small chip and a power budget.",
    advice: "Measure speed on the target device and pick the smallest model that meets the deadline.",
    lesson: "choosing-a-detector",
  },
  {
    title: "Data and labelling",
    icon: "🏷️",
    color: "#fbbf24",
    problem: "Most of the work is collecting the right examples and labelling them the same way every time.",
    advice: "Write labelling rules first, and let a second person check a sample of the labels.",
    lesson: "data-and-features",
  },
  {
    title: "Domain shift",
    icon: "🌦️",
    color: "#94a3b8",
    problem: "A model trained in one city, season or factory sees different images in the next one.",
    advice: "Test on data from new places, cameras and seasons, not only on a random split of the old data.",
    lesson: "overfitting",
  },
  {
    title: "Fairness and privacy",
    icon: "🔒",
    color: "#7c5cff",
    problem: "Errors can fall more on some groups of people, and the data often identifies them.",
    advice: "Check errors per group, and keep only the data you need for as short a time as possible.",
    lesson: "classification-metrics",
  },
  {
    title: "Safety-critical validation",
    icon: "🧪",
    color: "#f472b6",
    problem: "In cars, clinics and security, one missed case can matter more than a thousand correct ones.",
    advice: "Fix the metric and the threshold before testing, and report misses on the rare, dangerous cases.",
    lesson: "detection-metrics",
  },
  {
    title: "Monitoring after launch",
    icon: "📈",
    color: "#34d399",
    problem: "The world changes after launch, and a model gets worse without any error message.",
    advice: "Log inputs and confidence scores, compare them with the training data, and retrain when they drift.",
    lesson: "classification-metrics",
  },
];

export function HardParts() {
  return (
    <section id="hard-parts" aria-labelledby="hard-title" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Deployment</p>
        <h2 id="hard-title" className="mt-2 text-3xl font-bold tracking-tight text-balance md:text-4xl">
          What makes real deployments hard
        </h2>
        <p className="mt-3 text-lg leading-relaxed text-foreground/70">
          A model that scores well on a test set is the start. These six problems decide whether it works in the field.
        </p>
      </div>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it) => {
          const l = lessonLink(it.lesson);
          return (
            <li key={it.title} className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/60 p-5" style={{ borderTop: `3px solid ${it.color}` }}>
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft text-xl" aria-hidden>
                  {it.icon}
                </span>
                <h3 className="text-lg leading-snug font-semibold">{it.title}</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-foreground/70">{it.problem}</p>
              <p className="mt-2 text-sm leading-relaxed">
                <span className="font-semibold">Advice: </span>
                <span className="text-foreground/85">{it.advice}</span>
              </p>
              {l && (
                <Link href={l.href} className="mt-auto pt-3 text-xs font-medium text-accent-2 hover:underline">
                  Lesson {l.week}: {l.title}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
