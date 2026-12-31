"use client";

import { STATIC_SITE } from "@/lib/site";
import Link from "next/link";
import { lessons, modules } from "@/content/lessons";
import { isLessonDone, useRecords, type Records } from "@/lib/progress";
import { useUser } from "@/lib/user";
import { ModuleTestsSection, PathsSection } from "@/components/tests/TestsAndPaths";

function summarize(records: Records, slug: string, kind: "quiz" | "exercise") {
  const items = Object.entries(records).filter(([k]) => k.startsWith(`${kind}:${slug}/`));
  if (!items.length) return null;
  if (kind === "quiz") {
    const s = items.reduce((a, [, r]) => a + r.score, 0);
    const t = items.reduce((a, [, r]) => a + r.total, 0);
    return { label: `${s}/${t}`, pct: s / t };
  }
  const passed = items.filter(([, r]) => r.score >= r.total).length;
  return { label: `${passed}/${items.length} passed`, pct: passed / items.length };
}

function Pill({ v }: { v: { label: string; pct: number } | null }) {
  if (!v) return <span className="text-foreground/30">–</span>;
  const color = v.pct >= 0.99 ? "text-emerald-300 bg-emerald-400/10" : v.pct >= 0.5 ? "text-amber-300 bg-amber-400/10" : "text-red-300 bg-red-400/10";
  return <span className={`rounded-md px-2 py-0.5 font-mono text-xs ${color}`}>{v.label}</span>;
}

export function AccountView() {
  const { status, user } = useUser();
  const records = useRecords();
  const done = lessons.filter((l) => isLessonDone(records, l.slug)).length;
  const exercises = Object.entries(records).filter(([k]) => k.startsWith("exercise:"));
  const passed = exercises.filter(([, r]) => r.score >= r.total).length;
  const quizzes = Object.entries(records).filter(([k]) => k.startsWith("quiz:"));
  const quizRight = quizzes.filter(([, r]) => r.score >= r.total).length;

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">{user ? `Hi, ${user.name.split(" ")[0]}` : "My progress"}</h1>
      {status !== "loading" && !user && (
        <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          {STATIC_SITE ? (
            "Your progress is saved in this browser only. It stays here until you clear the data of this site."
          ) : (
            <>
              You are not signed in, so this progress is saved in this browser only.{" "}
              <Link href="/login" className="font-semibold underline">
                Sign in
              </Link>{" "}
              to keep it on every device.
            </>
          )}
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Lessons completed", value: `${done} / ${lessons.length}` },
          { label: "Exercises passed", value: `${passed} / ${exercises.length || 0}` },
          { label: "Quiz questions right", value: `${quizRight} / ${quizzes.length || 0}` },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-panel/60 p-5">
            <p className="text-sm text-foreground/60">{c.label}</p>
            <p className="mt-1 text-3xl font-bold">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 overflow-x-auto rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-soft text-left text-xs text-foreground/60 uppercase">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Lesson</th>
              <th className="px-4 py-3">Done</th>
              <th className="px-4 py-3">Quiz</th>
              <th className="px-4 py-3">Exercises</th>
            </tr>
          </thead>
          <tbody>
            {modules.map((m) => (
              <ModuleRows key={m.id} moduleId={m.id} title={m.title} color={m.color} records={records} />
            ))}
          </tbody>
        </table>
      </div>

      <ModuleTestsSection records={records} />
      <PathsSection />
    </>
  );
}

function ModuleRows({ moduleId, title, color, records }: { moduleId: string; title: string; color: string; records: Records }) {
  return (
    <>
      <tr>
        <td colSpan={5} className="border-t border-border bg-soft/50 px-4 py-2 text-xs font-semibold tracking-wider uppercase" style={{ color }}>
          {title}
        </td>
      </tr>
      {lessons
        .filter((l) => l.module === moduleId)
        .map((l) => (
          <tr key={l.slug} className="border-t border-border/60">
            <td className="px-4 py-2.5 text-foreground/50">{l.week}</td>
            <td className="px-4 py-2.5">
              <Link href={`/lessons/${l.slug}`} className="hover:text-accent-2">
                {l.emoji} {l.title}
              </Link>
            </td>
            <td className="px-4 py-2.5">{isLessonDone(records, l.slug) ? <span className="text-emerald-300">✓</span> : <span className="text-foreground/30">–</span>}</td>
            <td className="px-4 py-2.5">
              <Pill v={summarize(records, l.slug, "quiz")} />
            </td>
            <td className="px-4 py-2.5">
              <Pill v={summarize(records, l.slug, "exercise")} />
            </td>
          </tr>
        ))}
    </>
  );
}
