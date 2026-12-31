import { lessons } from "@/content/lessons";

export async function GET() {
  return Response.json({ lessons });
}
