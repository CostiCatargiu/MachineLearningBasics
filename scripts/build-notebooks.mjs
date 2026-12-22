// Turns every lesson into a Google Colab notebook: public/notebooks/<NN>-<slug>.ipynb.
// Runs before `next build` (npm "prebuild") and can be run by hand: node scripts/build-notebooks.mjs
// A notebook has the lesson's numbered sections with the first paragraph of each, every code cell,
// every exercise (instructions, starter, tests, hints and a hidden solution) and the PyTorch examples
// that only run in Colab. Files are rewritten only when their content changes.
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { lessons } from "../src/content/lessons.ts";
import { objectives } from "../src/content/objectives.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "notebooks");
const SITE = process.env.SITE_URL ?? "";

export const notebookFile = (l) => `${String(l.week).padStart(2, "0")}-${l.slug}.ipynb`;

const lines = (s) => s.split("\n").map((l, i, a) => (i < a.length - 1 ? l + "\n" : l));
const md = (s) => ({ cell_type: "markdown", metadata: {}, source: lines(s.trim()) });
const code = (s, meta = {}) => ({ cell_type: "code", execution_count: null, metadata: meta, outputs: [], source: lines(s.replace(/\s+$/, "")) });

/** Removes the common indentation of a block of lines. */
function dedent(text) {
  const ls = text.replace(/^\n+/, "").replace(/\s+$/, "").split("\n");
  const ind = Math.min(...ls.filter((l) => l.trim()).map((l) => /^ */.exec(l)[0].length));
  return ls.map((l) => l.slice(ind)).join("\n");
}

/** MDX prose to notebook markdown: keeps text, math and links, drops components. */
function prose(s) {
  return s
    .replace(/<Term[^>]*>(.*?)<\/Term>/gs, "$1")
    .replace(/<kbd>(.*?)<\/kbd>/g, "`$1`")
    .replace(/\]\(\/(lessons|glossary|history)([^)]*)\)/g, (_, a, b) => `](${SITE}/${a}${b})`)
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Plain code blocks that go into the notebook: code written for Colab (PyTorch, TensorFlow, Keras, JAX, pip installs).
export const COLAB_ONLY = /colab|^\s*(import|from)\s+(torch|torchvision|tensorflow|keras|jax|ultralytics|onnxruntime|timm|albumentations)\b|^\s*!pip/im;
const frameworkOf = (c) =>
  /\b(import|from)\s+(tensorflow|keras)\b/.test(c) ? "TensorFlow / Keras" : /\b(import|from)\s+(torch|torchvision)\b/.test(c) ? "PyTorch" : "Colab";

const fenceRe = /```python[^\n]*\n([\s\S]*?)\n\s*```/;
const firstFence = (s) => {
  const m = fenceRe.exec(s);
  return m ? dedent(m[1]) : "";
};

const SETUP = `# Setup: run this cell first.
# numpy and matplotlib are already installed in Colab; PyTorch too, for the cells that need it.
import numpy as np
import matplotlib.pyplot as plt

def check(cond, msg="check"):
    """Used by the exercise tests: prints one line per test."""
    try:
        ok = bool(cond() if callable(cond) else cond)
    except Exception as e:
        ok, msg = False, f"{msg}  [{type(e).__name__}: {e}]"
    print(("\\u2705 " if ok else "\\u274c ") + msg)
    return ok

def close(a, b, tol=1e-6):
    """True when two numbers or arrays are equal up to a small tolerance."""
    return bool(np.allclose(np.asarray(a, dtype=float), np.asarray(b, dtype=float), atol=tol, rtol=tol))`;

function buildNotebook(lesson) {
  const src = readFileSync(path.join(root, "src", "content", "lessons", `${lesson.slug}.mdx`), "utf8").replace(/\r\n/g, "\n");
  const url = SITE ? `${SITE}/lessons/${lesson.slug}` : "";
  const goals = objectives[lesson.slug] ?? [];
  const cells = [
    md(
      `# Lesson ${lesson.week}: ${lesson.title}\n\n${lesson.summary}\n\n` +
        (goals.length ? `**In this lesson you will**\n\n${goals.map((g) => `- ${g}`).join("\n")}\n\n` : "") +
        `This notebook has the code of the lesson: the examples, the exercises with their tests, and the PyTorch examples that do not run in the browser. ` +
        (url ? `The explanations and interactive demos are in the [lesson on the website](${url}).` : `The explanations and interactive demos are in the lesson on the website.`) +
        `\n\nRun the cells from top to bottom with **Shift + Enter**.`,
    ),
    code(SETUP),
  ];

  // Split the lesson into blocks we care about, in order.
  const blockRe = /^(## .+)$|^<CodeCell title="([^"]*)"[^>]*>\n([\s\S]*?)^<\/CodeCell>|^<Exercise id="([^"]+)" title="([^"]*)">\n([\s\S]*?)^<\/Exercise>|^([ \t]*)```python\n([\s\S]*?)\n[ \t]*```/gm;
  let section = 0;
  let sectionTitle = "";
  let pendingIntro = "";
  const counts = { code: 0, exercises: 0, colab: 0 };
  let last = 0;
  const flushIntro = () => {
    if (pendingIntro) cells.push(md(pendingIntro));
    pendingIntro = "";
  };
  for (const m of src.matchAll(blockRe)) {
    last = m.index + m[0].length;
    if (m[1]) {
      flushIntro();
      section++;
      sectionTitle = m[1].slice(3).trim();
      // First paragraph of the section that is plain text, as a short introduction.
      const after = src.slice(last).split(/\n\n+/).map((p) => p.trim()).find((p) => p && !p.startsWith("<") && !p.startsWith("```") && !p.startsWith("|") && !p.startsWith("#") && !p.startsWith("$$"));
      pendingIntro = `## ${lesson.week}.${section} ${sectionTitle}` + (after ? `\n\n${prose(after)}` : "") + (url ? `\n\n[Read this section on the website](${url}#${slugOf(sectionTitle)})` : "");
      continue;
    }
    if (m[2] !== undefined) {
      flushIntro();
      const c = firstFence(m[3]);
      if (!c) continue;
      cells.push(md(`**${m[2]}**`));
      cells.push(code(c));
      counts.code++;
      continue;
    }
    if (m[4] !== undefined) {
      flushIntro();
      const body = m[6];
      const part = (name) => {
        const r = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, "g");
        return [...body.matchAll(r)].map((x) => x[1]);
      };
      const instructions = body.replace(/<(Starter|Tests|Solution|Hint)>[\s\S]*?<\/\1>/g, "");
      const hints = part("Hint").map((h) => prose(h));
      const starter = firstFence(part("Starter")[0] ?? "");
      const tests = firstFence(part("Tests")[0] ?? "");
      const solution = firstFence(part("Solution")[0] ?? "");
      cells.push(md(`### ✏️ Exercise: ${m[5]}\n\n${prose(instructions)}`));
      cells.push(code(`# Your code here\n${starter}`));
      if (tests) cells.push(code(`# Run the tests: every line should start with a green check\n${tests}`));
      if (hints.length) cells.push(md(`**Hints**\n\n${hints.map((h, i) => `${i + 1}. ${h}`).join("\n")}`));
      if (solution) cells.push(code(`#@title Solution (double-click to show the code) { display-mode: "form" }\n${solution}`, { cellView: "form" }));
      counts.exercises++;
      continue;
    }
    if (m[8] !== undefined) {
      const c = dedent(m[8]);
      // Plain code blocks are only reading examples, except the ones written for Colab.
      if (!COLAB_ONLY.test(c)) continue;
      flushIntro();
      const needsPhoto = /read_image\(|Image\.open\(/.test(c);
      cells.push(
        md(
          `**${frameworkOf(c)} example** (this one needs Colab, it does not run in the browser).` +
            (needsPhoto ? ` Upload a photo with the folder icon on the left, then put its file name in the code.` : ""),
        ),
      );
      cells.push(code(c));
      counts.colab++;
    }
  }
  flushIntro();
  if (url) cells.push(md(`---\nNext: back to the [lesson](${url}) for the key ideas and the quiz.`));

  const nb = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      colab: { provenance: [], toc_visible: true },
      kernelspec: { name: "python3", display_name: "Python 3" },
      language_info: { name: "python" },
    },
    cells,
  };
  return { json: JSON.stringify(nb, null, 1) + "\n", counts, sections: section };
}

// Same algorithm as github-slugger, which rehype-slug uses for heading ids.
function slugOf(title) {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

mkdirSync(outDir, { recursive: true });
const wanted = new Set();
let changed = 0;
for (const l of lessons) {
  const file = notebookFile(l);
  wanted.add(file);
  const { json, counts, sections } = buildNotebook(l);
  JSON.parse(json);
  const target = path.join(outDir, file);
  if (!existsSync(target) || readFileSync(target, "utf8") !== json) {
    writeFileSync(target, json);
    changed++;
  }
  if (process.argv.includes("--verbose"))
    console.log(`${file.padEnd(36)} ${sections} sections, ${counts.code} code, ${counts.exercises} exercises, ${counts.colab} PyTorch`);
}
for (const f of readdirSync(outDir)) if (f.endsWith(".ipynb") && !wanted.has(f)) unlinkSync(path.join(outDir, f));
console.log(`Notebooks: ${lessons.length} lessons, ${changed} updated.`);
