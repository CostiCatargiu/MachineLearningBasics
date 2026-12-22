import type { CSSProperties } from "react";
import type { Era, HistoryEvent, Track } from "@/content/history";
import { eraEvents, groupByYear } from "./data";
import { EventCard } from "./EventCard";
import { TopicBar } from "./TopicBar";

type Props = {
  era: Era;
  index: number;
  total: number;
  visible: HistoryEvent[];
  active: Track | "all";
  flash: string | null;
};

export function EraSection({ era, index, total, visible, active, flash }: Props) {
  const all = eraEvents(era.id);
  const setbacks = all.filter((e) => e.setback).length;
  const linked = all.filter((e) => e.lesson).length;
  const groups = groupByYear(visible);

  return (
    <section id={`era-${era.id}`} data-era={era.id} className="grid scroll-mt-48 gap-6 lg:scroll-mt-52 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)] xl:gap-10">
      <header className="lg:sticky lg:top-52 lg:self-start">
        <div className="overflow-hidden rounded-2xl border border-border bg-panel/70">
          <div className="h-1.5" style={{ background: era.color }} />
          <div className="p-6">
            <div className="flex items-center gap-3">
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl font-mono text-lg font-bold text-foreground dark:text-(--era)"
                style={{ background: `${era.color}33`, "--era": era.color } as CSSProperties}
              >
                {index + 1}
              </span>
              <div className="text-xs font-semibold tracking-wider uppercase">
                <p className="text-foreground/45">
                  Era {index + 1} of {total}
                </p>
                <p className="text-foreground/75 dark:text-(--era)" style={{ "--era": era.color } as CSSProperties}>
                  {era.years}
                </p>
              </div>
            </div>
            <h2 className="mt-4 text-2xl leading-tight font-bold tracking-tight">{era.title}</h2>
            <p className="mt-2 text-sm text-foreground/65">{era.summary}</p>

            {era.keyIdea && (
              <div className="mt-4 rounded-xl border-l-4 bg-soft px-4 py-3" style={{ borderColor: era.color }}>
                <p className="text-[11px] font-semibold tracking-wider text-foreground/45 uppercase">Key idea</p>
                <p className="mt-0.5 text-sm font-medium">{era.keyIdea}</p>
              </div>
            )}

            {era.method && (
              <div className="mt-3 px-1">
                <p className="text-[11px] font-semibold tracking-wider text-foreground/45 uppercase">Dominant method</p>
                <p className="mt-0.5 text-sm text-foreground/80">{era.method}</p>
              </div>
            )}

            <div className="mt-4 border-t border-border pt-4">
              <p className="flex flex-wrap gap-x-3 text-xs text-foreground/55">
                <span>
                  <span className="font-semibold text-foreground">{all.length}</span> milestones
                </span>
                <span>
                  <span className="font-semibold text-foreground">{linked}</span> in a lesson
                </span>
                {setbacks > 0 && (
                  <span>
                    <span className="font-semibold text-foreground">{setbacks}</span> {setbacks === 1 ? "setback" : "setbacks"}
                  </span>
                )}
              </p>
              <div className="mt-3 hidden sm:block">
                <TopicBar eraId={era.id} legend dimOthers={active} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <ol className="relative space-y-8 pl-9 sm:pl-12">
        <span
          className="absolute top-3 bottom-3 left-[11px] w-0.5 rounded-full sm:left-[15px]"
          style={{ background: `linear-gradient(${era.color}99, ${era.color}22)` }}
          aria-hidden
        />
        {groups.map((g) => (
          <li key={g.year} className="relative">
            <div className="relative flex items-center gap-3">
              <span
                className="absolute -left-9 grid h-6 w-6 place-items-center rounded-full border-2 bg-background sm:-left-12 sm:h-8 sm:w-8"
                style={{ borderColor: era.color }}
                aria-hidden
              >
                <span className="h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5" style={{ background: era.color }} />
              </span>
              <h3 className="font-mono text-xl font-bold tracking-tight sm:text-2xl">{g.year}</h3>
              {g.events.length > 1 && <span className="text-xs text-foreground/45">{g.events.length} milestones</span>}
            </div>
            <div className="mt-3 space-y-3">
              {g.events.map((e) => (
                <EventCard key={e.id} event={e} flashing={flash === e.id} />
              ))}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
