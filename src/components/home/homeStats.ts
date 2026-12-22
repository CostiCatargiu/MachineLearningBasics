import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import { lessons } from "@/content/lessons";
import { lessonStats } from "@/lib/lessonStats";

const notebookFile = (week: number, slug: string) => `${String(week).padStart(2, "0")}-${slug}.ipynb`;

/** Totals over every lesson, counted from the lesson sources and the notebooks folder. */
export function courseTotals() {
  return lessons.reduce(
    (acc, l) => {
      const s = lessonStats(l.slug);
      const notebook = existsSync(path.join(process.cwd(), "public", "notebooks", notebookFile(l.week, l.slug)));
      return {
        lessons: acc.lessons + 1,
        demos: acc.demos + s.demos,
        diagrams: acc.diagrams + s.diagrams,
        code: acc.code + s.code,
        exercises: acc.exercises + s.exercises,
        quizzes: acc.quizzes + s.quizzes,
        minutes: acc.minutes + l.minutes,
        notebooks: acc.notebooks + (notebook ? 1 : 0),
      };
    },
    { lessons: 0, demos: 0, diagrams: 0, code: 0, exercises: 0, quizzes: 0, minutes: 0, notebooks: 0 },
  );
}
