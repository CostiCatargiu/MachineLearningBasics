// Runs the generated notebooks (public/notebooks) with the site's in-browser Python:
// setup, every code cell, and for each exercise the solution followed by its tests.
// PyTorch cells are skipped (they need Colab). Every test must print a check mark.
//   node scripts/check-notebooks.mjs [slug ...]      (BASE_URL defaults to http://localhost:3000)
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "notebooks");
const only = process.argv.slice(2);
const files = readdirSync(dir).filter((f) => f.endsWith(".ipynb") && (!only.length || only.some((s) => f.endsWith(`-${s}.ipynb`))));

const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage();
await page.goto(`${BASE}/playground`);
let failures = 0;

for (const f of files) {
  const nb = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
  const cells = nb.cells.filter((c) => c.cell_type === "code").map((c) => c.source.join(""));
  const program = [];
  let pendingTests = null;
  for (const c of cells) {
    if (/^\s*(import|from)\s+(torch|torchvision|tensorflow|keras|jax|ultralytics|onnxruntime|timm|albumentations)\b|^\s*!pip/m.test(c)) continue;
    if (c.startsWith("# Your code here")) continue;
    if (c.startsWith("# Run the tests")) {
      pendingTests = c;
      continue;
    }
    if (c.startsWith("#@title Solution")) {
      program.push(c, pendingTests ?? "");
      pendingTests = null;
      continue;
    }
    program.push(c);
  }
  const code = program.join("\n\n") + "\nimport matplotlib.pyplot as _plt\n_plt.close('all')\n";
  const out = await page.evaluate(
    (src) =>
      new Promise((resolve) => {
        const w = new Worker("/pyodide-worker.mjs", { type: "module" });
        let text = "";
        const t = setTimeout(() => resolve({ text, error: "timeout" }), 300000);
        w.onmessage = ({ data }) => {
          if (data.id !== 1) return;
          if (data.type === "stdout" || data.type === "stderr") text += data.text;
          if (data.type === "done" || data.type === "error") {
            clearTimeout(t);
            w.terminate();
            resolve({ text, error: data.type === "error" ? data.text : null });
          }
        };
        w.postMessage({ id: 1, code: src });
      }),
    code,
  );
  const pass = (out.text.match(/\u2705/g) ?? []).length;
  const bad = out.text.split("\n").filter((l) => l.startsWith("\u274c"));
  if (out.error || bad.length || pass === 0) {
    failures++;
    console.log(`✗ ${f}: ${pass} tests passed`);
    for (const b of bad) console.log(`    ${b}`);
    if (out.error) console.log(`    ${out.error.split("\n").slice(-4).join("\n    ")}`);
  } else console.log(`✓ ${f}: ${pass} tests passed`);
}
await browser.close();
console.log(failures ? `\n${failures} notebook(s) failed.` : "\nAll notebooks passed.");
process.exit(failures ? 1 : 0);
