import Link from "next/link";
import type { HistoryEvent } from "@/content/history";
import { SectionHeading } from "@/components/home/SectionHeading";
import { COLORS, eventById, foundingIds, lessonLink } from "./data";
import { eraSpans, setbacks } from "./dataTop";

const winterStripes = `repeating-linear-gradient(135deg, ${COLORS.slate}33 0 6px, transparent 6px 12px)`;

export function HowItStarted() {
  const spans = eraSpans();
  const founding = new Set(foundingIds);
  const falls = setbacks();
  const firstYear = eventById(foundingIds[0]).year;

  return (
    <section id="started" aria-labelledby="how-it-started" className="mx-auto max-w-[1600px] scroll-mt-32 px-5 pt-14 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow={`${firstYear} to today, in five eras`}
          id="how-it-started"
          title="How it started"
          text="A model of a neuron, a question, a name for the field and a machine that learned. Then two winters, until backpropagation and more data made deeper networks work."
        />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="flex items-center gap-2 text-foreground/60">
            <span className="h-3 w-5 rounded-sm border border-border" style={{ background: winterStripes }} aria-hidden />
            Setback: funding and interest fell
          </span>
          <Link href="/history" className="font-semibold text-accent-2 hover:underline">
            Read the full history →
          </Link>
        </div>
      </div>

      <ol className="mt-8 grid gap-x-3 gap-y-6 md:grid-cols-2 xl:grid-cols-[1.9fr_1.4fr_1fr_1fr_1fr] xl:gap-y-0">
        {spans.map((era, i) => {
          const isWinter = era.id === "winters";
          const cards = era.events.filter((e) => founding.has(e.id) || e.setback);
          const highlights = era.events.filter((e) => e.highlight && !founding.has(e.id));
          return (
            <li key={era.id} className="flex min-w-0 flex-col" aria-labelledby={`era-${era.id}`}>
              <div
                className={`relative overflow-hidden border border-border px-4 pt-3 pb-3 xl:min-h-[8.25rem] ${i === 0 ? "xl:rounded-l-2xl" : ""} ${i === spans.length - 1 ? "xl:rounded-r-2xl" : ""} rounded-2xl xl:rounded-none`}
                style={{ background: isWinter ? `${winterStripes}, ${era.color}14` : `${era.color}1f` }}
              >
                <span className="absolute inset-x-0 top-0 h-1" style={{ background: era.color }} aria-hidden />
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono text-xs font-bold" style={{ color: era.color }}>
                      {i + 1}
                    </span>
                    <h3 id={`era-${era.id}`} className="font-semibold">
                      {era.shortTitle ?? era.title}
                    </h3>
                  </span>
                  <span className="shrink-0 text-xs text-foreground/55 tabular-nums">
                    {era.start} to {i === spans.length - 1 ? "today" : era.end}
                  </span>
                </div>
                {era.keyIdea && <p className="mt-1 text-xs leading-snug text-foreground/65">{era.keyIdea}</p>}
              </div>

              <div className="mt-3 flex flex-1 flex-col gap-2 xl:px-1.5">
                {cards.length > 0 && (
                  <ul className={`grid gap-2 ${era.id === "birth" ? "sm:grid-cols-2" : ""}`}>
                    {cards.map((e) => (e.setback ? <SetbackCard key={e.id} e={e} /> : <FoundingCard key={e.id} e={e} color={era.color} />))}
                  </ul>
                )}
                {highlights.length > 0 && (
                  <>
                    <p className="text-sm leading-snug text-foreground/60">{era.summary}</p>
                    <ul className="grid gap-1.5">
                      {highlights.map((e) => (
                        <li key={e.id}>
                          <Link
                            href={`/history#${e.id}`}
                            title={e.text}
                            className="flex items-baseline gap-2 rounded-lg border border-border/70 bg-panel/50 px-3 py-2 text-sm hover:bg-panel"
                          >
                            <span className="font-semibold tabular-nums" style={{ color: era.color }}>
                              {e.year}
                            </span>
                            <span className="font-medium">{e.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-auto pt-1 text-xs text-foreground/50">
                      {era.events.length} milestones in this era.{" "}
                      <a href="#threads" className="text-accent-2 hover:underline">
                        See them by topic
                      </a>
                    </p>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 text-sm text-foreground/55">
        {falls.length} setbacks, in {falls.map((e) => e.year).join(", ")}. The last one, the second AI winter, lasted until the early 1990s.
      </p>
    </section>
  );
}

function FoundingCard({ e, color }: { e: HistoryEvent; color: string }) {
  const l = lessonLink(e.lesson);
  return (
    <li className="relative flex flex-col overflow-hidden rounded-xl border border-border bg-panel/70 p-3.5" title={e.text}>
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} aria-hidden />
      <p className="flex items-baseline gap-2">
        <span className="text-xl font-bold tracking-tight tabular-nums" style={{ color }}>
          {e.year}
        </span>
        {e.highlight && <span className="rounded-full bg-soft-strong px-2 py-0.5 text-[10px] font-semibold tracking-wide text-foreground/70 uppercase">Key</span>}
      </p>
      <h4 className="mt-1 text-sm leading-snug font-semibold">{e.title}</h4>
      {e.people && <p className="mt-0.5 text-xs text-foreground/50">{e.people}</p>}
      <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-2 text-xs">
        <Link href={`/history#${e.id}`} className="font-medium text-foreground/70 hover:text-foreground hover:underline">
          The story<span className="sr-only"> of {e.title}</span>
        </Link>
        {l && (
          <Link href={l.href} className="font-medium text-accent-2 hover:underline">
            Lesson {l.week}
            <span className="sr-only">: {l.title}</span>
          </Link>
        )}
      </div>
    </li>
  );
}

function SetbackCard({ e }: { e: HistoryEvent }) {
  return (
    <li className="sm:col-span-full">
      <Link
        href={`/history#${e.id}`}
        title={e.text}
        className="flex items-center gap-3 rounded-xl border border-dashed border-foreground/25 px-3.5 py-2.5 text-sm hover:bg-soft"
        style={{ background: winterStripes }}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-foreground/60" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
          <path d="M2 4l5 5 2.5-2.5L14 11M14 11V7.5M14 11h-3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-bold text-foreground/70 tabular-nums">{e.year}</span>
        <span className="min-w-0 font-medium">{e.title}</span>
        <span className="ml-auto shrink-0 rounded-full border border-border bg-panel/80 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-foreground/60 uppercase">
          Setback
        </span>
      </Link>
    </li>
  );
}
