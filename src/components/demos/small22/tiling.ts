// Helpers for TilingDemo: a seeded aerial street scene of 1920 × 1080 pixels, tile grids and a stated teaching rule for "detected".
import { seeded } from "../ui";

export const FRAME_W = 1920;
export const FRAME_H = 1080;
export const MODEL_INPUT = 640;
/** Teaching rule, not a measured detector: found when the shorter side after resizing is at least this many pixels. */
export const MIN_SIDE = 12;
/** Teaching rule: a cut object is found in a tile only if at least this share of its area is inside the tile, as a partial box. */
export const MIN_VISIBLE = 0.4;

export type Obj = { id: number; kind: "person" | "car" | "truck"; x: number; y: number; w: number; h: number; color: string };

const CAR_COLORS = ["#e5e7eb", "#ef4444", "#3b82f6", "#111827", "#f59e0b", "#9ca3af", "#10b981"];

/** Roads of the scene, in frame pixels: [x, y, w, h]. */
export const ROADS: [number, number, number, number][] = [
  [0, 300, 1920, 90],
  [0, 760, 1920, 80],
  [590, 0, 90, 1080],
  [1250, 0, 80, 1080],
];

/** Parks and roofs between the roads: [x, y, w, h, fill]. */
export const BLOCKS: [number, number, number, number, string][] = [
  [40, 40, 500, 220, "#4d7c4f"],
  [730, 40, 470, 220, "#8a7f72"],
  [1380, 40, 500, 220, "#6b7280"],
  [40, 440, 500, 280, "#8a7f72"],
  [730, 440, 470, 280, "#4d7c4f"],
  [1380, 440, 500, 280, "#7c6f64"],
  [40, 880, 500, 170, "#6b7280"],
  [730, 880, 470, 170, "#8a7f72"],
  [1380, 880, 500, 170, "#4d7c4f"],
];

function makeScene(): Obj[] {
  const rand = seeded(22);
  const out: Obj[] = [];
  const add = (kind: Obj["kind"], x: number, y: number, w: number, h: number, color: string) => {
    const o = { id: out.length, kind, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), color };
    const clash = out.some((p) => o.x < p.x + p.w + 6 && p.x < o.x + o.w + 6 && o.y < p.y + p.h + 6 && p.y < o.y + o.h + 6);
    if (!clash) out.push(o);
  };
  // two trucks, large enough to be found even in the resized full frame
  add("truck", 860, 318, 120, 40, "#f8fafc");
  add("truck", 1460, 790, 130, 42, "#fde68a");
  // cars on the vertical roads
  add("car", 610, 520, 15, 30, "#ef4444");
  add("car", 1272, 140, 15, 30, "#3b82f6");
  add("car", 1272, 600, 16, 32, "#e5e7eb");
  // people standing right on common tile borders (x = 640, x = 1280)
  add("person", 630, 470, 18, 18, "#fbbf24");
  add("person", 1272, 1000, 16, 16, "#f472b6");
  // cars along the two horizontal roads, about 26 to 44 pixels long
  for (const lanes of [[318, 350], [775, 805]]) {
    for (const lane of lanes) {
      let x = 60 + rand() * 120;
      while (x < 1840) {
        const w = 26 + Math.floor(rand() * 19);
        add("car", x, lane, w, Math.round(w * 0.5), CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)]);
        x += w + 150 + rand() * 260;
      }
    }
  }
  // people in parks and on pavements, 9 to 20 pixels across
  const spots: [number, number, number, number][] = [
    [40, 40, 500, 220],
    [730, 440, 470, 280],
    [1380, 880, 500, 170],
    [0, 395, 1920, 30],
    [0, 845, 1920, 25],
  ];
  for (const [sx, sy, sw, sh] of spots) {
    const n = sw > 1000 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const d = 9 + Math.floor(rand() * 12);
      add("person", sx + 10 + rand() * (sw - 20 - d), sy + 5 + rand() * Math.max(sh - 10 - d, 1), d, d, ["#f472b6", "#fbbf24", "#22d3ee", "#a78bfa"][i % 4]);
    }
  }
  return out;
}

export const SCENE: Obj[] = makeScene();

export function tileStarts(length: number, tile: number, overlap: number): number[] {
  if (length <= tile) return [0];
  const step = tile - overlap;
  const starts: number[] = [];
  for (let s = 0; s + tile <= length; s += step) starts.push(s);
  if (starts[starts.length - 1] + tile < length) starts.push(length - tile);
  return starts;
}

export type Tile = { x: number; y: number; size: number };
export type RawBox = { obj: number; x: number; y: number; w: number; h: number; full: boolean; cut: boolean };

export type Result = {
  tiles: Tile[];
  nx: number;
  ny: number;
  runs: number;
  raw: RawBox[];
  found: Set<number>;
  foundByTiles: number;
  foundByFull: number;
  cutMissed: number[];
  /** Objects that no single tile contains whole. */
  cut: number[];
};

function overlap(a: RawBox, b: RawBox) {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

/**
 * Greedy merge of the raw boxes, largest first (a stand-in for the score). A box is dropped when it overlaps a kept box by
 * more than 0.5, measured as IoU (plain NMS) or as intersection over the smaller box (IOS, as SAHI's default merge).
 */
export function mergeBoxes(raw: RawBox[], metric: "iou" | "ios"): RawBox[] {
  const sorted = [...raw].sort((a, b) => b.w * b.h - a.w * a.h);
  const kept: RawBox[] = [];
  for (const b of sorted) {
    const dup = kept.some((k) => {
      const inter = overlap(k, b);
      const denom = metric === "iou" ? k.w * k.h + b.w * b.h - inter : Math.min(k.w * k.h, b.w * b.h);
      return inter / denom > 0.5;
    });
    if (!dup) kept.push(b);
  }
  return kept;
}

export function runTiling(tile: number, overlapPct: number, withFull: boolean): Result {
  const overlap = Math.round((tile * overlapPct) / 100);
  const xs = tileStarts(FRAME_W, tile, overlap);
  const ys = tileStarts(FRAME_H, tile, overlap);
  const tiles: Tile[] = [];
  for (const y of ys) for (const x of xs) tiles.push({ x, y, size: tile });
  const scale = MODEL_INPUT / tile;
  const raw: RawBox[] = [];
  const byTiles = new Set<number>();
  const cutMissed: number[] = [];
  const cut: number[] = [];
  for (const o of SCENE) {
    let bestVisible = 0;
    for (const t of tiles) {
      const x0 = Math.max(o.x, t.x);
      const y0 = Math.max(o.y, t.y);
      const x1 = Math.min(o.x + o.w, t.x + t.size);
      const y1 = Math.min(o.y + o.h, t.y + t.size);
      if (x1 <= x0 || y1 <= y0) continue;
      const vis = ((x1 - x0) * (y1 - y0)) / (o.w * o.h);
      bestVisible = Math.max(bestVisible, vis);
      if (vis >= MIN_VISIBLE && Math.min(x1 - x0, y1 - y0) * scale >= MIN_SIDE) {
        raw.push({ obj: o.id, x: x0, y: y0, w: x1 - x0, h: y1 - y0, full: false, cut: vis < 0.999 });
        byTiles.add(o.id);
      }
    }
    if (bestVisible < 0.999) cut.push(o.id);
    // lost only because every tile cuts it: big enough when whole, but no tile sees enough of it
    if (!byTiles.has(o.id) && bestVisible < 0.999 && Math.min(o.w, o.h) * scale >= MIN_SIDE) cutMissed.push(o.id);
  }
  const fullScale = MODEL_INPUT / FRAME_W;
  const byFull = new Set<number>();
  if (withFull) {
    for (const o of SCENE) {
      if (Math.min(o.w, o.h) * fullScale >= MIN_SIDE) {
        raw.push({ obj: o.id, x: o.x, y: o.y, w: o.w, h: o.h, full: true, cut: false });
        byFull.add(o.id);
      }
    }
  }
  const found = new Set<number>([...byTiles, ...byFull]);
  return {
    tiles,
    nx: xs.length,
    ny: ys.length,
    runs: tiles.length + (withFull ? 1 : 0),
    raw,
    found,
    foundByTiles: byTiles.size,
    foundByFull: byFull.size,
    cutMissed,
    cut,
  };
}
