import { STATIC_SITE } from "@/lib/site";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getLesson, getModule, getNeighbours, lessonNumber, lessons, modules } from "@/content/lessons";
import { lessonContent } from "@/content/lesson-content";
import { objectives } from "@/content/objectives";
import { lessonStats } from "@/lib/lessonStats";
import { textOn } from "@/lib/contrast";
import { MarkComplete } from "@/components/progress";
import { FeedbackBox } from "@/components/FeedbackBox";
import { CourseSidebar } from "@/components/CourseSidebar";
import { OnThisPage } from "@/components/OnThisPage";
import { PresentButton } from "@/components/PresentButton";
import { CodeFoldButton } from "@/components/CodeFoldButton";
import { ColabLesson } from "@/components/ColabLesson";
import { MathFit } from "@/components/content/MathFit";
import { LessonGuide } from "@/components/guide/LessonGuide";
import { PracticeCard } from "@/components/PracticeCard";

export function generateStaticParams() {
  return lessons.map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: PageProps<"/lessons/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLesson(slug);
  return lesson ? { title: lesson.title, description: lesson.summary } : {};
}

// The shell is shared by every lesson, so one prefetch serves all lesson links;
// the lesson itself streams in inside the Suspense boundary.
export default function LessonPage({ params }: PageProps<"/lessons/[slug]">) {
  return (
    <div className="mx-auto max-w-[1720px] px-4 sm:px-6">
      <Suspense fallback={<LessonSkeleton />}>
        <LessonBody params={params} />
      </Suspense>
    </div>
  );
}

function LessonSkeleton() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse py-10">
      <div className="h-56 rounded-3xl bg-soft" />
      <div className="mt-12 space-y-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-4 rounded bg-soft" style={{ width: `${90 - i * 7}%` }} />
        ))}
      </div>
    </div>
  );
}

const statItems = [
  { key: "demos", icon: "🎛️", one: "interactive demo", many: "interactive demos" },
  { key: "diagrams", icon: "🗺️", one: "diagram", many: "diagrams" },
  { key: "code", icon: "🐍", one: "code cell", many: "code cells" },
  { key: "exercises", icon: "✅", one: "exercise", many: "exercises" },
  { key: "quizzes", icon: "❓", one: "quiz", many: "quizzes" },
] as const;

async function LessonBody({ params }: { params: PageProps<"/lessons/[slug]">["params"] }) {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) notFound();
  const Content = lessonContent[slug];
  const mod = getModule(lesson.module)!;
  const moduleNo = modules.indexOf(mod) + 1;
  const { prev, next } = getNeighbours(slug);
  const base = lesson.buildsOn ? getLesson(lesson.buildsOn) : prev;
  const stats = lessonStats(slug);
  const goals = objectives[slug] ?? [];

  return (
    <div data-lesson-grid className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[17rem_minmax(0,1fr)_15rem] 2xl:gap-10">
      <aside data-sidebar-scroll className="sticky top-14 hidden h-[calc(100vh-3.5rem)] overflow-y-auto overscroll-contain py-6 pr-1 [scrollbar-width:thin] lg:block">
        <CourseSidebar current={slug} />
      </aside>

      <div id="lesson-root" className="min-w-0 py-8">
        <header
          className="relative mb-12 overflow-hidden rounded-3xl border border-border bg-panel/70 p-6 sm:p-8"
          style={{ backgroundImage: `radial-gradient(700px 260px at 0% 0%, ${mod.color}26, transparent 70%)` }}
        >
          <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:gap-8">
            <div className="min-w-0">
              <div data-hide-in-slides className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                <Link
                  href="/lessons"
                  className="rounded-lg px-2.5 py-1 text-xs font-semibold"
                  style={{ background: `${mod.color}22`, color: mod.color }}
                >
                  Module {moduleNo} · {mod.title}
                </Link>
                <span className="rounded-lg bg-soft-strong px-2.5 py-1 text-xs font-medium text-foreground/70">
                  Lesson {lessonNumber(slug)} of {lessons.length}
                </span>
                <span className="rounded-lg bg-soft-strong px-2.5 py-1 text-xs font-medium text-foreground/70">⏱ {lesson.minutes} min</span>
                <span className="rounded-lg bg-soft-strong px-2.5 py-1 text-xs font-medium text-foreground/70">{lesson.level}</span>
                <span className="ml-auto flex items-start gap-2">
                  {Content && stats.code + stats.exercises > 0 && <CodeFoldButton />}
                  {Content && stats.code + stats.exercises > 0 && <ColabLesson week={lesson.week} slug={slug} />}
                  <PresentButton targetId="lesson-root" />
                </span>
              </div>
              <h1 className="flex items-start gap-4 text-4xl leading-tight font-bold tracking-tight md:text-5xl">
                <span aria-hidden className="text-4xl md:text-5xl">
                  {lesson.emoji}
                </span>
                <span>{lesson.title}</span>
              </h1>
              <p data-hide-in-slides className="mt-4 max-w-3xl text-lg text-foreground/70">
                {lesson.summary}
              </p>
              {Content && (
                <div data-hide-in-slides className="mt-6 flex flex-wrap gap-2">
                  {statItems
                    .filter((s) => stats[s.key] > 0)
                    .map((s) => (
                      <span key={s.key} className="flex items-center gap-1.5 rounded-full border border-border bg-background/40 px-3 py-1 text-sm text-foreground/75">
                        <span aria-hidden>{s.icon}</span>
                        {stats[s.key]} {stats[s.key] === 1 ? s.one : s.many}
                      </span>
                    ))}
                </div>
              )}
            </div>

            {goals.length > 0 && (
              <div data-hide-in-slides className="rounded-2xl border border-border bg-background/40 p-5">
                <p className="mb-3 text-xs font-semibold tracking-wider text-foreground/50 uppercase">In this lesson you will</p>
                <ul className="grid gap-x-6 gap-y-2.5 md:grid-cols-3 2xl:grid-cols-1">
                  {goals.map((g) => (
                    <li key={g} className="flex gap-2.5 text-sm">
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold" style={{ background: mod.color, color: textOn(mod.color) }}>
                        ✓
                      </span>
                      <span className="text-foreground/85">{g}</span>
                    </li>
                  ))}
                </ul>
                {base && (
                  <p className="mt-4 border-t border-border pt-3 text-xs text-foreground/55">
                    Builds on{" "}
                    <Link href={`/lessons/${base.slug}`} className="text-accent-2 hover:underline">
                      lesson {base.week}, {base.title}
                    </Link>
                  </p>
                )}
              </div>
            )}
          </div>
        </header>

        {Content && <LessonGuide slug={slug} minutes={lesson.minutes} stats={stats} />}

        {Content ? (
          <div className="lesson-body">
            <MathFit targetId="lesson-root" />
            <article style={{ "--lesson-no": `"${lesson.week}"` } as CSSProperties} className="lesson-article prose max-w-none dark:prose-invert prose-headings:tracking-tight prose-h2:text-3xl prose-a:text-accent-2 prose-code:before:content-none prose-code:after:content-none prose-pre:bg-[#1e2127] after:block after:clear-both">
              <Content />
            </article>
            <PracticeCard slug={slug} />
            {stats.code + stats.exercises > 0 && (
              <div data-hide-in-slides>
                <ColabLesson week={lesson.week} slug={slug} variant="card" />
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center text-foreground/60">
            This lesson is being written. Check back soon.
          </div>
        )}

        <div data-hide-in-slides className="mt-16 border-t border-border pt-10">
          {Content && (
            <div className={STATIC_SITE ? "grid gap-6" : "grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]"}>
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-panel/60 p-6">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-foreground/50 uppercase">Finished?</p>
                  <p className="mt-1 text-lg font-semibold">Mark this lesson as complete</p>
                  <p className="mt-1 text-sm text-foreground/60">Your progress shows in the course outline and on your progress page.</p>
                </div>
                <div>
                  <MarkComplete slug={slug} />
                </div>
              </div>
              {!STATIC_SITE && <FeedbackBox lesson={slug} />}
            </div>
          )}
          <nav className="mt-6 grid gap-4 sm:grid-cols-2">
            {prev ? (
              <Link href={`/lessons/${prev.slug}`} className="group rounded-2xl border border-border bg-panel/40 p-5 hover:border-accent/60">
                <div className="text-xs text-foreground/50">← Previous · lesson {prev.week}</div>
                <div className="mt-1 font-semibold group-hover:text-accent-2">
                  {prev.emoji} {prev.title}
                </div>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={`/lessons/${next.slug}`} className="group rounded-2xl border border-border bg-panel/40 p-5 text-right hover:border-accent/60">
                <div className="text-xs text-foreground/50">Next · lesson {next.week} →</div>
                <div className="mt-1 font-semibold group-hover:text-accent-2">
                  {next.emoji} {next.title}
                </div>
              </Link>
            )}
          </nav>
        </div>
      </div>

      <aside data-toc-scroll className="sticky top-14 hidden h-[calc(100vh-3.5rem)] overflow-y-auto overscroll-contain py-8 pr-1 [scrollbar-width:thin] xl:block">
        <OnThisPage lessonNo={lesson.week} />
      </aside>
    </div>
  );
}
