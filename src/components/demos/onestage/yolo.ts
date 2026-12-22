import { type Box, area, intersection, jitter, nms } from "../detection/geometry";
import { seeded } from "../ui";
import { AMBER, CYAN, GREEN, PINK, center, type Obj } from "./scene";

// A simulated YOLOv1-style detector on a 448 × 448 image: what a trained network might output for every cell.

export const IMG = 448;
export const HORIZON = 200;
export const CLASS_NAMES = ["car", "person", "dog"];
export const CLASS_COLORS = [CYAN, PINK, AMBER, "#94a3b8"];

export type SceneObj = Obj & { cls: number };

export const OBJECTS: SceneObj[] = [
  { kind: "car", name: "car", cls: 0, box: { x1: 30, y1: 236, x2: 250, y2: 362 }, color: CYAN },
  { kind: "car", name: "small car", cls: 0, box: { x1: 356, y1: 176, x2: 404, y2: 206 }, color: GREEN },
  { kind: "person", name: "person", cls: 1, box: { x1: 282, y1: 190, x2: 318, y2: 334 }, color: PINK },
  { kind: "dog", name: "dog", cls: 2, box: { x1: 286, y1: 292, x2: 346, y2: 338 }, color: AMBER },
];

export type Pred = {
  /** Box in image pixels, clipped to the image. */
  box: Box;
  /** The raw YOLO numbers: x, y relative to the cell, w, h relative to the image. */
  x: number;
  y: number;
  w: number;
  h: number;
  conf: number;
  /** Cell index r * S + c and the predictor index inside the cell. */
  cell: number;
  b: number;
  label: number;
  score: number;
};

export type CellOut = {
  r: number;
  c: number;
  /** Probabilities for car, person, dog and "all other classes" (0 when C = 3). */
  probs: number[];
  label: number;
  /** Indices of the objects whose center lies in this cell, largest first. */
  owners: number[];
  preds: Pred[];
};

const r2 = (v: number) => Math.round(v * 100) / 100;
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function cellOf(x: number, y: number, S: number) {
  return { r: clamp(Math.floor((y * S) / IMG), 0, S - 1), c: clamp(Math.floor((x * S) / IMG), 0, S - 1) };
}

export function predict(S: number, B: number, C: number): CellOut[] {
  const cs = IMG / S;
  const centers = OBJECTS.map((o) => center(o.box));
  const cells: CellOut[] = [];
  for (let r = 0; r < S; r++) {
    for (let c = 0; c < S; c++) {
      const seed = 11 + S * 7919 + r * 613 + c * 101;
      const cellBox: Box = { x1: c * cs, y1: r * cs, x2: (c + 1) * cs, y2: (r + 1) * cs };
      const owners = OBJECTS.map((_, i) => i)
        .filter((i) => {
          const k = cellOf(centers[i].x, centers[i].y, S);
          return k.r === r && k.c === c;
        })
        .sort((a, b) => area(OBJECTS[b].box) - area(OBJECTS[a].box));
      const near = OBJECTS.map((o, i) => {
        const inter = intersection(cellBox, o.box);
        return { i, f: inter ? area(inter) / area(cellBox) : 0 };
      })
        .filter((n) => !owners.includes(n.i) && n.f > 0.2)
        .sort((a, b) => b.f - a.f);

      // Class probabilities, conditional on "there is an object here".
      const pr = seeded(seed + 3);
      const wts = [0.03 + 0.12 * pr(), 0.03 + 0.12 * pr(), 0.03 + 0.12 * pr(), C > 3 ? 0.04 + 0.1 * pr() * Math.log10(C) : 0];
      if (owners.length === 1) wts[OBJECTS[owners[0]].cls] += 3.2;
      else if (owners.length >= 2) {
        wts[OBJECTS[owners[0]].cls] += 1.9;
        wts[OBJECTS[owners[1]].cls] += 1.35;
      } else if (near.length > 0) wts[OBJECTS[near[0].i].cls] += 0.5 + 1.5 * near[0].f;
      else wts[Math.floor(pr() * 3)] += 0.3;
      const sum = wts.reduce((a, b) => a + b, 0);
      const probs = wts.map((v) => r2(v / sum));
      const label = probs.slice(0, 3).indexOf(Math.max(...probs.slice(0, 3)));

      const rand = seeded(seed);
      const preds: Pred[] = [];
      for (let b = 0; b < B; b++) {
        let box: Box;
        let conf: number;
        if (b < owners.length) {
          box = jitter(OBJECTS[owners[b]].box, rand, 0.05);
          conf = 0.78 + 0.18 * rand();
        } else if (owners.length > 0) {
          box = jitter(OBJECTS[owners[0]].box, rand, 0.4);
          conf = 0.06 + 0.2 * rand();
        } else if (near.length > 0) {
          box = jitter(OBJECTS[near[0].i].box, rand, 0.25);
          conf = (0.1 + 0.45 * rand()) * Math.min(1, near[0].f + 0.15);
        } else {
          const bw = IMG * (0.08 + 0.3 * rand());
          const bh = IMG * (0.08 + 0.3 * rand());
          const cx = cellBox.x1 + cs * rand();
          const cy = cellBox.y1 + cs * rand();
          box = { x1: cx - bw / 2, y1: cy - bh / 2, x2: cx + bw / 2, y2: cy + bh / 2 };
          conf = 0.01 + 0.07 * rand();
        }
        // YOLO keeps each predicted center inside its own cell.
        const w = box.x2 - box.x1;
        const h = box.y2 - box.y1;
        const cx = clamp((box.x1 + box.x2) / 2, cellBox.x1 + 0.5, cellBox.x2 - 0.5);
        const cy = clamp((box.y1 + box.y2) / 2, cellBox.y1 + 0.5, cellBox.y2 - 0.5);
        if (owners.length === 0 && near.length > 0) {
          // A neighbour cell that would have to move the center far is unsure: lower confidence.
          const shift = Math.hypot(cx - (box.x1 + box.x2) / 2, cy - (box.y1 + box.y2) / 2) / Math.max(w, h);
          conf *= Math.max(0.15, 1 - 4 * shift);
        }
        const clipped: Box = {
          x1: Math.round(clamp(cx - w / 2, 0, IMG)),
          y1: Math.round(clamp(cy - h / 2, 0, IMG)),
          x2: Math.round(clamp(cx + w / 2, 0, IMG)),
          y2: Math.round(clamp(cy + h / 2, 0, IMG)),
        };
        const cf = r2(conf);
        preds.push({
          box: clipped,
          x: r3((cx - cellBox.x1) / cs),
          y: r3((cy - cellBox.y1) / cs),
          w: r3(w / IMG),
          h: r3(h / IMG),
          conf: cf,
          cell: r * S + c,
          b,
          label,
          score: r2(cf * probs[label]),
        });
      }
      cells.push({ r, c, probs, label, owners, preds });
    }
  }
  return cells;
}

/** Score threshold, then NMS separately for each class. Returns indices into the flat list of predictions. */
export function postprocess(all: Pred[], threshold: number, nmsIou = 0.5) {
  const passed = all.map((_, i) => i).filter((i) => all[i].score >= threshold);
  const kept: number[] = [];
  for (let k = 0; k < 3; k++) {
    const idx = passed.filter((i) => all[i].label === k);
    const keep = nms(
      idx.map((i) => all[i].box),
      idx.map((i) => all[i].score),
      nmsIou,
    );
    kept.push(...keep.map((j) => idx[j]));
  }
  kept.sort((a, b) => all[b].score - all[a].score);
  return { passed, kept };
}

/** Cells that hold the centers of two or more objects. */
export function collisions(S: number) {
  const seen = new Map<string, number[]>();
  OBJECTS.forEach((o, i) => {
    const p = center(o.box);
    const k = cellOf(p.x, p.y, S);
    const key = `${k.r},${k.c}`;
    seen.set(key, [...(seen.get(key) ?? []), i]);
  });
  return [...seen.entries()]
    .filter(([, v]) => v.length > 1)
    .map(([key, v]) => {
      const [r, c] = key.split(",").map(Number);
      return { r, c, objects: v };
    });
}
