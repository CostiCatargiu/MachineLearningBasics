import { lessons } from "@/content/lessons";

export type Topic = "lessons" | "basics" | "classic" | "classify" | "neural" | "images" | "detection" | "yolo" | "language" | "generative" | "data";

export type Level = "beginner" | "intermediate";

export type RunTime = "instant" | "seconds" | "sklearn";

export type Example = {
  id: string;
  title: string;
  /** One line: what you will see when you run it. */
  about: string;
  topic: Topic;
  level: Level;
  /** Slug of the lesson this example belongs to. */
  lesson: string;
  /** One small change to try after the first run. */
  tryThis?: string;
  /** Set only when the label worked out from the imports is wrong. */
  time?: RunTime;
  code: string;
};

export const topics: { id: Topic; label: string }[] = [
  { id: "lessons", label: "From the lessons" },
  { id: "basics", label: "Basics" },
  { id: "classic", label: "Classic ML" },
  { id: "classify", label: "Classification" },
  { id: "neural", label: "Neural networks" },
  { id: "images", label: "Images" },
  { id: "detection", label: "Detection maths" },
  { id: "yolo", label: "Inside YOLO" },
  { id: "language", label: "Language" },
  { id: "generative", label: "Transformers and GANs" },
  { id: "data", label: "Data" },
];

export const runTimeLabels: Record<RunTime, string> = {
  instant: "Instant",
  seconds: "A few seconds",
  sklearn: "About 10 s the first time",
};

/** scikit-learn takes about 10 s to load the first time; scipy and pandas a few seconds. */
export function runTimeOf(ex: Example): RunTime {
  if (ex.time) return ex.time;
  if (/^\s*(from|import)\s+sklearn/m.test(ex.code)) return "sklearn";
  if (/^\s*(from|import)\s+(scipy|pandas)/m.test(ex.code)) return "seconds";
  return "instant";
}

/** "Lesson 3, Linear regression", numbered by the course order. */
export function lessonOf(slug: string) {
  const i = lessons.findIndex((l) => l.slug === slug);
  if (i < 0) return undefined;
  return { href: `/lessons/${slug}`, label: `Lesson ${i + 1}, ${lessons[i].title}` };
}
