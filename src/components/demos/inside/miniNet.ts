// The small trained YOLO for pictures with shapes: five convolutions, 28,000 weights, at seven moments of its training.
// Trained with PyTorch by scripts/train-mini-yolo.py; the weights are stored as 8-bit integers.
import { asset } from "@/lib/site";
import { conv, silu } from "./conv";
import type { ConvShape } from "./conv";

export const MINI_SIDE = 64;
export const MINI_STRIDE = 8;
export const MINI_GRID = 8;
export const MINI_URL = asset("/models/mini-yolo.json");
/** After each layer: how many pixels of the picture one cell can depend on. */
export const SEES = [7, 11, 19, 35, 35];

type File = {
  layers: [number, number, number, number][];
  stages: { step: number; ap: number; ap75: number; loss: [number, number, number]; layers: { w: string; s: number[]; b: number[] }[] }[];
  curve: [number, number, number, number][];
};
export type Stage = { step: number; ap: number; ap75: number; loss: [number, number, number]; w: Float32Array[]; b: Float32Array[] };
export type Mini = { layers: ConvShape[]; stages: Stage[]; curve: [number, number, number, number][] };

let cached: Promise<Mini> | null = null;
export function loadMini(): Promise<Mini> {
  cached ??= fetch(MINI_URL)
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<File>;
    })
    .then((f) => ({
      layers: f.layers.map(([i, o, k, s]) => ({ in: i, out: o, k, s })),
      curve: f.curve,
      stages: f.stages.map((st) => ({
        step: st.step,
        ap: st.ap,
        ap75: st.ap75,
        loss: st.loss,
        b: st.layers.map((l) => Float32Array.from(l.b)),
        w: st.layers.map((l) => {
          const bin = atob(l.w);
          const per = bin.length / l.s.length;
          return Float32Array.from({ length: bin.length }, (_, i) => ((bin.charCodeAt(i) << 24) >> 24) * l.s[Math.floor(i / per)]);
        }),
      })),
    }))
    .catch((e) => {
      cached = null;
      throw e;
    });
  return cached;
}

export type MiniPass = { maps: Float32Array[]; sides: number[]; out: Float32Array };

/** Maps of one layer that are replaced by their average value, so they say nothing about the picture any more. */
export type Off = { layer: number; channels: number[]; mean: number[] };

/** One pass over a 3 × 64 × 64 picture with values from 0 to 1. */
export function passMini(net: Mini, stage: Stage, img: Float32Array, off?: Off | null): MiniPass {
  let x: Float32Array = Float32Array.from(img, (v) => v - 0.5);
  let n = MINI_SIDE;
  const maps: Float32Array[] = [];
  const sides: number[] = [];
  for (let i = 0; i < 4; i++) {
    x = silu(conv(x, n, net.layers[i], stage.w[i], stage.b[i]));
    n /= net.layers[i].s;
    if (off?.layer === i) off.channels.forEach((c, q) => x.fill(off.mean[q], c * n * n, (c + 1) * n * n));
    maps.push(x);
    sides.push(n);
  }
  return { maps, sides, out: conv(x, n, net.layers[4], stage.w[4], stage.b[4]) };
}
