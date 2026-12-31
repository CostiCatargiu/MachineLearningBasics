// Turns a picture into 384 numbers with the first layers of YOLOX-nano (Megvii, Apache 2.0). The layers are frozen:
// they were trained on 80 kinds of objects, and here they only describe what a picture looks like.
import { asset } from "@/lib/site";
import type { InferenceSession } from "onnxruntime-web";
import { WASM_URL, download, startRuntime } from "../live/runtime";
import type { Ort } from "../live/runtime";

export const SIDE = 224;
export const MODEL_URL = asset("/models/yolox/yolox_nano_features.onnx");
const MID = 128;
const DEEP = 256;
export const N_FEATURES = MID + DEEP;

/** vec: one average per feature map. mid and deep: the maps themselves, 128 of 14 × 14 and 256 of 7 × 7. */
export type Features = { vec: Float32Array; mid: Float32Array; deep: Float32Array; ms: number };

let ort: Ort | null = null;
let session: InferenceSession | null = null;
let loading: Promise<void> | null = null;

export function loadFeatures(onProgress: (loaded: number, total: number) => void): Promise<void> {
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

const mean = (maps: Float32Array, channels: number, cells: number, out: Float32Array, at: number) => {
  for (let c = 0; c < channels; c++) {
    let s = 0;
    for (let i = c * cells; i < (c + 1) * cells; i++) s += maps[i];
    out[at + c] = s / cells;
  }
};

/** The features of a 224 × 224 canvas. The network takes BGR values from 0 to 255, channel by channel. */
export async function extract(canvas: HTMLCanvasElement): Promise<Features> {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ort || !session || !ctx) throw new Error("The model is not loaded yet");
  const t0 = performance.now();
  const { data } = ctx.getImageData(0, 0, SIDE, SIDE);
  const n = SIDE * SIDE;
  const chw = new Float32Array(3 * n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    chw[i] = data[p + 2];
    chw[n + i] = data[p + 1];
    chw[2 * n + i] = data[p];
  }
  const input = new ort.Tensor("float32", chw, [1, 3, SIDE, SIDE]);
  const out = await session.run({ images: input });
  const mid = Float32Array.from(out.mid.data as Float32Array);
  const deep = Float32Array.from(out.deep.data as Float32Array);
  input.dispose();
  out.mid.dispose();
  out.deep.dispose();
  const vec = new Float32Array(N_FEATURES);
  mean(mid, MID, 196, vec, 0);
  mean(deep, DEEP, 49, vec, MID);
  return { vec, mid, deep, ms: performance.now() - t0 };
}
