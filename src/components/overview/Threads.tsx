import type React from "react";
import Link from "next/link";
import { SectionHeading } from "@/components/home/SectionHeading";
import { COLORS, eventById, lessonLink, threads } from "./data";
import { eraSpans, threadShift } from "./dataTop";

/** The time axis is stretched after 1990, where most milestones are. */
const segments: [number, number, number, number][] = [
  [1940, 1990, 0, 28],
  [1990, 2010, 28, 48],
  [2010, 2026, 48, 100],
];
const END_YEAR = segments[segments.length - 1][1];

function pos(year: number) {
  for (const [y0, y1, p0, p1] of segments) {
    if (year <= y1) return p0 + ((year - y0) / (y1 - y0)) * (p1 - p0);
  }
  return 100;
}

const ticks = [1940, 1960, 1980, 1990, 2000, 2010, 2015, 2020, 2025];

/** Rough label width in pixels on the narrowest wide-screen track, to choose above or below without overlap. */
const TRACK_PX = 820;
const textPx = (s: string, big: boolean) => s.length * (big ? 7.6 : 6.6) + 10;

/** Offset of the dot from the left edge of a label that starts at its dot. */
const START_INSET = 10;

/** Places each label above or below its lane, centred on its dot, or starting at the dot when both sides are taken. */
function layout(stops: { year: number; short: string; big: boolean }[]) {
  const lastRight = { up: -Infinity, down: -Infinity };
  return stops.map((s, i) => {
    const x = (pos(s.year) / 100) * TRACK_PX;
    const w = textPx(s.short, s.big);
    const preferred: "up" | "down" = i % 2 === 0 ? "up" : "down";
    const other = preferred === "up" ? "down" : "up";
    const options: { side: "up" | "down"; start: boolean; left: number }[] = [
      { side: preferred, start: false, left: x - w / 2 },
      { side: other, start: false, left: x - w / 2 },
      { side: preferred, start: true, left: x - START_INSET },
      { side: other, start: true, left: x - START_INSET },
    ];
    const pick = options.find((o) => o.left > lastRight[o.side]) ?? options[0];
    lastRight[pick.side] = pick.left + w + 6;
    return pick;
  });
}

const winterStripes = `repeating-linear-gradient(135deg, ${COLORS.slate}1f 0 6px, transparent 6px 12px)`;

export function Threads() {
  const bands = eraSpans().map((era, i) => ({ ...era, start: i === 0 ? segments[0][0] : era.start, end: era.id === "llm" ? END_YEAR : era.end }));
  const keyCount = threads.reduce((n, t) => n + t.stops.filter((s) => eventById(s.id).highlight).length, 0);
  const stopCount = threads.reduce((n, t) => n + t.stops.length, 0);

  return (
    <section id="threads" aria-labelledby="five-threads" className="mx-auto max-w-[1600px] scroll-mt-32 px-5 pt-20 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Milestones by topic"
          id="five-threads"
          title="Five threads, one story"
          text="Machine learning, computer vision, CNNs, transformers and language models grew side by side, with the tools underneath. Point at a milestone to read what happened, or open its story."
        />
        <p className="text-sm text-foreground/55">
          <span className="font-semibold text-foreground">{stopCount}</span> milestones,{" "}
          <span className="font-semibold text-foreground">{keyCount}</span> of them turning points
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-panel/40 p-4 sm:p-6">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-foreground/65 xl:mb-4" aria-label="Legend">
          <li className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-foreground/70 bg-foreground/25" aria-hidden />
            Turning point
          </li>
          <li className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-foreground/60" aria-hidden />
            Milestone
          </li>
          <li className="flex items-center gap-2">
            <span className="text-foreground/50">lesson 6</span>
            Lesson that explains it
          </li>
          <li className="hidden items-center gap-2 xl:flex">
            <span className="flex h-3.5 overflow-hidden rounded-sm" aria-hidden>
              {bands.map((b) => (
                <span key={b.id} className="w-3" style={{ background: `${b.color}40` }} />
              ))}
            </span>
            Shading shows the five eras
          </li>
          <li className="hidden items-center gap-2 xl:flex">The time axis is stretched after 1990, where most milestones are.</li>
        </ul>

        <div className="hidden xl:grid xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-8" aria-hidden>
          <div />
          <div className="relative mx-14 h-12">
            {bands.map((b) => (
              <div
                key={b.id}
                className="absolute top-0 h-5 overflow-hidden rounded-md px-2 text-[11px] leading-5 font-semibold whitespace-nowrap"
                style={{ left: `${pos(b.start)}%`, width: `calc(${pos(b.end) - pos(b.start)}% - 3px)`, background: `${b.color}26`, color: b.color }}
              >
                {b.shortTitle ?? b.title}
              </div>
            ))}
            {ticks.map((t) => (
              <span key={t} className="absolute top-7 -translate-x-1/2 text-[11px] text-foreground/50 tabular-nums" style={{ left: `${pos(t)}%` }}>
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 right-14 left-[20.5rem] hidden xl:block" aria-hidden>
            {bands.map((b, i) => (
              <div
                key={b.id}
                className={`absolute inset-y-0 ${i % 2 === 0 ? "opacity-100" : "opacity-70"}`}
                style={{
                  left: `${pos(b.start)}%`,
                  width: `calc(${pos(b.end) - pos(b.start)}% - 3px)`,
                  background: b.id === "winters" ? `${winterStripes}, ${b.color}0d` : `linear-gradient(180deg, ${b.color}14, ${b.color}08)`,
                }}
              />
            ))}
          </div>

          <ol className="relative grid gap-6 xl:gap-0">
            {threads.map((t) => {
              const stops = t.stops.map((s) => {
                const event = eventById(s.id);
                return { ...s, event, year: event.year, big: !!event.highlight };
              });
              const sides = layout(stops);
              const shift = threadShift[t.id];
              return (
                <li key={t.id} className="xl:grid xl:grid-cols-[15rem_minmax(0,1fr)] xl:items-center xl:gap-8 xl:border-t xl:border-border/50">
                  <div className="xl:py-3">
                    <h3 className="flex items-center gap-2 font-semibold">
                      <span className="h-3 w-3 rounded-full" style={{ background: t.color, boxShadow: `0 0 10px ${t.color}` }} aria-hidden />
                      {t.label}
                    </h3>
                    <p className="mt-1 text-sm leading-snug text-foreground/60">{t.summary}</p>
                    {shift && (
                      <p className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2 gap-y-0.5 rounded-lg bg-soft px-2.5 py-1.5 text-xs leading-snug">
                        <span className="sr-only">What changed: </span>
                        <span className="font-semibold text-foreground/45">From</span>
                        <span className="text-foreground/55">{shift.before}</span>
                        <span className="font-semibold" style={{ color: t.color }}>
                          to
                        </span>
                        <span className="font-semibold" style={{ color: t.color }}>
                          {shift.after}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="relative mt-3 xl:mx-14 xl:mt-0 xl:h-[136px]">
                    <span
                      className="absolute top-1 bottom-1 left-[4px] w-px xl:top-1/2 xl:right-0 xl:bottom-auto xl:left-0 xl:h-[2px] xl:w-auto"
                      style={{ background: `linear-gradient(90deg, ${t.color}22, ${t.color})` }}
                      aria-hidden
                    />
                    <ol className="grid gap-1.5 sm:grid-cols-2 xl:block">
                      {stops.map((s, i) => {
                        const l = lessonLink(s.event.lesson);
                        const up = sides[i].side === "up";
                        const atStart = sides[i].start;
                        const x = pos(s.year);
                        const tipId = `tip-${t.id}-${s.id}`;
                        const tipAlign = atStart || x < 12 ? "xl:left-0" : x > 88 ? "xl:right-0" : "xl:left-1/2 xl:-translate-x-1/2";
                        return (
                          <li
                            key={s.id}
                            className={`group/stop relative pl-5 text-sm hover:z-20 focus-within:z-20 xl:absolute xl:w-max xl:pl-0 ${
                              atStart ? "xl:left-[calc(var(--x)-10px)] xl:text-left" : "xl:left-(--x) xl:-translate-x-1/2 xl:text-center"
                            } ${s.big ? "xl:text-[13px]" : "xl:text-xs"} ${
                              up ? (s.big ? "xl:bottom-[calc(50%+13px)]" : "xl:bottom-[calc(50%+11px)]") : s.big ? "xl:top-[calc(50%+13px)]" : "xl:top-[calc(50%+11px)]"
                            }`}
                            style={{ "--x": `${x}%` } as React.CSSProperties}
                          >
                            <span
                              className={`absolute top-1.5 left-0 rounded-full xl:-translate-x-1/2 ${atStart ? "xl:left-[10px]" : "xl:left-1/2"} ${
                                s.big
                                  ? `h-3 w-3 border-2 xl:h-[18px] xl:w-[18px] ${up ? "xl:top-auto xl:-bottom-[22px]" : "xl:-top-[22px]"}`
                                  : `h-2.5 w-2.5 xl:h-3 xl:w-3 ${up ? "xl:top-auto xl:-bottom-[16.5px]" : "xl:-top-[16.5px]"}`
                              }`}
                              style={
                                s.big
                                  ? { background: `${t.color}55`, borderColor: t.color, boxShadow: `0 0 14px ${t.color}` }
                                  : { background: t.color, boxShadow: `0 0 8px ${t.color}` }
                              }
                              aria-hidden
                            />
                            <span className={`flex flex-wrap items-baseline gap-x-2 xl:flex-col ${atStart ? "xl:items-start" : "xl:items-center"} ${up ? "" : "xl:flex-col-reverse"}`}>
                              <span className={`flex items-baseline gap-2 xl:flex-col xl:gap-0 ${atStart ? "xl:items-start" : "xl:items-center"}`}>
                                <span className="font-semibold tabular-nums" style={{ color: t.color }}>
                                  {s.year}
                                </span>
                                <Link href={`/history#${s.id}`} className={`hover:underline ${s.big ? "font-bold" : "font-medium"}`} aria-describedby={tipId}>
                                  {s.short}
                                </Link>
                              </span>
                              {l && (
                                <Link href={l.href} className="text-xs text-foreground/50 hover:text-accent-2 hover:underline xl:text-[11px]">
                                  lesson {l.week}
                                  <span className="sr-only">: {l.title}</span>
                                </Link>
                              )}
                            </span>
                            <span
                              id={tipId}
                              role="tooltip"
                              className={`pointer-events-none absolute z-30 hidden w-72 rounded-xl border border-border bg-panel p-3 text-left text-xs leading-snug font-normal text-foreground/80 shadow-xl shadow-black/30 xl:group-focus-within/stop:block xl:group-hover/stop:block ${tipAlign} ${
                                up ? "bottom-full mb-2" : "top-full mt-2"
                              }`}
                            >
                              <span className="mb-1 block text-[13px] font-semibold text-foreground">
                                <span className="tabular-nums" style={{ color: t.color }}>
                                  {s.year}
                                </span>{" "}
                                {s.event.title}
                              </span>
                              {s.event.text}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
