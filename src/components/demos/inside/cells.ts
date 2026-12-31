// Reading the 3,549 answers of YOLOX-nano one by one.
import { STRIDES, VALUES } from "../../playground/live/postprocess";
import type { Cand } from "../../playground/live/postprocess";
import { SIDE } from "./xrayEngine";

export type Level = 0 | 1 | 2;
export const GRIDS = STRIDES.map((s) => SIDE / s);
const FIRST = [0, GRIDS[0] ** 2, GRIDS[0] ** 2 + GRIDS[1] ** 2];
export const N_CELLS = FIRST[2] + GRIDS[2] ** 2;

export type Cell = { index: number; level: Level; gx: number; gy: number };
export const cellAt = (level: Level, gx: number, gy: number): Cell => ({ index: FIRST[level] + gy * GRIDS[level] + gx, level, gx, gy });
export function cellOf(index: number): Cell {
  const level: Level = index >= FIRST[2] ? 2 : index >= FIRST[1] ? 1 : 0;
  const i = index - FIRST[level];
  return { index, level, gx: i % GRIDS[level], gy: Math.floor(i / GRIDS[level]) };
}

export type Answer = Cand & { cell: Cell; raw: [number, number, number, number]; obj: number; top: { cls: number; p: number }[] };

/** Everything one cell says: 4 numbers for the box, 1 for "there is an object", 80 for the classes. */
export function answerOf(out: Float32Array, index: number): Answer {
  const cell = cellOf(index);
  const o = index * VALUES;
  const stride = STRIDES[cell.level];
  const raw = [out[o], out[o + 1], out[o + 2], out[o + 3]] as Answer["raw"];
  const obj = out[o + 4];
  const top = Array.from({ length: VALUES - 5 }, (_, c) => ({ cls: c, p: out[o + 5 + c] }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 3);
  const cx = (raw[0] + cell.gx) * stride;
  const cy = (raw[1] + cell.gy) * stride;
  const w = Math.exp(raw[2]) * stride;
  const h = Math.exp(raw[3]) * stride;
  return { cell, raw, obj, top, x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, cls: top[0].cls, score: obj * top[0].p };
}

/** All 3,549 answers as boxes, in the order of the cells. */
export function allBoxes(out: Float32Array): (Cand & { index: number })[] {
  const boxes: (Cand & { index: number })[] = [];
  for (let i = 0; i < N_CELLS; i++) {
    const c = cellOf(i);
    const o = i * VALUES;
    const s = STRIDES[c.level];
    let cls = 0;
    for (let k = 1; k < VALUES - 5; k++) if (out[o + 5 + k] > out[o + 5 + cls]) cls = k;
    const cx = (out[o] + c.gx) * s;
    const cy = (out[o + 1] + c.gy) * s;
    const w = Math.exp(out[o + 2]) * s;
    const h = Math.exp(out[o + 3]) * s;
    boxes.push({ index: i, x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, cls, score: out[o + 4] * out[o + 5 + cls] });
  }
  return boxes;
}
