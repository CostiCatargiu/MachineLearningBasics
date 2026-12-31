import Link from "next/link";
import { lessons, modules } from "@/content/lessons";
import { lessonStats } from "@/lib/lessonStats";
import { moduleIcons, moduleOutcomes } from "./homeData";
import { RoadmapStops, type RoadmapModule } from "./RoadmapStops";
import { SectionHeading } from "./SectionHeading";

const phaseOf: Record<string, string> = {
  foundations: "How models learn",
  "neural-networks": "How models learn",
  training: "How models learn",
  vision: "Seeing images",
  detection: "Seeing images",
  sequences: "Reading text",
  tools: "Real tools",
  generative: "Creating",
  yolo: "Going deep",
};

export function CourseRoadmap() {
  const data: RoadmapModule[] = modules.map((m) => {
    const ls = lessons.filter((l) => l.module === m.id);
    return {
      id: m.id,
      title: m.title,
      summary: m.summary,
      color: m.color,
      icon: moduleIcons[m.id] ?? "📘",
      outcome: moduleOutcomes[m.id] ?? m.summary,
      phase: phaseOf[m.id] ?? "More",
      minutes: ls.reduce((a, l) => a + l.minutes, 0),
      lessons: ls.map((l) => {
        const s = lessonStats(l.slug);
        return { slug: l.slug, title: l.title, summary: l.summary, week: l.week, minutes: l.minutes, emoji: l.emoji, demos: s.demos, exercises: s.exercises };
      }),
    };
  });

  return (
    <section id="roadmap" className="scroll-mt-20 border-b border-border/60" aria-labelledby="roadmap-title">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading
            id="roadmap-title"
            eyebrow="The roadmap"
            title={`${modules.length} modules, one path from basics to your own research`}
            text="Each module builds on the one before it. Pick a stop to see its lessons."
          />
          <Link href="/lessons" className="font-semibold text-accent-2 hover:underline">
            All {lessons.length} lessons on one page →
          </Link>
        </div>
        <RoadmapStops modules={data} />
      </div>
    </section>
  );
}
