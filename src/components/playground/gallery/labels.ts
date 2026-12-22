// Display helpers for the gallery. Lesson numbers are read from the course order at run time.
import { getLesson, lessonNumber } from "@/content/lessons";
import type { GalleryEntry, Kind } from "./catalog";

export const KIND_LABEL: Record<Kind, string> = { demo: "Interactive", animation: "Animation", diagram: "Diagram" };

export const KIND_CLASS: Record<Kind, string> = {
  demo: "border-accent/40 bg-accent/10 text-accent-2",
  animation: "border-amber-300/40 bg-amber-300/10 text-amber-300",
  diagram: "border-sky-300/40 bg-sky-300/10 text-sky-300",
};

/** "Convolutions" for "Convolutions", "Object detection" for "Object detection: boxes, IoU and NMS". */
export function shortLessonTitle(slug: string) {
  return (getLesson(slug)?.title ?? slug).split(":")[0];
}

/** "12.2", or "29" for the introduction before the first section. */
export function sectionNo(e: GalleryEntry) {
  const n = lessonNumber(e.lesson);
  return e.sec > 0 ? `${n}.${e.sec}` : `${n}`;
}

export function lessonHref(e: GalleryEntry) {
  return e.anchor ? `/lessons/${e.lesson}#${e.anchor}` : `/lessons/${e.lesson}`;
}

/** Everything the search box looks in. */
export function haystack(e: GalleryEntry) {
  const n = lessonNumber(e.lesson);
  return [e.title, e.about, e.section, getLesson(e.lesson)?.title ?? "", `lesson ${n}`, sectionNo(e), e.component, KIND_LABEL[e.kind], e.topic]
    .join(" ")
    .toLowerCase();
}
