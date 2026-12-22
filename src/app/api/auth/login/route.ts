import { getDb } from "@/lib/db";
import { createSession, json, roleOf, sessionCookie, verifyPassword } from "@/lib/auth";

// Simple brute-force protection: at most 10 failed attempts per e-mail in 10 minutes.
const failures = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid request." }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const now = Date.now();
  const recent = (failures.get(email) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= 10) {
    return json({ error: "Too many attempts. Wait a few minutes and try again." }, { status: 429 });
  }

  const row = getDb().prepare("SELECT id, name, password_hash FROM users WHERE email = ?").get(email) as
    | { id: number; name: string; password_hash: string }
    | undefined;
  if (!row || !(await verifyPassword(password, row.password_hash))) {
    failures.set(email, [...recent, now]);
    return json({ error: "Wrong e-mail or password." }, { status: 401 });
  }
  failures.delete(email);
  const token = createSession(row.id);
  return json({ user: { id: row.id, email, name: row.name, role: roleOf(email) } }, { cookie: sessionCookie(token, request) });
}
