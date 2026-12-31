import { clearedCookie, deleteSession, getToken, json } from "@/lib/auth";

export async function POST(request: Request) {
  const token = getToken(request);
  if (token) deleteSession(token);
  return json({ ok: true }, { cookie: clearedCookie });
}
