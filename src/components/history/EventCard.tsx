import Link from "next/link";
import type { HistoryEvent } from "@/content/history";
import { lessonBySlug } from "./data";
import { TrackPill } from "./TrackPill";

export function EventCard({ event: e, flashing }: { event: HistoryEvent; flashing: boolean }) {
  const lesson = lessonBySlug(e.lesson);
  return (
    <article
      id={e.id}
      className={`scroll-mt-56 overflow-hidden rounded-2xl border transition-[box-shadow,border-color,background-color] duration-500 ${
        flashing
          ? "border-accent bg-accent/10 ring-4 ring-accent/30"
          : e.setback
            ? "border-dashed border-border bg-soft"
            : "border-border bg-panel/70 hover:border-foreground/20"
      }`}
    >
      <div className="grid xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="p-5">
          {(e.setback || e.highlight) && (
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            {e.setback && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-0.5 text-rose-600 dark:text-rose-300">
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M2 4l5 5 3-3 4 4M14 6v4h-4" />
                </svg>
                Setback
              </span>
            )}
            {e.highlight && (
              <span className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2 py-0.5 text-accent">
                <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
                  <path d="M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.2.9-4.4-3.3-3 4.4-.5z" />
                </svg>
                Turning point
              </span>
            )}
          </div>
          )}
          <h4 className={`text-lg leading-snug font-semibold ${e.setback ? "text-foreground/80" : ""}`}>{e.title}</h4>
          <p className={`mt-1.5 leading-relaxed ${e.setback ? "text-foreground/60" : "text-foreground/75"}`}>{e.text}</p>
          {e.impact && (
            <p className="mt-3 rounded-lg border-l-[3px] border-accent bg-accent/10 px-3 py-2 text-sm leading-snug">
              <span className="font-semibold text-accent">Why it mattered: </span>
              <span className="text-foreground/85">{e.impact}</span>
            </p>
          )}
          {e.before && e.after && (
            <div className="mt-2 grid gap-1.5 text-xs leading-snug sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-stretch">
              <p className="rounded-md bg-soft px-2.5 py-1.5">
                <span className="font-semibold text-foreground/45">Before: </span>
                <span className="text-foreground/70">{e.before}</span>
              </p>
              <span className="hidden place-items-center text-foreground/30 sm:grid" aria-hidden>
                →
              </span>
              <p className="rounded-md bg-soft px-2.5 py-1.5">
                <span className="font-semibold text-foreground/45">After: </span>
                <span className="text-foreground/85">{e.after}</span>
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-border bg-inset/40 px-5 py-4 text-sm xl:border-t-0 xl:border-l">
          {e.people && (
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-foreground/45 uppercase">People</p>
              <p className="mt-0.5 text-foreground/75">{e.people}</p>
            </div>
          )}
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-foreground/45 uppercase">Topics</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {e.tracks.map((t) => (
                <TrackPill key={t} track={t} />
              ))}
            </div>
          </div>
          {lesson && (
            <Link
              href={`/lessons/${lesson.slug}`}
              className="group mt-auto flex items-center gap-3 rounded-xl border border-border bg-panel/80 px-3 py-2 transition hover:border-accent/60"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15 font-mono text-xs font-bold text-accent">
                {lesson.week}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[11px] text-foreground/50">The idea in lesson {lesson.week}</span>
                <span className="block font-medium group-hover:text-accent-2">{lesson.title}</span>
              </span>
              <span className="text-foreground/40 group-hover:text-accent-2" aria-hidden>
                →
              </span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
