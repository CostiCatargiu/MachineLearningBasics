import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import { lessons } from "@/content/lessons";
import { glossary } from "@/content/glossary";
import { events } from "@/content/history";

export type SearchEntry = {
  kind: "section" | "term" | "history";
  title: string;
  heading?: string;
  href: string;
  text: string;
};

const DIR = path.join(process.cwd(), "src", "content", "lessons");

/** MDX to rough plain text: drop code, display math, components and markdown symbols. */
function toText(md: string) {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " ")
    .replace(/^(import|export)\s.*$/gm, " ")
    .replace(/<[A-Z][A-Za-z]*\b[\s\S]*?\/>/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, " ")
    .replace(/\\[a-zA-Z]+/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    .replace(/[$*_`#|>{}\\^]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Uses synchronous reads so the index is built once at build time and served as a static file.
function buildIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const lesson of lessons) {
    const file = path.join(DIR, `${lesson.slug}.mdx`);
    if (!existsSync(file)) continue;
    const src = readFileSync(file, "utf8");
    const slugger = new GithubSlugger();
    const parts = src.split(/^(#{2,3} .+)$/m);
    entries.push({ kind: "section", title: lesson.title, href: `/lessons/${lesson.slug}`, text: `${lesson.summary} ${toText(parts[0])}` });
    for (let i = 1; i < parts.length; i += 2) {
      const heading = parts[i].replace(/^#+\s*/, "").trim();
      const plain = toText(heading);
      entries.push({
        kind: "section",
        title: lesson.title,
        heading: plain,
        href: `/lessons/${lesson.slug}#${slugger.slug(plain)}`,
        text: toText(parts[i + 1] ?? ""),
      });
    }
  }
  for (const t of glossary) {
    entries.push({ kind: "term", title: t.term, href: `/glossary#${t.id}`, text: t.definition });
  }
  for (const e of events) {
    entries.push({ kind: "history", title: `${e.year}: ${e.title}`, href: `/history#${e.id}`, text: `${e.text} ${e.people ?? ""}` });
  }
  return entries;
}

export async function GET() {
  return Response.json(buildIndex());
}
