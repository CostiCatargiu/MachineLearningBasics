import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "mlc_session";
const SESSION_DAYS = 30;

export type Role = "student" | "teacher";
export type User = { id: number; email: string; name: string; role: Role };

/** Teachers are the e-mail addresses listed in TEACHER_EMAILS (comma separated) in .env.local. */
function roleOf(email: string): Role {
  const teachers = (process.env.TEACHER_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return teachers.includes(email.toLowerCase()) ? "teacher" : "student";
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [, saltHex, hashHex] = stored.split("$");
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(expected, actual);
}

export function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 24 * 3600 * 1000;
  getDb().prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expires);
  return token;
}

export function deleteSession(token: string) {
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function sessionCookie(token: string, request: Request) {
  // Secure only over HTTPS, so the site still works on http://localhost and on the lab network.
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 24 * 3600}${secure}`;
}

export const clearedCookie = `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;

function tokenFrom(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match?.[1];
}

/** The signed-in user for this request, or null. */
export function getUser(request: Request): User | null {
  const token = tokenFrom(request);
  if (!token) return null;
  const row = getDb()
    .prepare(
      "SELECT u.id, u.email, u.name, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?",
    )
    .get(token) as { id: number; email: string; name: string; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    deleteSession(token);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, role: roleOf(row.email) };
}

export function getToken(request: Request) {
  return tokenFrom(request);
}

export function json(data: unknown, init?: ResponseInit & { cookie?: string }) {
  const headers = new Headers(init?.headers);
  if (init?.cookie) headers.append("Set-Cookie", init.cookie);
  return Response.json(data, { ...init, headers });
}

export function unauthorized(message = "Please sign in.") {
  return Response.json({ error: message }, { status: 401 });
}

export { roleOf };
