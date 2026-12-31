import { connection } from "next/server";
import { json } from "@/lib/auth";

/** Public sign-up settings, so the form only asks for a class code when one is required. */
export async function GET() {
  // Read the setting at request time, not once at build time.
  await connection();
  return json({ classCodeRequired: Boolean(process.env.CLASS_CODE?.trim()) }, { headers: { "Cache-Control": "no-store" } });
}
