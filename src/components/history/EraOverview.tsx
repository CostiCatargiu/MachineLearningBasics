import type { CSSProperties } from "react";
import { eras, tracks } from "@/content/history";
import { eraEvents } from "./data";
import { TopicBar } from "./TopicBar";

const cols = "lg:grid-cols-[15rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)_12rem]";
const head = ["Era", "What changed", "Key idea", "Dominant method", "Milestones by topic"];

export function EraOverview() {
  return (
    <section aria-labelledby="eras-at-a-glance" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Five eras</p>
          <h2 id="eras-at-a-glance" className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
            The eras at a glance
          </h2>
        </div>
        <p className="text-sm text-foreground/55">Select an era to jump to its story.</p>
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-panel/40">
        <div className={`hidden gap-5 border-b border-border bg-soft px-5 py-2.5 text-[11px] font-semibold tracking-wider text-foreground/55 uppercase lg:grid ${cols}`} aria-hidden>
          {head.map((h) => (
            <span key={h}>{h}</span>
          ))}
        </div>
        <ol className="divide-y divide-border">
          {eras.map((era, i) => {
            const n = eraEvents(era.id).length;
            return (
              <li key={era.id}>
                <a
                  href={`#era-${era.id}`}
                  className={`group relative grid gap-x-5 gap-y-2 py-4 pr-4 pl-6 transition hover:bg-panel/80 sm:pr-5 lg:items-start ${cols}`}
                >
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: era.color }} aria-hidden />
                  <span className="flex min-w-0 items-start gap-3">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg font-mono font-bold text-foreground dark:text-(--era)"
                      style={{ background: `${era.color}33`, "--era": era.color } as CSSProperties}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block leading-snug font-semibold group-hover:text-accent-2">{era.title}</span>
                      <span className="block text-xs text-foreground/55">{era.years}</span>
                    </span>
                  </span>
                  <Cell label="What changed" text={era.changed} />
                  <Cell label="Key idea" text={era.keyIdea} strong />
                  <Cell label="Dominant method" text={era.method} />
                  <span className="min-w-0 lg:pt-1">
                    <span className="mb-1.5 flex items-baseline justify-between text-xs text-foreground/55">
                      <span className="lg:hidden">Milestones by topic</span>
                      <span className="ml-auto">
                        <span className="font-semibold text-foreground">{n}</span> milestones
                      </span>
                    </span>
                    <TopicBar eraId={era.id} />
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/60" aria-label="Topic colours">
        {tracks.map((t) => (
          <li key={t.id} className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full" style={{ background: t.color }} aria-hidden />
            {t.label}
          </li>
        ))}
        <li className="text-foreground/45">A milestone with two topics counts in both.</li>
      </ul>
    </section>
  );
}

function Cell({ label, text, strong = false }: { label: string; text?: string; strong?: boolean }) {
  if (!text) return <span />;
  return (
    <span className="min-w-0 text-sm leading-snug">
      <span className="mr-1 text-xs font-semibold text-foreground/45 lg:hidden">{label}:</span>
      <span className={strong ? "font-medium text-foreground/90" : "text-foreground/70"}>{text}</span>
    </span>
  );
}
