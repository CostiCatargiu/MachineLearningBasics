import { getDb } from "@/lib/db";
import { getUser, roleOf } from "@/lib/auth";
import { lessons } from "@/content/lessons";

type Row = { user_id: number; kind: string; item: string; score: number; total: number };

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Grade sheet for Excel: one row per student, columns per lesson. Teachers only. */
export async function GET(request: Request) {
  const user = getUser(request);
  if (!user || user.role !== "teacher") return new Response("Teachers only.", { status: 403 });

  const db = getDb();
  const students = (db.prepare("SELECT id, name, email FROM users ORDER BY name").all() as { id: number; name: string; email: string }[]).filter(
    (s) => roleOf(s.email) === "student",
  );
  const rows = db.prepare("SELECT user_id, kind, item, score, total FROM progress").all() as Row[];

  const header = ["Name", "E-mail", "Lessons done"];
  for (const l of lessons) header.push(`L${l.week} done`, `L${l.week} quiz %`, `L${l.week} exercises %`);
  const lines = [header.map(csvCell).join(",")];

  for (const s of students) {
    const mine = rows.filter((r) => r.user_id === s.id);
    const cells: (string | number)[] = [s.name, s.email];
    let done = 0;
    const perLesson: (string | number)[] = [];
    for (const l of lessons) {
      const isDone = mine.some((r) => r.kind === "lesson" && r.item === l.slug && r.score >= r.total);
      if (isDone) done++;
      const q = mine.filter((r) => r.kind === "quiz" && r.item.startsWith(l.slug + "/"));
      const e = mine.filter((r) => r.kind === "exercise" && r.item.startsWith(l.slug + "/"));
      perLesson.push(
        isDone ? "yes" : "",
        q.length ? Math.round((100 * q.reduce((a, r) => a + r.score, 0)) / q.reduce((a, r) => a + r.total, 0)) : "",
        e.length ? Math.round((100 * e.reduce((a, r) => a + r.score / r.total, 0)) / e.length) : "",
      );
    }
    cells.push(done, ...perLesson);
    lines.push(cells.map(csvCell).join(","));
  }

  // The BOM makes Excel open the file as UTF-8, so names with diacritics display correctly.
  return new Response("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ml-course-grades.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
