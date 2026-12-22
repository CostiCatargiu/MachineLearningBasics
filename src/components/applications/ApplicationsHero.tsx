import { lessonLink } from "@/components/overview/data";
import { industries, techs, useCases } from "./data";
import { TechIndustryMap } from "./TechIndustryMap";

export const appSections = [
  { id: "matrix", label: "Industry by technology" },
  { id: "use-cases", label: "Use cases" },
  { id: "problem-to-model", label: "From problem to model" },
  { id: "hard-parts", label: "What makes it hard" },
];

const familyOrder = ["Classic ML", "Deep learning", "Computer vision", "Transformers", "LLMs"];
const families = familyOrder.map((name) => ({ name, items: techs.filter((t) => t.family === name) }));

export function ApplicationsHero() {
  const live = useCases.filter((u) => u.realtime).length;
  const lessonCount = new Set(useCases.flatMap((u) => u.lessons).filter((s) => lessonLink(s))).size;
  const stats = [
    { value: useCases.length, label: "use cases", sub: "each with its input, output and lesson" },
    { value: industries.length, label: "industries", sub: "each with its own group of cards" },
    { value: live, label: "decide in real time", sub: `${useCases.length - live} run offline or in batches` },
    { value: lessonCount, label: "lessons behind them", sub: "each use case links to the ideas it needs" },
  ];

  return (
    <section className="relative" aria-labelledby="apps-title">
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_75%_10%,var(--glow-1),transparent),radial-gradient(40rem_25rem_at_0%_50%,var(--glow-2),transparent)]"
        aria-hidden
      />
      <div className="mx-auto grid max-w-[1600px] items-center gap-10 px-5 pt-10 pb-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:pt-12">
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Applications</p>
          <h1 id="apps-title" className="mt-3 text-4xl leading-[1.05] font-bold tracking-tight sm:text-5xl xl:text-6xl">
            AI in the <span className="gradient-text">real world</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground/75 md:text-xl">
            Where computer vision, deep learning, transformers and language models do real work today, what goes in, what comes out, and
            which lesson explains it.
          </p>

          <ul className="mt-7 grid max-w-xl gap-2 sm:grid-cols-2">
            {families.map((f) => (
              <li
                key={f.name}
                className={`min-w-0 rounded-xl border border-border bg-panel/60 px-3 py-2 ${f.items.length > 1 ? "sm:col-span-2" : ""}`}
              >
                {f.items.length > 1 && <p className="mb-1 text-[11px] font-semibold tracking-wider text-foreground/50 uppercase">{f.name}</p>}
                <div className={f.items.length > 1 ? "grid gap-x-4 gap-y-1.5 sm:grid-cols-3" : ""}>
                  {f.items.map((t) => (
                    <div key={t.id} className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: t.color }} aria-hidden />
                      <span className="min-w-0 text-sm leading-snug">
                        <span className="font-semibold">{t.label}</span>
                        <span className="block text-xs text-foreground/60">{t.text}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>

          <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2 text-sm">
            {appSections.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="rounded-full border border-border bg-panel/60 px-3 py-1 text-foreground/75 hover:bg-soft-strong hover:text-foreground">
                {s.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="mx-auto w-full max-w-[620px] min-w-0 rounded-2xl border border-border bg-panel/50 p-3 sm:p-5">
          <TechIndustryMap />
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
