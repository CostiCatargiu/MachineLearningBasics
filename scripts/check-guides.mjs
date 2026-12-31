// Checks the "How to use" guides (runs before each build):
//   - every interactive demo of the gallery has a guide, and every guide belongs to a demo
//   - every step of an example uses a verb that src/components/guide/runSteps.ts knows
//   - every link of a page example points to a lesson, a term, a path or an anchor that exists
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const problems = [];

const catalog = read("src/components/playground/gallery/catalog.ts");
const demos = new Set([...catalog.matchAll(/component: "(\w+)", kind: "demo"/g)].map((m) => m[1]));
const src = read("src/content/demoGuides.ts");
const guides = new Set([...src.matchAll(/^ {2}(\w+): \{$/gm)].map((m) => m[1]));
for (const d of demos) if (!guides.has(d)) problems.push(`${d} has no guide in src/content/demoGuides.ts`);
for (const g of guides) if (!demos.has(g)) problems.push(`the guide ${g} belongs to no demo of the gallery`);

let examples = 0;
for (const m of src.matchAll(/^ {8}steps: (\[.*\]),$/gm)) {
  examples++;
  for (const s of JSON.parse(m[1])) if (!/^(press .+|set .+ = .+|(un)?check .+|tap \w+ [\d.]+,[\d.]+|wait \d+|begin .+)$/.test(s)) problems.push(`unknown step "${s}"`);
}

const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`]));
// ids written in the components, in the data files, or built from them (uc-<id>, era-<id>)
const ids = new Set(walk("src").filter((f) => /\.tsx?$/.test(f)).flatMap((f) => [...read(f).matchAll(/\bid[=:]\s*"([\w-]+)"/g)].map((m) => m[1])));
for (const [, href] of read("src/content/pageGuides.ts").matchAll(/href: "([^"]+)"/g)) {
  const [page, anchor] = href.split("#");
  const slug = page.match(/^\/lessons\/([\w-]+)$/)?.[1];
  if (slug && !fs.existsSync(path.join(root, `src/content/lessons/${slug}.mdx`))) problems.push(`${href}: no such lesson`);
  const pathId = page.match(/^\/paths\/([\w-]+)$/)?.[1];
  if (pathId && !ids.has(pathId)) problems.push(`${href}: no such path`);
  if (anchor && !ids.has(anchor) && !ids.has(anchor.replace(/^uc-/, ""))) problems.push(`${href}: no such anchor`);
}

if (problems.length) {
  console.error(problems.map((p) => `Guides: ${p}`).join("\n"));
  process.exit(1);
}
console.log(`Guides: ${guides.size} demos, ${examples} ready-made examples, every link of the page guides exists.`);
