import { getDb } from "@/lib/db";
import { createSession, hashPassword, json, roleOf, sessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string; classCode?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  const name = String(body.name ?? "").trim().slice(0, 80);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(body.password ?? "");

  if (!name) return json({ error: "Please enter your name." }, { status: 400 });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Please enter a valid e-mail address." }, { status: 400 });
  if (password.length < 8) return json({ error: "The password needs at least 8 characters." }, { status: 400 });

  // If CLASS_CODE is set in .env.local, only people who know it can create an account.
  const code = process.env.CLASS_CODE?.trim();
  if (code && String(body.classCode ?? "").trim() !== code && roleOf(email) !== "teacher") {
    return json({ error: "The access code is wrong. Ask your course instructor for it." }, { status: 403 });
  }

  const db = getDb();
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) {
    return json({ error: "An account with this e-mail already exists. Sign in instead." }, { status: 409 });
  }
  const hash = await hashPassword(password);
  const { lastInsertRowid } = db.prepare("INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)").run(email, name, hash);
  const id = Number(lastInsertRowid);
  const token = createSession(id);
  return json({ user: { id, email, name, role: roleOf(email) } }, { status: 201, cookie: sessionCookie(token, request) });
}
