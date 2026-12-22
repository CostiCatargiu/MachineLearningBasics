/* Runs Python (Pyodide) off the main thread so long programs don't freeze the page.
   All code cells on a page share this one interpreter, like cells in a notebook.
   Pyodide 314+ needs a module worker: create it with new Worker(url, { type: "module" }). */
const PYODIDE_VERSION = "314.0.8";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const post = (msg) => self.postMessage(msg);
const stage = (phase, text) => post({ type: "stage", phase, text });

// Wrap fetch so the page can show what is downloading and how much has arrived.
const realFetch = self.fetch.bind(self);
self.fetch = async (input, init) => {
  const res = await realFetch(input, init);
  if (!res.ok || !res.body) return res;
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const file = decodeURIComponent(url.split("?")[0].split("/").pop() || url);
  let loaded = 0;
  let last = 0;
  post({ type: "download", file, loaded, done: false });
  const reader = res.body.getReader();
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const { done, value } = await reader.read();
        if (done) {
          post({ type: "download", file, loaded, done: true });
          controller.close();
          return;
        }
        loaded += value.byteLength;
        const now = Date.now();
        if (now - last > 120) {
          last = now;
          post({ type: "download", file, loaded, done: false });
        }
        controller.enqueue(value);
      } catch (err) {
        controller.error(err);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
};

const SETUP = `
import os, warnings
os.environ["MPLBACKEND"] = "AGG"
warnings.filterwarnings("ignore", message=".*non-interactive.*")

def __collect_figures():
    import sys
    if "matplotlib.pyplot" not in sys.modules:
        return []
    import io, base64
    import matplotlib.pyplot as plt
    out = []
    for n in plt.get_fignums():
        buf = io.BytesIO()
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            plt.figure(n).savefig(buf, format="png", dpi=110, bbox_inches="tight")
        out.append(base64.b64encode(buf.getvalue()).decode())
    plt.close("all")
    return out

def __grade(__tests_src):
    """Runs exercise tests. Tests call check(condition_or_lambda, message); returns JSON results."""
    import json
    results = []
    def check(cond, msg="check"):
        try:
            ok = bool(cond() if callable(cond) else cond)
        except Exception as e:
            ok = False
            msg = f"{msg}  [{type(e).__name__}: {e}]"
        results.append({"ok": ok, "msg": msg})
    def close(a, b, tol=1e-6):
        import numpy as np
        return bool(np.allclose(np.asarray(a, dtype=float), np.asarray(b, dtype=float), atol=tol, rtol=tol))
    env = dict(globals())
    env.update(check=check, close=close)
    try:
        exec(__tests_src, env)
    except Exception as e:
        results.append({"ok": False, "msg": f"The tests stopped early: {type(e).__name__}: {e}"})
    return json.dumps(results)
`;

const ready = (async () => {
  stage("runtime", "Downloading the Python runtime");
  let loadPyodide;
  try {
    ({ loadPyodide } = await import(INDEX_URL + "pyodide.mjs"));
  } catch (err) {
    throw new Error(`Could not download Python from cdn.jsdelivr.net (${err && err.message ? err.message : err}).`);
  }
  stage("runtime", "Starting Python");
  const py = await loadPyodide({ indexURL: INDEX_URL });
  // matplotlib has no screen in a worker: render to PNG with Agg and send images back.
  py.runPython(SETUP);
  stage("ready", "Python is ready");
  return py;
})();

ready.catch((err) => stage("error", String(err && err.message ? err.message : err)));

// Package loads run one after another, so the status shown is always the current one.
let packageQueue = Promise.resolve();
let queued = 0;
function loadImports(py, code, onError, warm = false) {
  queued++;
  const job = packageQueue.then(async () => {
    try {
      await py.loadPackagesFromImports(code, {
        messageCallback: (m) => {
          if (m.startsWith("Loading ")) stage("packages", m);
        },
        errorCallback: (m) => onError && onError(m),
      });
      if (warm) warmImports(py, code);
    } finally {
      queued--;
      if (queued === 0) stage("ready", "Python is ready");
    }
  });
  packageQueue = job.catch(() => {});
  return job;
}

// The first "import matplotlib.pyplot" takes seconds because it builds a font list.
// Doing the imports in the background makes the student's first Run fast.
function warmImports(py, code) {
  const names = py.pyodide_py.code.find_imports(code).toJs();
  if (!names.length) return;
  stage("packages", `Preparing ${names.join(", ")}`);
  py.globals.set("__warm_names", names);
  py.runPython(`
import importlib
for _name in __warm_names:
    try:
        importlib.import_module("matplotlib.pyplot" if _name == "matplotlib" else _name)
    except Exception:
        pass
del __warm_names
`);
}

self.onmessage = async ({ data }) => {
  if (data.type === "preload") {
    try {
      await loadImports(await ready, data.code, null, true);
    } catch {
      // The error is reported when the code actually runs.
    }
    return;
  }

  const { id, code } = data;
  const send = (msg) => post({ id, ...msg });
  let py;
  try {
    py = await ready;
  } catch (err) {
    send({ type: "error", text: String(err && err.message ? err.message : err) });
    return;
  }

  py.setStdout({ batched: (text) => send({ type: "stdout", text: text + "\n" }) });
  py.setStderr({ batched: (text) => send({ type: "stderr", text: text + "\n" }) });

  try {
    await loadImports(py, code, (m) => send({ type: "stderr", text: m + "\n" }));
    send({ type: "status", text: "Running…" });
    const result = await py.runPythonAsync(code);
    let resultText;
    if (result !== undefined) {
      if (result && typeof result.toString === "function" && result.destroy) {
        resultText = result.toString();
        result.destroy();
      } else {
        resultText = String(result);
      }
    }
    const figs = py.globals.get("__collect_figures")();
    const images = figs.toJs();
    figs.destroy();
    send({ type: "done", result: resultText, images });
  } catch (err) {
    // Show only the Python traceback, not the JavaScript wrapper lines.
    let text = String(err && err.message ? err.message : err);
    const idx = text.indexOf("Traceback");
    if (idx > 0) text = text.slice(idx);
    send({ type: "error", text });
  }
};
