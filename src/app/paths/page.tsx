import type { Metadata } from "next";
import Link from "next/link";
import { formatMinutes, pathMinutes, pathMissions, paths } from "@/content/paths";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { PathAction, PathBar } from "@/components/paths/PathProgress";

export const metadata: Metadata = {
  title: "Learning paths",
  description: "Pick a goal and follow a shorter route through the course: object detection, LLMs, classic machine learning, computer vision or Python tools.",
};

export default function PathsPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
      <p className="text-sm font-semibold tracking-wider text-accent-2 uppercase">Learning paths</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight md:text-5xl">Pick a goal, follow a path</h1>
      <p className="mt-3 max-w-3xl text-lg text-foreground/70">
        Each path takes the lessons you need for one goal, in course order, and adds Playground missions to try what you learned.
        Your ticks are the same as on the{" "}
        <Link href="/lessons" className="text-accent-2 hover:underline">
          course page
        </Link>
        , so a lesson you finish counts in every path that holds it.
      </p>

      <PageGuide id="paths" {...PAGE_GUIDES.paths} className="mt-8" />

      <ul className="mt-8 grid gap-5 md:grid-cols-2">
        {paths.map((p) => (
          <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-panel/60">
            <div className="h-1.5" style={{ background: p.color }} />
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl" style={{ background: `${p.color}22` }} aria-hidden>
                  {p.emoji}
                </span>
                <div className="min-w-0">
                  <h2 className="text-xl leading-snug font-bold">
                    <Link href={`/paths/${p.id}`} className="hover:text-accent-2">
                      {p.title}
                    </Link>
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-foreground/55">
                    {p.steps.length} lessons · {pathMissions(p).length} missions · about {formatMinutes(pathMinutes(p))}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-foreground/80">{p.promise}</p>
              <p className="mt-2 flex-1 text-sm text-foreground/60">{p.forWho}</p>
              <div className="mt-5">
                <PathBar id={p.id} color={p.color} />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <PathAction id={p.id} color={p.color} />
                <Link href={`/paths/${p.id}`} className="text-sm font-medium text-accent-2 hover:underline">
                  See the steps
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-10 text-sm text-foreground/60">
        Want everything? The{" "}
        <Link href="/lessons" className="text-accent-2 hover:underline">
          full course
        </Link>{" "}
        has all lessons in order, with a test at the end of each module.
      </p>
    </div>
  );
}
