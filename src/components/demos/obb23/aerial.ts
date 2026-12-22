// A procedural aerial tile for AerialObbDemo: roads, a parking lot with angled cars, planes on an apron,
// ships at a quay and round storage tanks, each with a ground-truth oriented box.
import { enclosingBox, polygonArea, type Pt, type RBox } from "@/lib/rotated";
import { planeShape, shipShape, vehicleShape } from "./shapes";

export const TILE = 640;
export const CLASSES = ["plane", "ship", "storage tank", "small vehicle", "large vehicle"] as const;
export type ClassName = (typeof CLASSES)[number];
/** Class index in the DOTAv1 class list (plane 0, ship 1, storage tank 2, ..., large vehicle 9, small vehicle 10). */
export const DOTA_INDEX: Record<ClassName, number> = { plane: 0, ship: 1, "storage tank": 2, "large vehicle": 9, "small vehicle": 10 };
export const CLASS_COLOR: Record<ClassName, string> = {
  plane: "#7c5cff",
  ship: "#22d3ee",
  "storage tank": "#fbbf24",
  "small vehicle": "#34d399",
  "large vehicle": "#f472b6",
};

export type AerialObject = { cls: ClassName; box: RBox };

const D = Math.PI / 180;

export function buildAerial(rand: () => number): AerialObject[] {
  const j = (s: number) => (rand() * 2 - 1) * s;
  const out: AerialObject[] = [];

  // parking lot: two rows of cars at 60 degrees, top left (lot from x 30 to 300, y 40 to 250)
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 8; k++) {
      if ((row === 0 && k === 5) || (row === 1 && k === 2)) continue; // free spaces
      out.push({
        cls: "small vehicle",
        box: { cx: 62 + k * 28 + row * 20 + j(1.5), cy: 92 + row * 100 + j(1.5), w: 34, h: 15, angle: (60 + j(4)) * D },
      });
    }
  }
  // two trucks on the diagonal road
  out.push({ cls: "large vehicle", box: { cx: 395, cy: 315, w: 70, h: 20, angle: -35 * D } });
  out.push({ cls: "large vehicle", box: { cx: 470, cy: 262, w: 64, h: 20, angle: -35 * D } });
  out.push({ cls: "small vehicle", box: { cx: 330, cy: 372, w: 32, h: 15, angle: -35 * D } });

  // planes on the apron, bottom left
  out.push({ cls: "plane", box: { cx: 95, cy: 395, w: 110, h: 100, angle: -30 * D } });
  out.push({ cls: "plane", box: { cx: 215, cy: 470, w: 110, h: 100, angle: -30 * D } });
  out.push({ cls: "plane", box: { cx: 110, cy: 560, w: 96, h: 88, angle: 20 * D } });

  // ships at a quay, right edge, moored side by side at 30 degrees
  for (let k = 0; k < 4; k++) {
    out.push({ cls: "ship", box: { cx: 560 + k * 9, cy: 400 + k * 46, w: 120 - k * 8, h: 24, angle: (32 + j(2)) * D } });
  }

  // storage tanks, top right
  [
    [430, 70, 56],
    [500, 70, 56],
    [570, 70, 56],
    [465, 135, 44],
    [535, 135, 44],
  ].forEach(([cx, cy, d]) => out.push({ cls: "storage tank", box: { cx, cy, w: d, h: d, angle: 0 } }));

  return out;
}

export type Totals = { boxArea: number; objectArea: number; background: number };

/** The drawn outline of an object (tanks are drawn as circles, so they have no polygon). */
export function outline(o: AerialObject): Pt[] {
  if (o.cls === "plane") return planeShape(o.box);
  if (o.cls === "ship") return shipShape(o.box);
  return vehicleShape(o.box);
}

/** Area of the drawn object: its polygon, or the circle for a tank. */
export function objectArea(o: AerialObject): number {
  return o.cls === "storage tank" ? (Math.PI / 4) * o.box.w * o.box.w : polygonArea(outline(o));
}

export function boxArea(o: AerialObject, mode: "upright" | "oriented"): number {
  if (mode === "oriented") return o.box.w * o.box.h;
  const e = enclosingBox(o.box);
  return (e.x2 - e.x1) * (e.y2 - e.y1);
}

/** Background inside the boxes for one display mode: box area minus the area of the drawn objects. */
export function totals(objs: AerialObject[], mode: "upright" | "oriented"): Totals {
  let b = 0;
  let a = 0;
  for (const o of objs) {
    b += boxArea(o, mode);
    a += objectArea(o);
  }
  return { boxArea: b, objectArea: a, background: 1 - a / b };
}
