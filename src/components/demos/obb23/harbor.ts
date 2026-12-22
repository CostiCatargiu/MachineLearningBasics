// The harbor scene of RotatedNmsDemo: ships moored side by side at an angle, each with a few noisy
// candidate detections. All geometry comes from src/lib/rotated.ts.
import { enclosingBox, iouXYXY, nms, rotatedIoU, type RBox, type XYXY } from "@/lib/rotated";

export const HARBOR_W = 500;
export const HARBOR_H = 400;
export const SHIP_ANGLE = -45; // degrees: bows point up and to the right
export const SHIP_L = 170;
export const SHIP_B = 22;
export const SPACING = 30; // center to center, across the ships: a gap of 8 px between hulls
export const N_SHIPS = 6;

export type Candidate = { ship: number; box: RBox; up: XYXY; score: number };
export type Harbor = { ships: RBox[]; candidates: Candidate[] };

export function buildHarbor(rand: () => number): Harbor {
  const a = (SHIP_ANGLE * Math.PI) / 180;
  const u: [number, number] = [Math.cos(a), Math.sin(a)]; // along the ships
  const n: [number, number] = [-Math.sin(a), Math.cos(a)]; // across the ships
  const c0: [number, number] = [198, 146];
  const ships: RBox[] = [];
  for (let i = 0; i < N_SHIPS; i++) {
    const along = i % 2 ? 4 : -3;
    ships.push({ cx: c0[0] + i * SPACING * n[0] + along * u[0], cy: c0[1] + i * SPACING * n[1] + along * u[1], w: SHIP_L, h: SHIP_B, angle: a });
  }
  const jitter = (s: number) => (rand() * 2 - 1) * s;
  const candidates: Candidate[] = [];
  ships.forEach((s, i) => {
    const k = i % 3 === 1 ? 3 : 2;
    for (let j = 0; j < k; j++) {
      const box: RBox = {
        cx: s.cx + jitter(3),
        cy: s.cy + jitter(3),
        w: s.w * (1 + jitter(0.05)),
        h: s.h * (1 + jitter(0.08)),
        angle: s.angle + jitter(2.5) * (Math.PI / 180),
      };
      const score = Math.round((j === 0 ? 0.72 + rand() * 0.22 : 0.35 + rand() * 0.3) * 100) / 100;
      candidates.push({ ship: i, box, up: enclosingBox(box), score });
    }
  });
  return { ships, candidates };
}

export type NmsResult = { kept: number[]; found: number; duplicates: number };

export function runNms(h: Harbor, mode: "upright" | "rotated", thr: number): NmsResult {
  const scores = h.candidates.map((c) => c.score);
  const kept =
    mode === "upright"
      ? nms(h.candidates.map((c) => c.up), scores, thr, iouXYXY)
      : nms(h.candidates.map((c) => c.box), scores, thr, rotatedIoU);
  const shipsFound = new Set(kept.map((k) => h.candidates[k].ship));
  return { kept, found: shipsFound.size, duplicates: kept.length - shipsFound.size };
}

export type Pair = { a: number; b: number; sameShip: boolean; upright: number; rotated: number };

/** Candidate pairs from different ships with the highest upright IoU: the ones NMS may confuse. */
export function topPairs(h: Harbor, count: number): Pair[] {
  const out: Pair[] = [];
  for (let i = 0; i < h.candidates.length; i++)
    for (let j = i + 1; j < h.candidates.length; j++) {
      const A = h.candidates[i];
      const B = h.candidates[j];
      if (A.ship === B.ship) continue;
      out.push({ a: i, b: j, sameShip: false, upright: iouXYXY(A.up, B.up), rotated: rotatedIoU(A.box, B.box) });
    }
  return out.sort((p, q) => q.upright - p.upright).slice(0, count);
}
