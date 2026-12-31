import type { Metadata } from "next";
import Link from "next/link";
import { lessons, modules } from "@/content/lessons";
import { lessonStats } from "@/lib/lessonStats";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { textOn } from "@/lib/contrast";
import { DoneBadge, ModuleProgress, ProgressSummary } from "@/components/progress";

export const metadata: Metadata = { title: "Course" };

const moduleIcons: Record<string, string> = {
  foundations: "🧭",
  "neural-networks": "🧠",
  training: "🏋️",
  vision: "👁️",
  detection: "📦",
  sequences: "💬",
  tools: "🧰",
  generative: "🎨",
  yolo: "🩻",
};

export default function CoursePage() {
  const totalMinutes = lessons.reduce((a, l) => a + l.minutes, 0);
  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">
            Free · {lessons.length} lessons · {modules.length} modules · about {Math.round(totalMinutes / 60)} hours
          </p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Machine learning, from zero to LLMs</h1>
          <p className="mt-3 max-w-3xl text-lg text-foreground/70">
            For anyone who wants to understand how machine learning, computer vision and language models work. Each lesson has
            interactive demos, runnable Python, quizzes and coding exercises. Take them in order, at your own pace.
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-panel/60 p-5">
          <p className="mb-2 text-xs font-semibold tracking-wider text-foreground/50 uppercase">Your progress</p>
          <ProgressSummary total={lessons.length} />
        </div>
      </div>

      <PageGuide id="course" {...PAGE_GUIDES.course} className="mt-10" />

      <ol className="mt-12 space-y-14">
        {modules.map((m, mi) => {
          const ls = lessons.filter((l) => l.module === m.id);
          const minutes = ls.reduce((a, l) => a + l.minutes, 0);
          return (
            <li key={m.id} className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
              <div className="lg:sticky lg:top-20 lg:self-start">
                <div className="overflow-hidden rounded-2xl border border-border bg-panel/70">
                  <div className="h-1.5" style={{ background: m.color }} />
                  <div className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="grid h-12 w-12 place-items-center rounded-xl text-2xl" style={{ background: `${m.color}22` }} aria-hidden>
                        {moduleIcons[m.id]}
                      </span>
                      <ModuleProgress slugs={ls.map((l) => l.slug)} color={m.color} />
                    </div>
                    <p className="mt-4 text-xs font-semibold tracking-wider uppercase" style={{ color: m.color }}>
                      Module {mi + 1} · lessons {ls[0].week}–{ls[ls.length - 1].week}
                    </p>
                    <h2 className="text-2xl font-bold">{m.title}</h2>
                    <p className="mt-2 text-sm text-foreground/65">{m.summary}</p>
                    <p className="mt-4 text-sm text-foreground/50">
                      {ls.length} lessons · {minutes} min
                    </p>
                    <Link
                      href={`/lessons/${ls[0].slug}`}
                      className="mt-4 inline-block rounded-lg px-4 py-2 text-sm font-semibold hover:brightness-110"
                      style={{ background: m.color, color: textOn(m.color) }}
                    >
                      Start module →
                    </Link>
                    <Link href={`/lessons/module/${m.id}/test`} className="mt-4 ml-3 inline-block text-sm font-medium text-accent-2 hover:underline">
                      Module test
                    </Link>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {ls.map((l) => {
                  const s = lessonStats(l.slug);
                  return (
                    <Link
                      key={l.slug}
                      href={`/lessons/${l.slug}`}
                      className="group flex flex-col rounded-2xl border border-border bg-panel/60 p-5 transition hover:-translate-y-0.5 hover:border-accent/60 hover:bg-panel"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl" style={{ background: `${m.color}1f` }}>
                          {l.emoji}
                        </span>
                        <DoneBadge slug={l.slug} />
                      </div>
                      <p className="mt-4 text-xs font-semibold text-foreground/45">
                        Lesson {l.week} · {l.minutes} min · {l.level}
                      </p>
                      <h3 className="mt-0.5 text-lg leading-snug font-semibold group-hover:text-accent-2">{l.title}</h3>
                      <p className="mt-1.5 flex-1 text-sm text-foreground/65">{l.summary}</p>
                      <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3 text-xs text-foreground/55">
                        {s.demos > 0 && <span className="rounded-md bg-soft px-2 py-0.5">🎛️ {s.demos} demo{s.demos > 1 ? "s" : ""}</span>}
                        {s.diagrams > 0 && <span className="rounded-md bg-soft px-2 py-0.5">🗺️ {s.diagrams} diagram{s.diagrams > 1 ? "s" : ""}</span>}
                        {s.exercises > 0 && <span className="rounded-md bg-soft px-2 py-0.5">✅ {s.exercises} exercise{s.exercises > 1 ? "s" : ""}</span>}
                        {s.code > 0 && <span className="rounded-md bg-soft px-2 py-0.5">🐍 {s.code} code cell{s.code > 1 ? "s" : ""}</span>}
                        {s.quizzes > 0 && <span className="rounded-md bg-soft px-2 py-0.5">❓ {s.quizzes} quiz{s.quizzes > 1 ? "zes" : ""}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
