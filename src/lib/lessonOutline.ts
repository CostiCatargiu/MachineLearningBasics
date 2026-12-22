import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { lessons } from "@/content/lessons";

export type OutlineSection = { id: string; title: string };

/**
 * The h2 sections of a lesson, read from its MDX source at build time.
 * Ids are made the same way rehype-slug makes them: one slugger per document,
 * fed every heading in order, so repeated titles get the same -1, -2 suffixes.
 */
export function lessonOutline(slug: string): OutlineSection[] {
  const file = path.join(process.cwd(), "src", "content", "lessons", `${slug}.mdx`);
  if (!existsSync(file)) return [];
  const slugger = new GithubSlugger();
  const sections: OutlineSection[] = [];
  let fence = false;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const id = slugger.slug(m[2]);
    if (m[1].length === 2) sections.push({ id, title: m[2] });
  }
  return sections;
}

/** Outline of every lesson, keyed by slug. */
export function courseOutline(): Record<string, OutlineSection[]> {
  return Object.fromEntries(lessons.map((l) => [l.slug, lessonOutline(l.slug)]));
}
