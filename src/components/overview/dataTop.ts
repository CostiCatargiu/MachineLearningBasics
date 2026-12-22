import { eras, events, type Era, type HistoryEvent } from "@/content/history";
import { lessons } from "@/content/lessons";

/** Chapters of the overview page, in page order. The ids are the section ids. */
export const sections: { id: string; label: string }[] = [
  { id: "started", label: "How it started" },
  { id: "learning", label: "How machines learn" },
  { id: "threads", label: "Five threads" },
  { id: "numbers", label: "Progress in numbers" },
  { id: "compute", label: "Data and compute" },
  { id: "compare", label: "Model families" },
  { id: "today", label: "Used today" },
  { id: "fit", label: "How it fits" },
];

export const READING_MINUTES = 8;

export type EraSpan = Era & {
  start: number;
  /** The year the next era starts, or the last event year for the last era. */
  end: number;
  events: HistoryEvent[];
};

/** Eras with the year span of their events, in order. */
export function eraSpans(): EraSpan[] {
  const last = Math.max(...events.map((e) => e.year));
  const starts = eras.map((era) => Math.min(...events.filter((e) => e.era === era.id).map((e) => e.year)));
  return eras.map((era, i) => ({
    ...era,
    start: starts[i],
    end: i + 1 < eras.length ? starts[i + 1] : last,
    events: events.filter((e) => e.era === era.id),
  }));
}

/** Events marked as setbacks, in time order. */
export const setbacks = () => events.filter((e) => e.setback).sort((a, b) => a.year - b.year);

/** What changed along each thread of the swimlane timeline, by thread id. */
export const threadShift: Record<string, { before: string; after: string }> = {
  ml: { before: "rules written by people", after: "parameters learned from examples" },
  vision: { before: "features designed by hand", after: "features learned from labelled images" },
  cnn: { before: "reading digits on mail", after: "finding every object in a video frame" },
  transformers: { before: "reading words one at a time", after: "attention over every word at once" },
  llm: { before: "matching patterns in text", after: "pretrained models that follow instructions" },
  tools: { before: "methods coded from scratch", after: "a few lines of Python with free libraries" },
};

export function lessonBySlug(slug: string) {
  const l = lessons.find((x) => x.slug === slug);
  if (!l) throw new Error(`Unknown lesson: ${slug}`);
  return { href: `/lessons/${l.slug}`, week: l.week, title: l.title };
}
