import Link from "next/link";
import { lessons } from "@/content/lessons";

export function FinalCta() {
  const first = lessons[0];
  return (
    <section className="mx-auto max-w-[1400px] px-5 pb-20 sm:px-8" aria-labelledby="cta-title">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent/25 via-panel to-accent-2/20 px-6 py-14 text-center sm:px-8">
        <h2 id="cta-title" className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
          Your first model is {first.minutes} minutes away
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-foreground/70">
          Lesson 1 explains what machine learning is and lets you train a model in your browser. No sign-up needed.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href={`/lessons/${first.slug}`}
            className="rounded-xl bg-gradient-to-r from-accent to-accent-2 px-8 py-3.5 font-semibold text-white shadow-lg shadow-accent/30 hover:brightness-110"
          >
            Start lesson 1 →
          </Link>
          <Link href="/lessons" className="rounded-xl border border-border bg-panel/60 px-8 py-3.5 font-semibold transition hover:bg-panel">
            Browse all {lessons.length} lessons
          </Link>
        </div>
      </div>
    </section>
  );
}
