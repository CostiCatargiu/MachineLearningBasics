// Loads ONNX Runtime Web and a YOLOX model from this site (never from a CDN) and runs one frame.
// Runs inside the detector worker, or on the page if a worker cannot start.
import type * as OrtTypes from "onnxruntime-web";
import { decode, positionsFor } from "./postprocess";
import type { Cand } from "./postprocess";

type Ort = typeof OrtTypes;

export const RUNTIME_URL = "/ort/ort.wasm.bundle.min.mjs";
export const WASM_URL = "/ort/ort-wasm-simd-threaded.wasm";

export type Progress = { stage: "download" | "start"; loaded: number; total: number };
export type Loaded = {
  url: string;
  ms: number;
  bytes: number;
  inputName: string;
  outputName: string;
  inputShape: number[];
  outputShape: number[];
  /** The input side read from the model, in pixels. */
  input: number;
  /** The number of predictions in the model's output, read from the warm-up run. */
  positions: number;
};
export type Detected = { cands: Cand[]; pre: number; model: number; decode: number };

let ort: Ort | null = null;
let wasmBytes: Uint8Array | null = null;
let session: OrtTypes.InferenceSession | null = null;
let current: Loaded | null = null;
let loading: { url: string; promise: Promise<Loaded> } | null = null;
/** The frame being processed, so a model is never released in the middle of a run. */
let running: Promise<unknown> = Promise.resolve();

/** Downloads a file and reports the bytes received so far. */
async function download(url: string, onBytes: (loaded: number, total: number) => void): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`Could not download ${url} (HTTP ${res.status})`);
  const total = Number(res.headers.get("content-length")) || 0;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    onBytes(loaded, total);
  }
  const all = new Uint8Array(loaded);
  let at = 0;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return all;
}

const dims = (m: OrtTypes.InferenceSession.ValueMetadata) => (m.isTensor ? m.shape.map((d) => (typeof d === "number" ? d : -1)) : []);

async function start(url: string, hint: number, onProgress: (p: Progress) => void): Promise<Loaded> {
  const t0 = performance.now();
  // the runtime's WebAssembly (about 14 MB, only the first time) and the model download in parallel
  const got = [0, 0];
  const size = [0, 0];
  const needWasm = !wasmBytes;
  const report = (i: number) => (loaded: number, total: number) => {
    got[i] = loaded;
    size[i] = total;
    onProgress({ stage: "download", loaded: got[0] + got[1], total: size[1] && (size[0] || !needWasm) ? size[0] + size[1] : 0 });
  };
  const [wasm, model] = await Promise.all([wasmBytes ?? download(WASM_URL, report(0)), download(url, report(1))]);
  const fresh = wasmBytes ? 0 : wasm.length;
  wasmBytes = wasm;
  onProgress({ stage: "start", loaded: fresh + model.length, total: fresh + model.length });

  if (!ort) {
    const origin = self.location.origin;
    const mod = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ origin + RUNTIME_URL)) as Ort;
    // one thread: several threads need cross-origin isolation (COOP and COEP headers), which this site does not set
    mod.env.wasm.numThreads = 1;
    mod.env.wasm.proxy = false;
    mod.env.wasm.wasmPaths = `${origin}/ort/`;
    mod.env.wasm.wasmBinary = wasm;
    ort = mod;
  }
  // free the previous model before the next one takes its memory, after its last frame is done
  const old = session;
  session = null;
  current = null;
  await running;
  await old?.release();
  const s = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });

  // the input side from the model's metadata (1 × 3 × side × side); a dynamic size falls back to the hint
  const inputShape = dims(s.inputMetadata[0]);
  const side = inputShape.length === 4 && inputShape[2] > 0 && inputShape[2] === inputShape[3] ? inputShape[2] : hint;
  // one warm-up run, so the first real frame is not slower than the others; it also gives the output size
  const probe = new ort.Tensor("float32", new Float32Array(3 * side * side), [1, 3, side, side]);
  const out = await s.run({ [s.inputNames[0]]: probe });
  const y = out[s.outputNames[0]];
  const outputShape = [...y.dims];
  const positions = outputShape.length === 3 ? outputShape[1] : 0;
  probe.dispose();
  y.dispose();
  if (positions !== positionsFor(side)) {
    await s.release();
    throw new Error(`This model gives ${positions} predictions for a ${side} input; the detector expects ${positionsFor(side)}`);
  }
  session = s;
  current = {
    url,
    ms: performance.now() - t0,
    bytes: fresh + model.length,
    inputName: s.inputNames[0],
    outputName: s.outputNames[0],
    inputShape,
    outputShape,
    input: side,
    positions,
  };
  return current;
}

/** Loads the runtime and a model; asking again for the loaded model gives the same result. */
export function loadDetector(url: string, hint: number, onProgress: (p: Progress) => void): Promise<Loaded> {
  if (current?.url === url && session) return Promise.resolve(current);
  if (loading?.url === url) return loading.promise;
  const after = loading?.promise.catch(() => undefined) ?? Promise.resolve();
  const promise = after.then(() => start(url, hint, onProgress));
  const entry = { url, promise };
  loading = entry;
  promise.then(
    () => {
      if (loading === entry) loading = null;
    },
    () => {
      if (loading === entry) loading = null;
    },
  );
  return promise;
}

/**
 * Runs the loaded YOLOX model on a square RGBA picture that is already resized and padded with grey 114.
 * The released ONNX models take BGR values from 0 to 255 in channel-first order, with no mean or std.
 */
export async function detect(rgba: Uint8ClampedArray): Promise<Detected> {
  if (!ort || !session || !current) throw new Error("The detector is not loaded yet");
  const side = current.input;
  const n = side * side;
  if (rgba.length !== 4 * n) throw new Error(`The picture is not ${side} × ${side}`);
  const t0 = performance.now();
  const chw = new Float32Array(3 * n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    chw[i] = rgba[p + 2];
    chw[n + i] = rgba[p + 1];
    chw[2 * n + i] = rgba[p];
  }
  const input = new ort.Tensor("float32", chw, [1, 3, side, side]);
  const t1 = performance.now();
  const run = session.run({ [session.inputNames[0]]: input });
  running = run.catch(() => undefined);
  const out = await run;
  const t2 = performance.now();
  const y = out[session.outputNames[0]];
  const cands = decode(y.data as Float32Array, side);
  input.dispose();
  y.dispose();
  const t3 = performance.now();
  return { cands, pre: t1 - t0, model: t2 - t1, decode: t3 - t2 };
}
