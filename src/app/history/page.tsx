import type { Metadata } from "next";
import Link from "next/link";
import { HistoryTimeline } from "@/components/HistoryTimeline";
import { historyStats } from "@/components/history/data";
import { EraOverview } from "@/components/history/EraOverview";
import { IdeaToProduct } from "@/components/history/IdeaToProduct";

export const metadata: Metadata = {
  title: "History of AI",
  description: "From the first model of a neuron in 1943 to large language models: the main ideas, setbacks and breakthroughs of artificial intelligence.",
};

const approaches = [
  {
    title: "Rules written by people",
    when: "1950s to 1980s",
    text: "Programmers and experts write the knowledge as logic and if-then rules. It works in narrow areas and breaks when the world doesn't follow the rules.",
    icon: "📜",
  },
  {
    title: "Learning from data, with handcrafted features",
    when: "1990s to 2000s",
    text: "Models learn their parameters from examples, but people still design the features, such as edges or word counts, that the model sees.",
    icon: "🧮",
  },
  {
    title: "Deep learning: features learned too",
    when: "2010s to today",
    text: "Deep networks learn the features themselves from raw pixels or text. With enough data and compute, this beats hand design in vision, speech and language.",
    icon: "🧠",
  },
];

export default function HistoryPage() {
  const s = historyStats();
  const stats = [
    { value: s.milestones, label: "milestones" },
    { value: s.years, label: `years, ${s.first} to ${s.last}` },
    { value: s.eras, label: "eras" },
    { value: s.lessons, label: "lessons explain them" },
  ];

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-14 sm:px-8">
      <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] xl:gap-14">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">History of AI</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">
            How we got <span className="gradient-text">here</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-foreground/70">
            Artificial intelligence is older than most people think. The first model of a neuron is from 1943. Since then the field
            has gone through bold promises, two long winters, and a breakthrough in 2012 that led to today&apos;s image recognition
            and chatbots.
          </p>
          <p className="mt-3 max-w-2xl text-foreground/55">
            Start with the turning points and the five eras at a glance, then read the full story era by era. Filter by topic to follow
            one thread, such as computer vision or language, or show only the turning points.
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          {stats.map((st) => (
            <div key={st.label} className="rounded-2xl border border-border bg-panel/60 px-5 py-4">
              <dd className="text-3xl font-bold tracking-tight">{st.value}</dd>
              <dt className="mt-0.5 text-sm text-foreground/55">{st.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="three-approaches" className="mt-14 rounded-2xl border border-border bg-panel/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="three-approaches" className="text-lg font-semibold">
            Three ways to build AI
          </h2>
          <p className="text-sm text-foreground/55">Each approach kept the useful parts of the one before.</p>
        </div>
        <ol className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
          {approaches.map((a, i) => (
            <li key={a.title} className="contents">
              {i > 0 && (
                <span className="grid place-items-center text-foreground/30" aria-hidden>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 rotate-90 md:rotate-0" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              )}
              <div className="rounded-xl border border-border bg-panel/70 p-5">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent/25 to-accent-2/15 text-xl" aria-hidden>
                    {a.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground/45">
                      Step {i + 1} · {a.when}
                    </p>
                    <h3 className="leading-snug font-semibold">{a.title}</h3>
                  </div>
                </div>
                <p className="mt-3 text-sm text-foreground/65">{a.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-14">
        <HistoryTimeline overview={<EraOverview />} />
      </div>

      <IdeaToProduct />

      <div className="mt-20 rounded-2xl border border-border bg-gradient-to-br from-accent/15 to-accent-2/10 p-8 text-center">
        <h2 className="text-2xl font-bold">The story continues</h2>
        <p className="mx-auto mt-2 max-w-xl text-foreground/70">
          Every idea on this page, from the perceptron to attention, is explained step by step in the course, with demos you can
          play with and code you can run.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/lessons/what-is-ml"
            className="rounded-xl bg-gradient-to-r from-accent to-accent-2 px-6 py-3 font-semibold text-white shadow-lg shadow-accent/30 hover:brightness-110"
          >
            Start lesson 1 →
          </Link>
          <Link href="/lessons" className="rounded-xl border border-border bg-panel/60 px-6 py-3 font-semibold hover:bg-panel">
            Browse all lessons
          </Link>
        </div>
      </div>
    </div>
  );
}
