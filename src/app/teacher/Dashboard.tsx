"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { lessons } from "@/content/lessons";
import { useUser } from "@/lib/user";

type PerLesson = { done: boolean; quiz: [number, number]; exercise: [number, number] };
type Student = {
  id: number;
  name: string;
  email: string;
  lastActive: string;
  lessonsDone: number;
  perLesson: Record<string, PerLesson>;
  feedbackCount: number;
};
type LessonStat = {
  slug: string;
  title: string;
  week: number;
  completed: number;
  quizCorrectRate: number | null;
  exercisePassRate: number | null;
  exerciseAttempts: number;
  confused: number;
  clear: number;
};
type Feedback = { id: number; lesson: string; lessonTitle: string; mood: string; message: string; name: string; at: string };
type Overview = {
  students: Student[];
  lessons: LessonStat[];
  exercises: { item: string; students: number; passed: number; attempts: number }[];
  feedback: Feedback[];
  loadedAt: number;
};

const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);
const since = (iso: string, now: number) => {
  const d = (now - new Date(iso.replace(" ", "T") + "Z").getTime()) / 86400000;
  if (d < 1) return "today";
  if (d < 2) return "yesterday";
  return `${Math.floor(d)} days ago`;
};

function Bar({ value, max, color = "from-accent to-accent-2" }: { value: number; max: number; color?: string }) {
  return (
    <div className="h-2 w-24 overflow-hidden rounded-full bg-soft-strong">
      <div className={`h-full rounded-full bg-gradient-to-r ${color}`} style={{ width: `${max ? (100 * value) / max : 0}%` }} />
    </div>
  );
}

function cellColor(p?: PerLesson) {
  if (!p) return "bg-soft-strong";
  if (p.done) return "bg-emerald-500";
  if (p.quiz[1] || p.exercise[1]) return "bg-amber-400";
  return "bg-soft-strong";
}

export function Dashboard() {
  const { status, user } = useUser();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [fbFilter, setFbFilter] = useState<"all" | "confused">("all");

  useEffect(() => {
    if (user?.role !== "teacher") return;
    const load = () =>
      fetch("/api/teacher/overview", { cache: "no-store" })
        .then(async (r) => (r.ok ? setData({ ...(await r.json()), loadedAt: Date.now() }) : setError((await r.json()).error)))
        .catch(() => setError("Could not load the dashboard."));
    load();
    // Refresh every minute while the dashboard is open during class.
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, [user]);

  const students = useMemo(
    () =>
      (data?.students ?? []).filter(
        (s) => !query || s.name.toLowerCase().includes(query.toLowerCase()) || s.email.toLowerCase().includes(query.toLowerCase()),
      ),
    [data, query],
  );

  if (status === "loading") return <p className="text-foreground/60">Loading…</p>;
  if (!user)
    return (
      <p>
        Please{" "}
        <Link href="/login" className="text-accent-2 underline">
          sign in
        </Link>{" "}
        with a teacher account.
      </p>
    );
  if (user.role !== "teacher")
    return (
      <div className="rounded-xl border border-border bg-panel p-6">
        <h1 className="text-2xl font-bold">Instructors only</h1>
        <p className="mt-2 text-foreground/70">
          This page is for course instructors. Instructor accounts are the e-mail addresses listed in <code>TEACHER_EMAILS</code> in
          the site&apos;s <code>.env.local</code> file.
        </p>
      </div>
    );
  if (error) return <p className="text-red-300">{error}</p>;
  if (!data) return <p className="text-foreground/60">Loading the class…</p>;

  const n = data.students.length;
  const weekAgo = data.loadedAt - 7 * 86400000;
  const active = data.students.filter((s) => new Date(s.lastActive.replace(" ", "T") + "Z").getTime() > weekAgo).length;
  const avgDone = n ? data.students.reduce((a, s) => a + s.lessonsDone, 0) / n : 0;
  const confused = data.feedback.filter((f) => f.mood === "confused").length;
  const feedback = data.feedback.filter((f) => fbFilter === "all" || f.mood === "confused");

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold tracking-wider text-amber-300 uppercase">Instructor dashboard</p>
          <h1 className="text-3xl font-bold tracking-tight">Your learners</h1>
        </div>
        <a href="/api/teacher/export" className="rounded-lg border border-border bg-soft px-4 py-2 text-sm font-medium hover:bg-soft-strong">
          ⬇ Export grades (CSV for Excel)
        </a>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Learners", value: n, note: "with an account" },
          { label: "Active this week", value: active, note: n ? `${Math.round((100 * active) / n)}% of all learners` : "" },
          { label: "Lessons done (average)", value: avgDone.toFixed(1), note: `of ${lessons.length}` },
          { label: "“I'm confused” messages", value: confused, note: "read them below" },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-panel/60 p-5">
            <p className="text-sm text-foreground/60">{c.label}</p>
            <p className="mt-1 text-3xl font-bold">{c.value}</p>
            <p className="text-xs text-foreground/50">{c.note}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Lessons</h2>
        <div className="overflow-x-auto rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-soft text-left text-xs text-foreground/60 uppercase">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Lesson</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3">Quiz right</th>
                <th className="px-4 py-3">Exercises passed</th>
                <th className="px-4 py-3">Feedback</th>
              </tr>
            </thead>
            <tbody>
              {data.lessons.map((l) => (
                <tr key={l.slug} className="border-t border-border/60">
                  <td className="px-4 py-2.5 text-foreground/50">{l.week}</td>
                  <td className="px-4 py-2.5">
                    <Link href={`/lessons/${l.slug}`} className="hover:text-accent-2">
                      {l.title}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <Bar value={l.completed} max={n} />
                      <span className="font-mono text-xs text-foreground/60">
                        {l.completed}/{n}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs">{pct(l.quizCorrectRate)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">
                    {pct(l.exercisePassRate)}
                    {l.exerciseAttempts > 0 && <span className="ml-1 text-foreground/40">({l.exerciseAttempts} tries)</span>}
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    {l.clear > 0 && <span className="mr-2">👍 {l.clear}</span>}
                    {l.confused > 0 && <span className="font-semibold text-amber-300">🤔 {l.confused}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Learners</h2>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name or e-mail"
            className="w-64 rounded-lg border border-border bg-inset px-3 py-1.5 text-sm outline-none focus:border-accent"
          />
        </div>
        <p className="mb-3 flex flex-wrap gap-4 text-xs text-foreground/60">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-emerald-500" /> lesson done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-amber-400" /> started (quiz or exercise)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-soft-strong" /> not started
          </span>
        </p>
        {n === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-foreground/60">
            No learners with an account yet. People create one on the Sign in page; if you set an access code
            (CLASS_CODE), share it with them.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-soft text-left text-xs text-foreground/60 uppercase">
                <tr>
                  <th className="px-4 py-3">Learner</th>
                  <th className="px-4 py-3">Done</th>
                  <th className="px-4 py-3">Lessons 1–{lessons.length}</th>
                  <th className="px-4 py-3">Last active</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <Fragment key={s.id}>
                    <tr className="cursor-pointer border-t border-border/60 hover:bg-soft" onClick={() => setOpen(open === s.id ? null : s.id)}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium">{s.name}</p>
                        <p className="text-xs text-foreground/50">{s.email}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <Bar value={s.lessonsDone} max={lessons.length} color="from-emerald-500 to-emerald-400" />
                          <span className="font-mono text-xs">{s.lessonsDone}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex gap-1">
                          {lessons.map((l) => (
                            <span key={l.slug} title={`Lesson ${l.week}: ${l.title}`} className={`h-4 w-4 rounded-sm ${cellColor(s.perLesson[l.slug])}`} />
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-foreground/60">{since(s.lastActive, data.loadedAt)}</td>
                    </tr>
                    {open === s.id && (
                      <tr className="bg-inset">
                        <td colSpan={4} className="px-4 py-3">
                          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {lessons.map((l) => {
                              const p = s.perLesson[l.slug];
                              return (
                                <div key={l.slug} className="flex items-center justify-between gap-2 rounded-lg bg-panel px-3 py-2 text-xs">
                                  <span className="truncate">
                                    {l.week}. {l.title}
                                  </span>
                                  <span className="shrink-0 font-mono text-foreground/60">
                                    {p.done ? "✓ " : ""}
                                    quiz {p.quiz[1] ? `${p.quiz[0]}/${p.quiz[1]}` : "–"} · ex{" "}
                                    {p.exercise[1] ? `${Math.round((100 * p.exercise[0]) / p.exercise[1])}%` : "–"}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {data.exercises.length > 0 && (
        <section>
          <h2 className="mb-1 text-xl font-bold">Exercises by difficulty</h2>
          <p className="mb-3 text-sm text-foreground/60">Lowest pass rate first: good candidates to explain again in class.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {data.exercises.slice(0, 10).map((e) => (
              <div key={e.item} className="flex items-center justify-between rounded-xl border border-border bg-panel/60 px-4 py-2.5 text-sm">
                <span className="font-mono text-xs">{e.item}</span>
                <span className="text-xs text-foreground/60">
                  {e.passed}/{e.students} passed · {e.attempts} tries
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-bold">Feedback and questions</h2>
          <div className="flex rounded-lg bg-inset p-1 text-xs">
            {(["all", "confused"] as const).map((f) => (
              <button key={f} onClick={() => setFbFilter(f)} className={`rounded-md px-3 py-1 ${fbFilter === f ? "bg-panel shadow" : "text-foreground/60"}`}>
                {f === "all" ? "All" : "🤔 Confused only"}
              </button>
            ))}
          </div>
        </div>
        {feedback.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-foreground/60">No feedback yet.</p>
        ) : (
          <ul className="space-y-2">
            {feedback.map((f) => (
              <li key={f.id} className="rounded-xl border border-border bg-panel/60 px-4 py-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-foreground/55">
                  <span>{f.mood === "confused" ? "🤔" : "👍"}</span>
                  <span className="font-medium text-foreground/80">{f.name || "Anonymous"}</span>
                  <span>·</span>
                  <Link href={`/lessons/${f.lesson}`} className="hover:text-accent-2">
                    {f.lessonTitle}
                  </Link>
                  <span className="ml-auto">{since(f.at, data.loadedAt)}</span>
                </div>
                {f.message && <p className="mt-1.5 text-sm">{f.message}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
