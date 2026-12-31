import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export type LessonStats = { demos: number; diagrams: number; code: number; exercises: number; quizzes: number };

const DEMO = /<(?:GradientDescent|\w+(?:Demo|Chooser|Playground|Stepper|Race|Classifier|Explorer|Math|Pipelines|Stages|Compare|Lab))\b/g;

/** Counts the interactive parts of a lesson from its MDX source (read at build time). */
export function lessonStats(slug: string): LessonStats {
  const file = path.join(process.cwd(), "src", "content", "lessons", `${slug}.mdx`);
  const src = existsSync(file) ? readFileSync(file, "utf8") : "";
  const count = (re: RegExp) => (src.match(re) ?? []).length;
  return {
    demos: count(DEMO),
    diagrams: count(/<\w+Diagram\b/g),
    code: count(/<CodeCell\b/g),
    exercises: count(/<Exercise\b/g),
    quizzes: count(/<Quiz\b/g),
  };
}
