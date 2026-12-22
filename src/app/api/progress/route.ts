import { getDb } from "@/lib/db";
import { getUser, json, unauthorized } from "@/lib/auth";

const KINDS = new Set(["lesson", "quiz", "exercise", "test"]);

type Incoming = { kind?: string; item?: string; score?: number; total?: number; mode?: string };

export async function GET(request: Request) {
  const user = getUser(request);
  if (!user) return unauthorized();
  const rows = getDb()
    .prepare("SELECT kind, item, score, total, attempts, updated_at FROM progress WHERE user_id = ?")
    .all(user.id);
  return json({ records: rows }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * Body: { records: [{ kind, item, score, total, mode }] }
 * mode "best" keeps the highest score (exercises, lessons); mode "first" keeps the first answer (quizzes).
 */
export async function POST(request: Request) {
  const user = getUser(request);
  if (!user) return unauthorized();
  let body: { records?: Incoming[] };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  const records = Array.isArray(body.records) ? body.records.slice(0, 500) : [];
  const db = getDb();
  const best = db.prepare(`
    INSERT INTO progress (user_id, kind, item, score, total) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, kind, item) DO UPDATE SET
      score = max(score, excluded.score),
      total = excluded.total,
      attempts = attempts + 1,
      updated_at = datetime('now')
  `);
  const first = db.prepare(`
    INSERT INTO progress (user_id, kind, item, score, total) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (user_id, kind, item) DO NOTHING
  `);
  let saved = 0;
  for (const r of records) {
    const kind = String(r.kind ?? "");
    const item = String(r.item ?? "").slice(0, 200);
    const score = Number(r.score);
    const total = Number(r.total);
    if (!KINDS.has(kind) || !item || !Number.isFinite(score) || !Number.isFinite(total) || total <= 0) continue;
    (r.mode === "first" ? first : best).run(user.id, kind, item, Math.max(0, Math.min(score, total)), total);
    saved++;
  }
  return json({ saved });
}
