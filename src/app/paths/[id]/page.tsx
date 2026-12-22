import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatMinutes, getPath, pathMinutes, pathMissions, paths } from "@/content/paths";
import { PathAction, PathBar } from "@/components/paths/PathProgress";
import { PathSteps } from "@/components/paths/PathSteps";

export function generateStaticParams() {
  return paths.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/paths/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = getPath(id);
  return p ? { title: p.title, description: p.promise } : {};
}

// The shell is shared by every path; the path itself streams in inside the Suspense boundary, as on the lesson pages.
export default function PathPage({ params }: PageProps<"/paths/[id]">) {
  return (
    <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8">
      <Link href="/paths" className="text-sm text-accent-2 hover:underline">
        ← All paths
      </Link>
      <Suspense fallback={<div className="mt-4 h-80 animate-pulse rounded-2xl bg-soft" />}>
        <PathBody params={params} />
      </Suspense>
    </div>
  );
}

async function PathBody({ params }: { params: PageProps<"/paths/[id]">["params"] }) {
  const { id } = await params;
  const p = getPath(id);
  if (!p) notFound();
  return (
    <>
      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-panel/60">
        <div className="h-1.5" style={{ background: p.color }} />
        <div className="p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-3xl" style={{ background: `${p.color}22` }} aria-hidden>
              {p.emoji}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider uppercase" style={{ color: p.color }}>
                Learning path
              </p>
              <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">{p.title}</h1>
            </div>
          </div>
          <p className="mt-4 text-lg text-foreground/80">{p.promise}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
            <dt className="font-semibold text-foreground/60">For you if</dt>
            <dd className="text-foreground/75">{p.forWho}</dd>
            <dt className="font-semibold text-foreground/60">Length</dt>
            <dd className="text-foreground/75">
              {p.steps.length} lessons and {pathMissions(p).length} missions, about {formatMinutes(pathMinutes(p))} of reading plus the missions
            </dd>
            <dt className="font-semibold text-foreground/60">What it skips</dt>
            <dd className="text-foreground/75">{p.skipped}</dd>
          </dl>
          <div className="mt-6 grid items-center gap-4 sm:grid-cols-[1fr_auto]">
            <PathBar id={p.id} color={p.color} />
            <PathAction id={p.id} color={p.color} />
          </div>
        </div>
      </div>

      <PathSteps id={p.id} />

      <p className="mt-10 text-sm text-foreground/60">
        Mark a lesson as complete at the bottom of its page, and tick a mission in the Playground, to move the path forward. Each
        module of the{" "}
        <Link href="/lessons" className="text-accent-2 hover:underline">
          course
        </Link>{" "}
        ends with a test you can take any time.
      </p>
    </>
  );
}
