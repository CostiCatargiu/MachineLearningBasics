"use client";

import Link from "next/link";
import { modules } from "@/content/lessons";
import { moduleTests, PASS_MARK } from "@/content/moduleTests";
import { formatMinutes, pathMinutes, paths } from "@/content/paths";
import { PathBar } from "@/components/paths/PathProgress";
import type { Records } from "@/lib/progress";

/** One card per module: best test score, passed or not yet, and a link to take the test. */
export function ModuleTestsSection({ records }: { records: Records }) {
  return (
    <section className="mt-12" aria-labelledby="module-tests">
      <h2 id="module-tests" className="text-2xl font-bold">
        Module tests
      </h2>
      <p className="mt-1 text-sm text-foreground/60">Your best score per module. You pass with {Math.round(PASS_MARK * 100)} % or more.</p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map((m, i) => {
          const total = moduleTests[m.id]?.length ?? 0;
          if (!total) return null;
          const best = records[`test:${m.id}`];
          const passed = best ? best.score / best.total >= PASS_MARK : false;
          return (
            <li key={m.id} className="flex flex-col rounded-2xl border border-border bg-panel/60 p-4" data-test-module={m.id}>
              <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: m.color }}>
                Module {i + 1}
              </p>
              <p className="font-semibold">{m.title}</p>
              <p className="mt-2 flex-1 text-sm">
                {best ? (
                  <>
                    <span className="font-mono" data-testid="test-best">
                      {best.score}/{best.total}
                    </span>{" "}
                    <span className={passed ? "text-emerald-300" : "text-amber-300"}>{passed ? "· passed" : "· not yet"}</span>
                  </>
                ) : (
                  <span className="text-foreground/50">Not taken · {total} questions</span>
                )}
              </p>
              <Link href={`/lessons/module/${m.id}/test`} className="mt-2 text-sm font-medium text-accent-2 hover:underline">
                {best ? "Take it again" : "Take the test"} →
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Each learning path with its progress bar. */
export function PathsSection() {
  return (
    <section className="mt-12" aria-labelledby="paths-progress">
      <h2 id="paths-progress" className="text-2xl font-bold">
        Paths
      </h2>
      <p className="mt-1 text-sm text-foreground/60">Lessons and Playground missions done in each learning path.</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {paths.map((p) => (
          <li key={p.id} className="rounded-2xl border border-border bg-panel/60 p-4">
            <Link href={`/paths/${p.id}`} className="font-semibold hover:text-accent-2">
              {p.emoji} {p.title}
            </Link>
            <p className="mb-3 text-xs text-foreground/55">About {formatMinutes(pathMinutes(p))}</p>
            <PathBar id={p.id} color={p.color} />
          </li>
        ))}
      </ul>
    </section>
  );
}
