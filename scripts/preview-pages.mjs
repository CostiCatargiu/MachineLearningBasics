// Serves out/ the way GitHub Pages does, so the static site can be tried before it is published:
// npm run build:pages, then npm run preview:pages. Set PORT for another port and PAGES_BASE_PATH as in build-pages.mjs.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "..", "out");
const base = process.env.PAGES_BASE_PATH ?? "/MachineLearningBasics";
const port = Number(process.env.PORT ?? 3200);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".woff2": "font/woff2" };
if (!existsSync(out)) throw new Error("out/ is missing. Run npm run build:pages first.");

createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const send = (file, status = 200) => {
    res.writeHead(status, { "Content-Type": types[path.extname(file)] ?? "application/octet-stream", "Content-Length": statSync(file).size });
    createReadStream(file).pipe(res);
  };
  const missing = () => send(path.join(out, "404.html"), 404);
  const go = (to) => res.writeHead(301, { Location: to + url.search }).end();
  let name;
  try {
    name = decodeURIComponent(url.pathname);
  } catch {
    return missing();
  }
  if (base && name === "/") return go(`${base}/`);
  if (base && name === base) return go(`${base}/`);
  if (!name.startsWith(`${base}/`)) return missing();
  const file = path.join(out, name.slice(base.length));
  if (file !== out && !file.startsWith(out + path.sep)) return missing();
  if (existsSync(file) && statSync(file).isFile()) return send(file);
  if (existsSync(path.join(file, "index.html"))) return name.endsWith("/") ? send(path.join(file, "index.html")) : go(`${url.pathname}/`);
  if (existsSync(`${file}.html`)) return send(`${file}.html`);
  missing();
}).listen(port, () => console.log(`Static site: http://localhost:${port}${base}/  (stop with Ctrl+C)`));
