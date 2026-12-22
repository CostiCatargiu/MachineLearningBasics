"use client";

import Link from "next/link";
import { lessonNumber } from "@/content/lessons";
import type { GalleryEntry } from "./catalog";
import { KIND_CLASS, KIND_LABEL, lessonHref, sectionNo, shortLessonTitle } from "./labels";
import { Tip } from "../Tip";

export type LessonGroup = { lesson: string; entries: GalleryEntry[] };

/** The entries grouped by lesson, each as a compact card that opens the demo in the viewer. */
export function GalleryList({ groups, openId, compact, onOpen }: { groups: LessonGroup[]; openId: string | null; compact: boolean; onOpen: (e: GalleryEntry) => void }) {
  if (!groups.length) {
    return <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-foreground/65">Nothing matches. Clear the search or pick another filter.</p>;
  }
  return (
    <div className="space-y-5" data-gallery-list>
      {groups.map((g) => (
        <section key={g.lesson} aria-labelledby={`gal-${g.lesson}`}>
          <h3 id={`gal-${g.lesson}`} className="mb-2 text-sm font-semibold text-foreground/85">
            <Link href={`/lessons/${g.lesson}`} className="hover:text-accent-2 hover:underline">
              Lesson {lessonNumber(g.lesson)}, {shortLessonTitle(g.lesson)}
            </Link>
          </h3>
          <ul className={`grid gap-2 ${compact ? "" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
            {g.entries.map((e) => {
              const on = e.id === openId;
              return (
                <li
                  key={e.id}
                  className={`flex min-w-0 flex-col rounded-xl border p-2.5 transition ${on ? "border-accent bg-accent/10" : "border-border bg-panel/60 hover:border-accent/50"}`}
                  data-gallery-card={e.id}
                >
                  <Tip text="Open this one large in the viewer, here in the Playground.">
                    <button type="button" onClick={() => onOpen(e)} aria-current={on ? "true" : undefined} className="min-w-0 flex-1 text-left">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold">{e.title}</span>
                        <span className={`rounded-full border px-1.5 py-px text-[11px] font-medium ${KIND_CLASS[e.kind]}`}>{KIND_LABEL[e.kind]}</span>
                      </span>
                      <span className="mt-0.5 block text-sm text-foreground/75">{e.about}</span>
                    </button>
                  </Tip>
                  <Tip text={`Go to the lesson section where this appears: ${e.section}.`}>
                    <Link href={lessonHref(e)} className="mt-1 self-start text-xs text-accent-2 underline-offset-2 hover:underline">
                      Lesson {sectionNo(e)}
                    </Link>
                  </Tip>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
