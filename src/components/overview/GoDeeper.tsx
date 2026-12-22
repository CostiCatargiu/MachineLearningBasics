import Link from "next/link";
import { lessons } from "@/content/lessons";
import { pathLessons, paths } from "./dataBottom";

export function GoDeeper() {
  const first = lessons[0];
  return (
    <section aria-labelledby="go-deeper" className="mx-auto max-w-[1600px] scroll-mt-24 px-5 pt-20 sm:px-8">
      <div className="rounded-2xl border border-border bg-gradient-to-br from-accent/15 to-accent-2/10 p-5 sm:p-8">
        <div className="grid items-end gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <h2 id="go-deeper" className="text-2xl font-bold md:text-3xl">
              Go deeper
            </h2>
            <p className="mt-2 max-w-2xl text-foreground/70">
              Every idea on this page has its own lesson, with pictures you can play with and Python you can run in the browser. Pick a path, or take all
              {` ${lessons.length} `}lessons in order.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/lessons/${first.slug}`}
              className="rounded-xl bg-gradient-to-r from-accent to-accent-2 px-6 py-3 font-semibold text-white shadow-lg shadow-accent/30 hover:brightness-110"
            >
              Start lesson 1: {first.title}
            </Link>
            <Link href="/lessons" className="rounded-xl border border-border bg-panel/60 px-6 py-3 font-semibold hover:bg-panel">
              Browse the course
            </Link>
            <Link href="/history" className="rounded-xl border border-border bg-panel/60 px-6 py-3 font-semibold hover:bg-panel">
              Read the full history
            </Link>
          </div>
        </div>
        <ol className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {paths.map((p) => {
            const ls = pathLessons(p.from, p.to);
            const minutes = ls.reduce((s, l) => s + l.minutes, 0);
            const start = ls[0];
            return (
              <li key={p.id} className="flex min-w-0 flex-col rounded-2xl border border-border bg-panel/70 p-4" style={{ borderTop: `3px solid ${p.color}` }}>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold" style={{ color: p.color }}>
                    {p.title}
                  </h3>
                  <span className="shrink-0 text-xs text-foreground/60 tabular-nums">
                    Lessons {p.from} to {p.to}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-snug text-foreground/70">{p.text}</p>
                <p className="mt-2 text-xs text-foreground/60">
                  {ls.length} lessons, about {Math.round(minutes / 5) * 5} minutes
                </p>
                <ol className="mt-3 grid gap-1">
                  {ls.map((l) => (
                    <li key={l.slug}>
                      <Link href={`/lessons/${l.slug}`} className="flex gap-2 rounded-md px-1.5 py-0.5 text-sm text-foreground/80 hover:bg-soft hover:text-accent-2">
                        <span className="w-5 shrink-0 text-right font-semibold tabular-nums" style={{ color: p.color }}>
                          {l.week}
                        </span>
                        <span className="min-w-0 leading-snug">{l.title}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
                <Link
                  href={`/lessons/${start.slug}`}
                  className="mt-auto block pt-3 text-sm font-semibold text-accent-2 hover:underline"
                >
                  Start with lesson {start.week}
                  <span className="sr-only">: {start.title}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
