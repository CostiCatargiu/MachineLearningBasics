// Drawing helpers for the lesson 23 demos. Geometry itself comes from src/lib/rotated.ts.
import type { Pt, RBox } from "@/lib/rotated";

export const DEG = Math.PI / 180;
export const toDeg = (r: number) => r / DEG;

/** Rounds to one decimal, so the SVG markup is the same on the server and in the browser. */
export const r1 = (v: number) => Math.round(v * 10) / 10;

export function pointsAttr(p: Pt[]): string {
  return p.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
}

/** Points given in the box's own axes (u along w, v along h) turned into image coordinates. */
export function place(b: RBox, local: Pt[]): Pt[] {
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return local.map(([u, v]) => [b.cx + u * c - v * s, b.cy + u * s + v * c]);
}

/** A ship seen from above: a hull with a pointed bow towards +w. */
export function shipShape(b: RBox): Pt[] {
  const hw = b.w / 2;
  const hh = b.h / 2;
  const bow = Math.min(b.h * 0.9, b.w / 3);
  return place(b, [
    [-hw, -hh * 0.8],
    [-hw + hh * 0.3, -hh],
    [hw - bow, -hh],
    [hw, 0],
    [hw - bow, hh],
    [-hw + hh * 0.3, hh],
    [-hw, hh * 0.8],
  ]);
}

/** A plane seen from above: fuselage along w, wings along h. */
export function planeShape(b: RBox): Pt[] {
  const L = b.w / 2;
  const S = b.h / 2;
  const f = b.h * 0.07; // half the fuselage width
  return place(b, [
    [L, 0],
    [L * 0.75, -f],
    [L * 0.2, -f],
    [-L * 0.15, -S],
    [-L * 0.35, -S],
    [-L * 0.15, -f],
    [-L * 0.75, -f],
    [-L * 0.95, -S * 0.38],
    [-L, -S * 0.38],
    [-L * 0.92, 0],
    [-L, S * 0.38],
    [-L * 0.95, S * 0.38],
    [-L * 0.75, f],
    [-L * 0.15, f],
    [-L * 0.35, S],
    [-L * 0.15, S],
    [L * 0.2, f],
    [L * 0.75, f],
  ]);
}

/** A car or truck seen from above: a rectangle with cut corners. */
export function vehicleShape(b: RBox): Pt[] {
  const hw = b.w / 2;
  const hh = b.h / 2;
  const k = Math.min(b.w, b.h) * 0.22;
  return place(b, [
    [-hw + k, -hh],
    [hw - k, -hh],
    [hw, -hh + k],
    [hw, hh - k],
    [hw - k, hh],
    [-hw + k, hh],
    [-hw, hh - k],
    [-hw, -hh + k],
  ]);
}

export function fmt(v: number, d = 1): string {
  const s = v.toFixed(d);
  return s === `-${(0).toFixed(d)}` ? (0).toFixed(d) : s;
}
