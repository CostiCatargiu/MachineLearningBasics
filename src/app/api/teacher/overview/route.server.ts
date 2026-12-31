import { getDb } from "@/lib/db";
import { getUser, json, roleOf } from "@/lib/auth";
import { lessons } from "@/content/lessons";

type Student = { id: number; name: string; email: string; created_at: string };
type Row = { user_id: number; kind: string; item: string; score: number; total: number; attempts: number; updated_at: string };
type Feedback = { id: number; user_id: number | null; lesson: string; mood: string; message: string; name: string; at: string };

/** Everything the teacher dashboard shows, in one request. Teachers only. */
export async function GET(request: Request) {
  const user = getUser(request);
  if (!user || user.role !== "teacher") return json({ error: "Teachers only." }, { status: 403 });

  const db = getDb();
  const students = (db.prepare("SELECT id, name, email, created_at FROM users ORDER BY name").all() as Student[]).filter(
    (s) => roleOf(s.email) === "student",
  );
  const rows = db.prepare("SELECT user_id, kind, item, score, total, attempts, updated_at FROM progress").all() as Row[];
  const feedback = db.prepare("SELECT * FROM feedback ORDER BY at DESC LIMIT 500").all() as Feedback[];

  const byStudent = new Map<number, Row[]>();
  for (const r of rows) byStudent.set(r.user_id, [...(byStudent.get(r.user_id) ?? []), r]);

  const lessonOf = (r: Row) => (r.kind === "lesson" ? r.item : r.item.split("/")[0]);

  const studentStats = students.map((s) => {
    const mine = byStudent.get(s.id) ?? [];
    const perLesson: Record<string, { done: boolean; quiz: [number, number]; exercise: [number, number] }> = {};
    for (const l of lessons) perLesson[l.slug] = { done: false, quiz: [0, 0], exercise: [0, 0] };
    let lastActive = s.created_at;
    for (const r of mine) {
      const p = perLesson[lessonOf(r)];
      if (r.updated_at > lastActive) lastActive = r.updated_at;
      if (!p) continue;
      if (r.kind === "lesson") p.done = r.score >= r.total;
      if (r.kind === "quiz") p.quiz = [p.quiz[0] + r.score, p.quiz[1] + r.total];
      if (r.kind === "exercise") p.exercise = [p.exercise[0] + r.score / r.total, p.exercise[1] + 1];
    }
    return {
      id: s.id,
      name: s.name,
      email: s.email,
      lastActive,
      lessonsDone: Object.values(perLesson).filter((p) => p.done).length,
      perLesson,
      feedbackCount: feedback.filter((f) => f.user_id === s.id).length,
    };
  });

  const lessonStats = lessons.map((l) => {
    const quiz = rows.filter((r) => r.kind === "quiz" && lessonOf(r) === l.slug);
    const ex = rows.filter((r) => r.kind === "exercise" && lessonOf(r) === l.slug);
    const fb = feedback.filter((f) => f.lesson === l.slug);
    return {
      slug: l.slug,
      title: l.title,
      week: l.week,
      completed: rows.filter((r) => r.kind === "lesson" && r.item === l.slug && r.score >= r.total).length,
      quizCorrectRate: quiz.length ? quiz.reduce((a, r) => a + r.score / r.total, 0) / quiz.length : null,
      exercisePassRate: ex.length ? ex.filter((r) => r.score >= r.total).length / ex.length : null,
      exerciseAttempts: ex.reduce((a, r) => a + r.attempts, 0),
      confused: fb.filter((f) => f.mood === "confused").length,
      clear: fb.filter((f) => f.mood === "clear").length,
    };
  });

  // Items each student struggles with: exercises not passed yet, most attempts first.
  const exercises = new Map<string, { item: string; students: number; passed: number; attempts: number }>();
  for (const r of rows.filter((r) => r.kind === "exercise")) {
    const e = exercises.get(r.item) ?? { item: r.item, students: 0, passed: 0, attempts: 0 };
    e.students++;
    if (r.score >= r.total) e.passed++;
    e.attempts += r.attempts;
    exercises.set(r.item, e);
  }

  return json(
    {
      students: studentStats,
      lessons: lessonStats,
      exercises: [...exercises.values()].sort((a, b) => a.passed / a.students - b.passed / b.students),
      feedback: feedback.map((f) => ({ ...f, lessonTitle: lessons.find((l) => l.slug === f.lesson)?.title ?? f.lesson })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
