"use client";

import { useMemo, useRef, useState } from "react";
import { lessonNumber } from "@/content/lessons";
import { chip } from "./imagelab/parts";
import { CATALOG, TOPICS } from "./gallery/catalog";
import type { GalleryEntry, Kind, Topic } from "./gallery/catalog";
import { GalleryList } from "./gallery/GalleryList";
import type { LessonGroup } from "./gallery/GalleryList";
import { haystack } from "./gallery/labels";
import { useGalleryActive, useOpenDemo, writeDemo } from "./gallery/url";
import { Viewer } from "./gallery/Viewer";
import { Tip } from "./Tip";

const KINDS: { id: Kind | "all"; label: string }[] = [
  { id: "all", label: "All kinds" },
  { id: "demo", label: "Interactive" },
  { id: "animation", label: "Animations" },
  { id: "diagram", label: "Diagrams" },
];

const KIND_TIPS: Record<Kind | "all", string> = {
  all: "List every demo, animation and diagram.",
  demo: "List only the demos you can change with sliders and buttons.",
  animation: "List only the animations that play a process step by step.",
  diagram: "List only the still diagrams.",
};

const LESSONS = new Set(CATALOG.map((e) => e.lesson)).size;
const TEXT = new Map(CATALOG.map((e) => [e.id, haystack(e)]));

/** Every demo, animation and diagram of the lessons, searchable and grouped by lesson, with one open at a time. */
export function DemoGalleryTab() {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | "all">("all");
  const [kind, setKind] = useState<Kind | "all">("all");
  const open = useOpenDemo();
  const active = useGalleryActive();
  const viewerRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const list = CATALOG.filter((e) => (topic === "all" || e.topic === topic) && (kind === "all" || e.kind === kind) && words.every((w) => TEXT.get(e.id)!.includes(w)));
    // lesson order, then section order, as the course goes
    return list
      .map((e, i) => ({ e, i, n: lessonNumber(e.lesson) }))
      .sort((a, b) => a.n - b.n || a.i - b.i)
      .map((x) => x.e);
  }, [query, topic, kind]);

  const groups = useMemo(() => {
    const out: LessonGroup[] = [];
    for (const e of shown) {
      const last = out[out.length - 1];
      if (last && last.lesson === e.lesson) last.entries.push(e);
      else out.push({ lesson: e.lesson, entries: [e] });
    }
    return out;
  }, [shown]);

  // Previous and Next move through the filtered list; an open demo outside it moves through the whole course
  const order = open && shown.some((e) => e.id === open.id) ? shown : CATALOG;
  const at = open ? order.findIndex((e) => e.id === open.id) : -1;
  const prev = at > 0 ? order[at - 1] : null;
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : null;

  const go = (e: GalleryEntry) => {
    writeDemo(e.id);
    requestAnimationFrame(() => {
      const el = viewerRef.current;
      if (!el) return;
      const strip = document.querySelector("[data-tab-strip]")?.getBoundingClientRect().bottom ?? 0;
      const top = el.getBoundingClientRect().top;
      if (top < strip || top > window.innerHeight * 0.5) window.scrollBy({ top: top - strip - 8, behavior: "smooth" });
    });
  };

  const counts = useMemo(() => {
    const demos = shown.filter((e) => e.kind === "demo").length;
    return { demos, pictures: shown.length - demos };
  }, [shown]);
  const filtered = shown.length !== CATALOG.length;

  const filters = (
    <div className="space-y-1.5 rounded-xl border border-border bg-panel/60 p-2.5" data-gallery-filters>
      <label className="block">
        <span className="sr-only">Search the demos of the {LESSONS} lessons</span>
        <Tip text="Type words from a title, a topic or a lesson number. Every word must match.">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, for example 'softmax' or 'lesson 12'"
            className="w-full rounded-lg border border-border bg-background px-2.5 py-1 text-sm placeholder:text-foreground/60 focus:border-accent focus:outline-none"
            data-gallery-search
          />
        </Tip>
      </label>
      <p className="text-xs text-foreground/70" aria-live="polite" data-gallery-count>
        {filtered ? `Showing ${shown.length} of ${CATALOG.length}: ` : ""}
        {counts.demos} demo{counts.demos === 1 ? "" : "s"}, {counts.pictures} animation{counts.pictures === 1 ? "" : "s"} and diagrams
      </p>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by kind">
        {KINDS.map((k) => (
          <Tip key={k.id} text={KIND_TIPS[k.id]}>
            <button type="button" className={chip(kind === k.id)} aria-pressed={kind === k.id} onClick={() => setKind(k.id)} data-gallery-kind={k.id}>
              {k.label}
            </button>
          </Tip>
        ))}
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter by topic">
        <Tip text="List the demos of every topic.">
          <button type="button" className={chip(topic === "all")} aria-pressed={topic === "all"} onClick={() => setTopic("all")} data-gallery-topic="all">
            All topics
          </button>
        </Tip>
        {TOPICS.map((t) => (
          <Tip key={t} text={`List only the demos about ${t.toLowerCase()}.`}>
            <button type="button" className={chip(topic === t)} aria-pressed={topic === t} onClick={() => setTopic(t)} data-gallery-topic={t}>
              {t}
            </button>
          </Tip>
        ))}
        {filtered && (
          <Tip text="Empty the search and show every kind and topic again.">
          <button
            type="button"
            className="rounded-md px-2 py-0.5 text-xs text-accent-2 underline-offset-2 hover:underline"
            onClick={() => {
              setQuery("");
              setTopic("all");
              setKind("all");
            }}
          >
            Clear filters
          </button>
          </Tip>
        )}
      </div>
    </div>
  );

  // Wide screens: a left column with the filters, and the list beside it; with a demo open, the left column
  // holds the filters and a compact list, and the demo takes the rest. Phones: filters, then the list.
  return (
    <div
      className={`grid gap-3 ${open ? "lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]" : "lg:grid-cols-[15rem_minmax(0,1fr)]"}`}
      data-gallery
    >
      <div className={`min-w-0 space-y-3 ${open ? "" : "lg:sticky lg:top-[calc(var(--pg-sticky,100px)+0.5rem)] lg:self-start"}`}>
        {filters}
        {open && <GalleryList groups={groups} openId={open.id} compact onOpen={go} />}
      </div>
      {open ? (
        <div ref={viewerRef} className="min-w-0 scroll-mt-28 max-lg:order-first">
          <div className="lg:sticky lg:top-[calc(var(--pg-sticky,100px)+0.5rem)] lg:max-h-[calc(100vh-var(--pg-sticky,100px)-1rem)] lg:overflow-y-auto lg:overscroll-contain">
            {active ? <Viewer entry={open} prev={prev} next={next} onGo={go} onClose={() => writeDemo(null)} /> : null}
          </div>
        </div>
      ) : (
        <div className="min-w-0">
          <GalleryList groups={groups} openId={null} compact={false} onOpen={go} />
        </div>
      )}
    </div>
  );
}
