// Checks that the Playground gallery ("All lesson demos") lists every demo and diagram the lessons use.
// Run: node scripts/check-gallery.mjs. Fails when a lesson uses a component that the gallery catalogue
// or its registry does not have, or when the gallery points at a component no lesson uses.
import { readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const read = (p) => readFileSync(path.join(root, p), "utf8").replace(/\r\n/g, "\n");
const SKIP = /^(Callout|Columns|Column|Cards|Card|Steps|Step|KeyIdeas|UseCases|UseCase|Exercise|Starter|Solution|Tests|Hint|Quiz|CodeCell|Term|Figure|Tex|ColabButton|YouTube|Analogy|Compare|InShort|Reference)$/;

const slugs = [...read("src/content/lessons.ts").matchAll(/slug: "([^"]+)"/g)].map((m) => m[1]);
const used = new Map();
for (const slug of slugs) {
  let inCode = false;
  for (const line of read(`src/content/lessons/${slug}.mdx`).split("\n")) {
    if (/^```/.test(line)) inCode = !inCode;
    if (inCode) continue;
    const m = line.match(/^\s*<([A-Z]\w+)\b/);
    if (m && !SKIP.test(m[1]) && !used.has(m[1])) used.set(m[1], slug);
  }
}

const catalog = new Set([...read("src/components/playground/gallery/catalog.ts").matchAll(/component: "(\w+)"/g)].map((m) => m[1]));
const registry = new Set([...read("src/components/playground/gallery/registry.tsx").matchAll(/^\s+(\w+): dynamic\(/gm)].map((m) => m[1]));

const problems = [];
for (const [c, slug] of used) {
  if (!catalog.has(c)) problems.push(`${c} (lesson ${slug}) is missing from gallery/catalog.ts`);
  if (!registry.has(c)) problems.push(`${c} (lesson ${slug}) is missing from gallery/registry.tsx`);
}
for (const c of catalog) if (!used.has(c)) problems.push(`${c} is in the gallery but no lesson uses it`);

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Gallery: all ${used.size} lesson demos and diagrams are listed.`);
