// Copies the ONNX Runtime Web files the in-browser YOLO demo needs into public/ort/, so the site serves
// them itself (no CDN). Runs before every build; safe to run again.
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const src = path.join(root, "node_modules", "onnxruntime-web", "dist");
const out = path.join(root, "public", "ort");
const files = ["ort.wasm.bundle.min.mjs", "ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"];

mkdirSync(out, { recursive: true });
let copied = 0;
for (const f of files) {
  const from = path.join(src, f);
  const to = path.join(out, f);
  if (!existsSync(from)) throw new Error(`onnxruntime-web is missing ${f}; run npm install`);
  if (!existsSync(to) || statSync(to).size !== statSync(from).size) {
    copyFileSync(from, to);
    copied++;
  }
}
console.log(`ONNX Runtime: ${files.length} files in public/ort, ${copied} updated.`);
