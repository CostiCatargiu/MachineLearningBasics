"use client";

import Link from "next/link";
import { DemoGuideProvider } from "@/components/guide/DemoGuide";
import { DEMO_GUIDES } from "@/content/demoGuides";
import { lessonNumber } from "@/content/lessons";
import type { GalleryEntry } from "./catalog";
import { DemoBoundary } from "./DemoBoundary";
import { KIND_CLASS, KIND_LABEL, lessonHref, sectionNo, shortLessonTitle } from "./labels";
import { REGISTRY } from "./registry";
import { Tip } from "../Tip";

/** Entries that only work on their lesson page, with the reason shown to the reader. */
export const LESSON_ONLY: Record<string, string> = {};

const btn = "rounded-lg border border-border bg-panel px-2.5 py-1.5 text-sm hover:border-accent/50 hover:bg-soft-strong disabled:opacity-40 disabled:hover:bg-panel";

function LessonFallback({ entry, reason }: { entry: GalleryEntry; reason: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-foreground/75" data-gallery-fallback>
      <p>{reason}</p>
      <Link href={lessonHref(entry)} className="mt-3 inline-block rounded-lg bg-accent px-3 py-1.5 font-semibold text-white hover:opacity-90">
        Open it in lesson {lessonNumber(entry.lesson)}
      </Link>
    </div>
  );
}

/** The open demo, large, with its lesson link and buttons to move through the list. Only this one demo is mounted. */
export function Viewer({
  entry,
  prev,
  next,
  onGo,
  onClose,
}: {
  entry: GalleryEntry;
  prev: GalleryEntry | null;
  next: GalleryEntry | null;
  onGo: (e: GalleryEntry) => void;
  onClose: () => void;
}) {
  const Demo = REGISTRY[entry.component];
  const guide = DEMO_GUIDES[entry.component];
  const n = lessonNumber(entry.lesson);
  const reason = LESSON_ONLY[entry.id];
  return (
    <section aria-labelledby="gallery-viewer-title" className="min-w-0 rounded-2xl border border-border bg-panel/60 p-3 sm:p-4" data-gallery-viewer={entry.id}>
      <div className="flex flex-wrap items-center gap-2">
        <Tip text="Close this demo and show the full list again.">
          <button type="button" onClick={onClose} className={`${btn} lg:hidden`}>
            ← Back to the list
          </button>
        </Tip>
        <div className="ml-auto flex gap-2">
          <Tip wrap text={prev ? `Open the previous one: ${prev.title}` : "This is the first one in the list."}>
            <button type="button" className={btn} disabled={!prev} onClick={() => prev && onGo(prev)} data-gallery-prev>
              ← Previous
            </button>
          </Tip>
          <Tip wrap text={next ? `Open the next one: ${next.title}` : "This is the last one in the list."}>
            <button type="button" className={btn} disabled={!next} onClick={() => next && onGo(next)} data-gallery-next>
              Next →
            </button>
          </Tip>
          <Tip className="hidden lg:inline-flex" wrap text="Close this demo. The list stays as it is.">
            <button type="button" className={`${btn} hidden lg:block`} onClick={onClose} aria-label="Close the demo">
              ✕
            </button>
          </Tip>
        </div>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="gallery-viewer-title" className="text-xl font-bold tracking-tight">
            {entry.title}
          </h2>
          <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${KIND_CLASS[entry.kind]}`}>{KIND_LABEL[entry.kind]}</span>
        </div>
        <p className="mt-1 text-sm text-foreground/80">{entry.about}</p>
        <p className="mt-1 text-sm">
          <Link href={lessonHref(entry)} className="text-accent-2 underline-offset-2 hover:underline">
            Open in lesson {n}, {entry.sec > 0 ? `section ${sectionNo(entry)}` : "introduction"}
          </Link>
          <span className="text-foreground/60">
            {" "}
            ({shortLessonTitle(entry.lesson)}
            {entry.sec > 0 ? `, ${entry.section}` : ""})
          </span>
        </p>
      </div>

      <div className="mt-4 max-w-full min-w-0 overflow-x-auto" data-gallery-stage data-gallery-demo>
        {reason || !Demo ? (
          <LessonFallback entry={entry} reason={reason ?? "This demo is not available here."} />
        ) : (
          <DemoBoundary key={entry.id} fallback={<LessonFallback entry={entry} reason="This demo could not start here." />}>
            {guide ? (
              <DemoGuideProvider guide={guide}>
                <Demo {...(entry.props ?? {})} />
              </DemoGuideProvider>
            ) : (
              <Demo {...(entry.props ?? {})} />
            )}
          </DemoBoundary>
        )}
      </div>
    </section>
  );
}
