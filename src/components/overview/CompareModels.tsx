import Link from "next/link";
import { SectionHeading } from "@/components/home/SectionHeading";
import { lessonLink } from "./data";
import { families, taskChoices, type Family } from "./dataBottom";

const rows: { key: keyof Family; label: string }[] = [
  { key: "input", label: "Goes in" },
  { key: "output", label: "Comes out" },
  { key: "idea", label: "Key idea" },
  { key: "uses", label: "Typical uses" },
  { key: "strengths", label: "Strengths" },
  { key: "limits", label: "Limits" },
];

function LessonLinks({ slugs, className = "" }: { slugs: string[]; className?: string }) {
  const links = slugs.map((s) => lessonLink(s)).filter((l) => l !== undefined);
  if (links.length === 0)
    return (
      <Link href="/history" className={`text-xs text-foreground/55 hover:text-accent-2 hover:underline ${className}`}>
        No lesson yet. See the history.
      </Link>
    );
  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {links.map((l) => (
        <Link key={l.href} href={l.href} className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-medium text-accent-2 hover:bg-soft-strong hover:underline">
          Lesson {l.week}
          <span className="sr-only">: {l.title}</span>
        </Link>
      ))}
    </span>
  );
}

function FamilyCard({ f }: { f: Family }) {
  return (
    <li className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/60 p-4" style={{ borderTop: `3px solid ${f.color}` }}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-lg leading-tight font-bold" style={{ color: f.color }}>
            {f.short}
          </h4>
          <p className="text-xs text-foreground/60">{f.name}</p>
        </div>
        <span className="shrink-0 rounded-md bg-soft px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground/75">{f.year}</span>
      </div>
      <dl className="mt-3 grid gap-2 text-sm">
        {rows.map((r) => (
          <div key={r.key}>
            <dt className="text-[11px] font-semibold tracking-wider text-foreground/50 uppercase">{r.label}</dt>
            <dd className="leading-snug text-foreground/80">{String(f[r.key])}</dd>
          </div>
        ))}
        <div>
          <dt className="text-[11px] font-semibold tracking-wider text-foreground/50 uppercase">First famous example</dt>
          <dd className="leading-snug text-foreground/80">
            {f.first}, {f.year}
          </dd>
        </div>
      </dl>
      <LessonLinks slugs={f.lessons} className="mt-auto pt-3" />
    </li>
  );
}

function DecisionDiagram() {
  return (
    <div className="rounded-2xl border border-border bg-panel/50 p-4 sm:p-6">
      <h3 id="which-model" className="scroll-mt-32 text-lg font-semibold">
        Which one for which task
      </h3>
      <p className="mt-1 text-sm text-foreground/65">Start from the data you have and the answer you want. These are common first choices, not strict rules.</p>
      <ol className="relative mt-5 grid gap-3" aria-labelledby="which-model">
        {taskChoices.map((t) => (
          <li key={t.task} className="grid items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <div className="rounded-xl border border-border bg-inset px-4 py-2.5">
              <p className="font-semibold">{t.task}</p>
              <p className="text-xs text-foreground/60">{t.example}</p>
            </div>
            <svg viewBox="0 0 48 16" className="mx-auto h-4 w-12 rotate-90 text-foreground/40 sm:rotate-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M2 8h42M36 2l8 6-8 6" />
            </svg>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5" style={{ borderColor: `${t.color}88`, background: `${t.color}14` }}>
              <span className="font-semibold" style={{ color: t.color }}>
                {t.pick}
              </span>
              <LessonLinks slugs={t.lessons} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function CompareModels() {
  const nets = families.filter((f) => f.group === "Networks");
  const dets = families.filter((f) => f.group === "Detectors");
  return (
    <section id="compare" aria-labelledby="compare-title" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <SectionHeading
        eyebrow="Model families"
        id="compare-title"
        title="The main model families side by side"
        text="Each family was built for a kind of data. What goes in, what comes out, the one idea that makes it work, and where it struggles."
      />
      <h3 className="mt-8 text-sm font-semibold tracking-wider text-foreground/55 uppercase">Networks</h3>
      <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {nets.map((f) => (
          <FamilyCard key={f.id} f={f} />
        ))}
      </ul>
      <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2.2fr)]">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold tracking-wider text-foreground/55 uppercase">Object detectors</h3>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dets.map((f) => (
              <FamilyCard key={f.id} f={f} />
            ))}
          </ul>
        </div>
        <div className="min-w-0 xl:pt-8">
          <DecisionDiagram />
        </div>
      </div>
    </section>
  );
}
