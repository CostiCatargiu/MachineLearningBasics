import { getUser, json } from "@/lib/auth";

export async function GET(request: Request) {
  return json({ user: getUser(request) }, { headers: { "Cache-Control": "no-store" } });
}
