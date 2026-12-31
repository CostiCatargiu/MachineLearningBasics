// Checks the Procedures lab of the Playground: for every procedure, with its default settings, every "Try this"
// example and every option of its controls, the numbers of the animation must match the Python code shown next to it.
//   node scripts/check-procedures.mjs [id ...]     (needs python3 or python with NumPy)
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "node_modules", ".cache", "check-procedures");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const src = path.join(root, "src", "components");
const files = [...readdirSync(path.join(src, "playground", "proc")).filter((f) => /^(types|meta|kit|cnn|detection|classify|train|language|generative|yolo|stages|procedures)\.tsx?$/.test(f)).map((f) => path.join(src, "playground", "proc", f)), path.join(src, "diagrams", "palette.ts")];
for (const f of files) {
  const js = ts.transpileModule(readFileSync(f, "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  writeFileSync(path.join(out, path.basename(f).replace(/\.tsx?$/, ".mjs")), js.replace(/from "(?:\.\.?\/)+(?:diagrams\/)?(\w+)"/g, 'from "./$1.mjs"'));
}
const { PROCEDURES } = await import(pathToFileURL(path.join(out, "procedures.mjs")));
const { readCode } = await import(pathToFileURL(path.join(out, "types.mjs")));

const only = process.argv.slice(2);
const cases = [];
let bad = 0;
const fail = (m) => {
  bad++;
  console.log(`✗ ${m}`);
};
for (const p of PROCEDURES.filter((q) => !only.length || only.includes(q.id))) {
  const sets = [{}, ...p.tries.map((t) => t.set), ...p.controls.flatMap((c) => (c.kind === "choice" ? c.options.map(([v]) => ({ [c.id]: v })) : [{ [c.id]: c.min }, { [c.id]: c.max }]))];
  for (const s of sets) {
    const params = { ...p.defaults, ...s };
    const { frames, result } = p.run(params);
    const code = readCode(p.code(params));
    const name = `${p.id} ${JSON.stringify(s)}`;
    for (const f of frames) {
      if (!(f.at in code.at)) fail(`${name}: no code line is tagged #@${f.at}`);
      if (/NaN|undefined|Infinity/.test(f.note + JSON.stringify(f.vars ?? []))) fail(`${name}: bad text "${f.note}"`);
      if (f.ask && (new Set(f.ask.options).size !== f.ask.options.length || f.ask.options.length < 2)) fail(`${name}: weak question "${f.ask.q}" ${JSON.stringify(f.ask.options)}`);
    }
    if (!frames.some((f) => f.ask) && !Object.keys(s).length) fail(`${name}: no question for Predict mode`);
    for (const l of code.lines) if (l.length > 76) fail(`${name}: code line of ${l.length} characters: ${l}`);
    cases.push({ name, code: code.text, check: p.check, result, frames: frames.length });
  }
}
writeFileSync(path.join(out, "cases.json"), JSON.stringify(cases));
writeFileSync(
  path.join(out, "run.py"),
  `import json, io, contextlib, sys, os
import numpy as np
bad = 0
for c in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "cases.json"), encoding="utf8")):
    env = {}
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(c["code"], env)
        env["np"] = np
        got = np.asarray(eval(c["check"], env), dtype=float).ravel()
        want = np.asarray(c["result"], dtype=float)
        if not buf.getvalue().strip(): raise ValueError("the code prints nothing")
        if got.shape != want.shape or not np.allclose(got, want, atol=1e-6): raise ValueError(f"animation {want.round(4).tolist()} but Python {got.round(4).tolist()}")
    except Exception as e:
        bad += 1
        print("x", c["name"], type(e).__name__, e)
print(len(cases) if "cases" in globals() else "", "done,", bad, "bad")
sys.exit(1 if bad else 0)
`.replace('print(len(cases) if "cases" in globals() else "", "done,", bad, "bad")\n', ""),
);
let r;
for (const py of ["python3", "python"]) {
  r = spawnSync(py, [path.join(out, "run.py")], { encoding: "utf8" });
  if (!r.error) break;
}
process.stdout.write((r.stdout ?? "") + (r.stderr ?? ""));
if (r.error || r.status) bad++;
console.log(bad ? "\nProcedures: problems found." : `Procedures: ${PROCEDURES.length} procedures, ${cases.length} settings, animation and Python agree.`);
process.exit(bad ? 1 : 0);
