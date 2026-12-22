import { eras, events, tracks, type Era, type HistoryEvent, type Track } from "@/content/history";
import { lessons } from "@/content/lessons";

export const trackById = Object.fromEntries(tracks.map((t) => [t.id, t])) as Record<Track, (typeof tracks)[number]>;

export const eraById = Object.fromEntries(eras.map((e) => [e.id, e])) as Record<string, Era>;

export const lessonBySlug = (slug?: string) => (slug ? lessons.find((l) => l.slug === slug) : undefined);

export const eraEvents = (eraId: string) => events.filter((e) => e.era === eraId);

/** Events of one era grouped by year, in the order they appear in the data. */
export function groupByYear(list: HistoryEvent[]) {
  const groups: { year: number; events: HistoryEvent[] }[] = [];
  for (const e of list) {
    const last = groups[groups.length - 1];
    if (last && last.year === e.year) last.events.push(e);
    else groups.push({ year: e.year, events: [e] });
  }
  return groups;
}

export type Importance = "all" | "turning";

export const matches = (e: HistoryEvent, track: Track | "all", importance: Importance = "all") =>
  (track === "all" || e.tracks.includes(track)) && (importance === "all" || e.highlight === true);

/** The turning points, in time order. */
export const turningPoints = events.filter((e) => e.highlight);

/** How many milestones of an era touch each topic, for the small topic bars. */
export function topicCounts(eraId: string) {
  const all = eraEvents(eraId);
  return tracks.map((t) => ({ ...t, n: all.filter((e) => e.tracks.includes(t.id)).length })).filter((t) => t.n > 0);
}

export function historyStats() {
  const years = events.map((e) => e.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  return {
    milestones: events.length,
    first,
    last,
    years: last - first,
    eras: eras.length,
    lessons: new Set(events.map((e) => e.lesson).filter(Boolean)).size,
    setbacks: events.filter((e) => e.setback).length,
  };
}
