import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getModule, lessonsOf, modules } from "@/content/lessons";
import { moduleTests } from "@/content/moduleTests";
import { PageGuide } from "@/components/guide/PageGuide";
import { PAGE_GUIDES } from "@/content/pageGuides";
import { ModuleTest } from "@/components/tests/ModuleTest";

export function generateStaticParams() {
  return modules.filter((m) => moduleTests[m.id]?.length).map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/lessons/module/[moduleId]/test">): Promise<Metadata> {
  const { moduleId } = await params;
  const m = getModule(moduleId);
  return m ? { title: `Module test: ${m.title}`, description: `Check what you learned in the module ${m.title}.` } : {};
}

export default function ModuleTestPage({ params }: PageProps<"/lessons/module/[moduleId]/test">) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
      <Link href="/lessons" className="text-sm text-accent-2 hover:underline">
        ← Course
      </Link>
      <Suspense fallback={<div className="mt-4 h-96 animate-pulse rounded-2xl bg-soft" />}>
        <TestBody params={params} />
      </Suspense>
    </div>
  );
}

async function TestBody({ params }: { params: PageProps<"/lessons/module/[moduleId]/test">["params"] }) {
  const { moduleId } = await params;
  const m = getModule(moduleId);
  if (!m || !moduleTests[moduleId]?.length) notFound();
  const ls = lessonsOf(moduleId);
  const n = modules.findIndex((x) => x.id === moduleId) + 1;
  return (
    <>
      <p className="mt-4 text-xs font-semibold tracking-wider uppercase" style={{ color: m.color }}>
        Module {n} test · lessons {ls[0].week} to {ls[ls.length - 1].week}
      </p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">{m.title}</h1>
      <p className="mt-3 text-foreground/70">
        One question or more on each lesson of the module. Your best score is saved.
      </p>
      <PageGuide id="test" what="this test" {...PAGE_GUIDES.test} className="mt-5" />
      <ModuleTest moduleId={moduleId} color={m.color} />
    </>
  );
}
