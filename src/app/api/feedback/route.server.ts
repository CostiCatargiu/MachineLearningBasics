import { getDb } from "@/lib/db";
import { getUser, json } from "@/lib/auth";
import { getLesson } from "@/content/lessons";

export async function POST(request: Request) {
  let body: { lesson?: string; mood?: string; message?: string; name?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, { status: 400 });
  }

  const lesson = String(body.lesson ?? "");
  if (!getLesson(lesson)) return json({ error: "Unknown lesson" }, { status: 400 });
  const user = getUser(request);
  const mood = body.mood === "confused" ? "confused" : "clear";
  const message = String(body.message ?? "").trim().slice(0, 2000);
  const name = user?.name ?? String(body.name ?? "").trim().slice(0, 80);

  getDb()
    .prepare("INSERT INTO feedback (user_id, lesson, mood, message, name) VALUES (?, ?, ?, ?, ?)")
    .run(user?.id ?? null, lesson, mood, message, name);
  return json({ ok: true }, { status: 201 });
}
