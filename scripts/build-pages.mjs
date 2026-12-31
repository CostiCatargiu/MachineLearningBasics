// Builds the static version of the site for GitHub Pages into out/. The workflow .github/workflows/pages.yml runs it on
// GitHub; run "npm run build:pages" to try it on your computer, then "npm run preview:pages" to open it.
// PAGES_BASE_PATH is the folder of the site: "/MachineLearningBasics" for https://<user>.github.io/MachineLearningBasics/.
// The workflow sets it to what GitHub reports; it is empty for a custom domain.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const next = path.join(root, ".next");
const out = path.join(root, "out");
const base = process.env.PAGES_BASE_PATH ?? "/MachineLearningBasics";

for (const dir of [next, out]) rmSync(dir, { recursive: true, force: true });
const run = spawnSync("npm run build", { cwd: root, stdio: "inherit", shell: true, env: { ...process.env, GITHUB_PAGES: "true", PAGES_BASE_PATH: base } });
if (run.status !== 0) process.exit(run.status ?? 1);

// Without this file GitHub may leave out folders that start with "_", such as _next.
writeFileSync(path.join(out, ".nojekyll"), "");
for (const f of ["index.html", "404.html", "lessons/index.html", "api/search-index"]) if (!existsSync(path.join(out, f))) throw new Error(`out/${f} is missing`);
// The normal site must not start from this build: "npm run build" or start.bat makes a new one.
rmSync(next, { recursive: true, force: true });

const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
const bytes = files.reduce((a, f) => a + statSync(path.join(f.parentPath, f.name)).size, 0);
console.log(`\nStatic site: ${files.length} files, ${Math.round(bytes / 1e6)} MB in out/, for the address ${base || "/"}`);
