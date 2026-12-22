import Link from "next/link";
import { eras, events } from "@/content/history";
import { lessons } from "@/content/lessons";
import { keyNumbers } from "./data";
import { NestedFields } from "./NestedFields";

export function OverviewHero() {
  const stats = keyNumbers();
  const milestones = events.length;
  return (
    <section className="relative" aria-labelledby="overview-title">
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_75%_10%,var(--glow-1),transparent),radial-gradient(40rem_25rem_at_0%_50%,var(--glow-2),transparent)]"
        aria-hidden
      />
      <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 pt-10 pb-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">AI at a glance</p>
          <h1 id="overview-title" className="mt-3 text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl xl:text-6xl">
            Eighty years of AI, <span className="gradient-text">on one page</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground/75 md:text-xl">
            How a 1943 model of a neuron led to networks that see, find objects and write. The big ideas, the turning points and
            the tools people use today.
          </p>

          <aside aria-label="AI in one sentence" className="relative mt-7 max-w-xl overflow-hidden rounded-2xl border border-border bg-panel/70 p-5 pl-6">
            <span className="absolute inset-y-0 left-0 w-1 bg-linear-to-b from-accent to-accent-2" aria-hidden />
            <p className="text-xs font-semibold tracking-wider text-foreground/55 uppercase">AI in one sentence</p>
            <p className="mt-2 text-lg leading-snug font-medium">
              Most AI today is a function with millions or billions of adjustable numbers, tuned on examples until its outputs match
              the answers we want.
            </p>
            <p className="mt-2 text-sm text-foreground/60">
              Everything else on this page, from the perceptron to ChatGPT, is a better way to choose that function, find the
              examples or tune the numbers.
            </p>
          </aside>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-foreground/60">
            <span>
              <span className="font-semibold text-foreground">{milestones}</span> milestones
            </span>
            <span>
              <span className="font-semibold text-foreground">{eras.length}</span> eras
            </span>
            <span>
              <span className="font-semibold text-foreground">{lessons.length}</span> lessons behind it
            </span>
            <Link href="/history" className="font-semibold text-accent-2 hover:underline">
              Full history →
            </Link>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[600px] min-w-0 lg:max-w-[680px]">
          <NestedFields />
        </div>
      </div>
      <div className="border-y border-border/60 bg-panel/40">
        <dl className="mx-auto grid max-w-[1600px] grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`flex min-w-0 flex-col py-5 lg:px-6 ${i > 0 ? "lg:border-l lg:border-border/60" : ""} ${i % 2 === 1 ? "pl-4 lg:pl-6" : ""}`}>
              <dt className="order-2 text-sm font-semibold">{s.label}</dt>
              <dd className="order-1 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
                <span className="gradient-text">{s.value}</span>
              </dd>
              <dd className="order-3 text-xs text-foreground/55">{s.sub}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
