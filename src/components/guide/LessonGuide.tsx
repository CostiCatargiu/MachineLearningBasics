import { CATALOG } from "@/components/playground/gallery/catalog";
import { proceduresForLesson } from "@/components/playground/proc/meta";
import type { PageExample } from "@/content/pageGuides";
import type { LessonStats } from "@/lib/lessonStats";
import { PageGuide } from "./PageGuide";

/** The guide of a lesson. Its examples are the lesson's own demos and animations, so it needs no text of its own. */
export function LessonGuide({ slug, minutes, stats }: { slug: string; minutes: number; stats: LessonStats }) {
  const parts = CATALOG.filter((e) => e.lesson === slug && e.anchor);
  const picks = [...parts.filter((e) => e.kind === "demo"), ...parts.filter((e) => e.kind === "animation"), ...parts].filter((e, i, a) => a.indexOf(e) === i);
  const proc = proceduresForLesson(slug)[0];
  const examples: PageExample[] = picks
    .slice(0, proc ? 3 : 4)
    .sort((a, b) => a.sec - b.sec)
    .map((e) => ({ label: `${e.kind === "demo" ? "🎛️" : "🎬"} ${e.title}`, see: e.about, href: `#${e.anchor}` }));
  if (proc) examples.push({ label: `🧭 Practise: ${proc.name}`, see: `${proc.line} In the Playground.`, href: `/playground?tab=proc&proc=${proc.id}` });
  const steps = [
    "Read one section, then stop at its picture. Pause an animation and go through it step by step.",
    stats.demos > 0 ? "In every demo, press an example under its title first. It moves the controls for you and says what to look at." : "Open the pictures large with Enlarge, and follow the numbers from left to right.",
    stats.code + stats.exercises > 0 ? "Run the code, change one number, run it again. Then do the exercises: they check themselves." : "Answer the quizzes before you go on.",
  ];
  return (
    <PageGuide
      id="lesson"
      what="this lesson"
      className="mb-10"
      use={`Plan about ${minutes} minutes. You can stop after any section: each one explains a single idea with its own picture.`}
      steps={steps}
      look="The numbers. The text, the picture and the code of a section use the same example, so you can check each one against the others."
      examples={examples}
    />
  );
}
