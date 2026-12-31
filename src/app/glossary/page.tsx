import type { Metadata } from "next";
import Link from "next/link";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { glossary } from "@/content/glossary";
import { getLesson, lessonNumber } from "@/content/lessons";

export const metadata: Metadata = { title: "Glossary" };

export default function GlossaryPage() {
  const sorted = [...glossary].sort((a, b) => a.term.localeCompare(b.term));
  const letters = [...new Set(sorted.map((t) => t.term[0].toUpperCase()))];

  return (
    <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
      <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">{glossary.length} terms</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Glossary</h1>
      <p className="mt-3 max-w-2xl text-lg text-foreground/70">
        Every term used in the course, in plain words, with a link to the lesson that explains it. In lessons, hover a dotted
        word to see its definition. Press Ctrl K to search.
      </p>
      <PageGuide id="glossary" {...PAGE_GUIDES.glossary} className="mt-8" />
      <div className="sticky top-14 z-10 -mx-2 mt-8 flex flex-wrap gap-1 border-b border-border bg-background/85 px-2 py-2 backdrop-blur">
        {letters.map((l) => (
          <a key={l} href={`#letter-${l}`} className="grid h-9 w-9 place-items-center rounded-lg text-sm font-semibold text-foreground/70 hover:bg-soft-strong hover:text-foreground">
            {l}
          </a>
        ))}
      </div>
      <div className="mt-8 space-y-12">
        {letters.map((letter) => (
          <section key={letter} id={`letter-${letter}`} className="grid scroll-mt-32 gap-4 lg:grid-cols-[4rem_minmax(0,1fr)]">
            <h2 className="text-4xl font-bold text-accent">{letter}</h2>
            <dl className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {sorted
                .filter((t) => t.term[0].toUpperCase() === letter)
                .map((t) => {
                  const lesson = t.lesson ? getLesson(t.lesson) : undefined;
                  return (
                    <div
                      key={t.id}
                      id={t.id}
                      className="flex scroll-mt-32 flex-col rounded-2xl border border-border bg-panel/60 p-5 target:border-accent target:ring-2 target:ring-accent/30"
                    >
                      <dt className="font-semibold">{t.term}</dt>
                      <dd className="mt-1.5 flex-1 text-sm text-foreground/75">{t.definition}</dd>
                      {lesson && (
                        <dd className="mt-3 border-t border-border pt-2.5 text-xs">
                          <Link href={`/lessons/${lesson.slug}`} className="text-accent-2 hover:underline">
                            {lesson.emoji} Lesson {lessonNumber(lesson.slug)}: {lesson.title} →
                          </Link>
                        </dd>
                      )}
                    </div>
                  );
                })}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
