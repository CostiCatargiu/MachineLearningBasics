// Runs YOLOX-nano (Megvii, Apache 2.0) and hands out the maps from inside it. The file yolox_nano_xray.onnx is the
// official network with extra outputs (scripts/build-xray.py). Runs in xray.worker.ts, or on the page as a fallback.
import { asset } from "@/lib/site";
import type { InferenceSession } from "onnxruntime-web";
import { WASM_URL, download, startRuntime } from "../../playground/live/runtime";
import type { Ort } from "../../playground/live/runtime";

export const SIDE = 416;
export const MODEL_URL = asset("/models/yolox/yolox_nano_xray.onnx");
export const MAP_NAMES = ["stem", "stage2", "stage3", "stage4", "stage5", "neck4", "p3", "p4", "p5"] as const;
export type MapName = (typeof MAP_NAMES)[number];
export type FeatureMap = { channels: number; side: number; data: Float32Array };
export type Look = { out: Float32Array; maps: Record<MapName, FeatureMap> | null; ms: number };

let ort: Ort | null = null;
let session: InferenceSession | null = null;
let loading: Promise<void> | null = null;

export function loadXray(onProgress: (loaded: number, total: number) => void): Promise<void> {
  loading ??= (async () => {
    const got = [0, 0];
    const size = [0, 0];
    const report = (i: number) => (a: number, b: number) => {
      got[i] = a;
      size[i] = b;
      onProgress(got[0] + got[1], size[0] && size[1] ? size[0] + size[1] : 0);
    };
    const [wasm, model] = await Promise.all([download(WASM_URL, report(0)), download(MODEL_URL, report(1))]);
    ort = await startRuntime(wasm);
    session = await ort.InferenceSession.create(model, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
  })().catch((e) => {
    loading = null;
    throw e;
  });
  return loading;
}

/** One pass over a 416 × 416 picture (RGBA). With maps = false only the answer is copied out, which is faster. */
export async function look(rgba: Uint8ClampedArray, maps: boolean): Promise<Look> {
  if (!ort || !session) throw new Error("The model is not loaded yet");
  const n = SIDE * SIDE;
  const chw = new Float32Array(3 * n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    chw[i] = rgba[p + 2];
    chw[n + i] = rgba[p + 1];
    chw[2 * n + i] = rgba[p];
  }
  const input = new ort.Tensor("float32", chw, [1, 3, SIDE, SIDE]);
  const t0 = performance.now();
  const got = await session.run({ images: input }, maps ? ["output", ...MAP_NAMES] : ["output"]);
  const ms = performance.now() - t0;
  const copy = (name: string) => Float32Array.from(got[name].data as Float32Array);
  const result: Look = { out: copy("output"), maps: null, ms };
  if (maps) result.maps = Object.fromEntries(MAP_NAMES.map((m) => [m, { channels: got[m].dims[1], side: got[m].dims[2], data: copy(m) }])) as Look["maps"];
  input.dispose();
  for (const t of Object.values(got)) t.dispose();
  return result;
}
