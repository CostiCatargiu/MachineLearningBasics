// Mosaic augmentation (YOLOv4) on four small procedural scenes, for the MosaicDemo of lesson 21.
// Each scene is S × S pixels. The four scenes are scaled and placed so that they meet at the
// centre point (cx, cy) of an S × S output; whatever falls outside a scene's quadrant is cut off.

import { seeded } from "../ui";

export const S = 320;
export type Cls = "person" | "car" | "dog" | "bicycle";
export const CLASSES: Cls[] = ["person", "car", "dog", "bicycle"];
export const CLS_COLORS: Record<Cls, string> = { person: "#f472b6", car: "#22d3ee", dog: "#fbbf24", bicycle: "#34d399" };

export type Box = [number, number, number, number];
export type Scene = { name: string; tint: string; ground: number; objects: { cls: Cls; box: Box }[] };

export const SCENES: Scene[] = [
  { name: "street", tint: "#60a5fa", ground: 190, objects: [{ cls: "car", box: [24, 196, 176, 262] }, { cls: "person", box: [222, 116, 262, 252] }] },
  { name: "park", tint: "#34d399", ground: 210, objects: [{ cls: "dog", box: [50, 222, 150, 276] }, { cls: "person", box: [176, 86, 220, 262] }] },
  { name: "crossing", tint: "#a78bfa", ground: 200, objects: [{ cls: "person", box: [36, 100, 76, 232] }, { cls: "person", box: [96, 112, 132, 232] }, { cls: "bicycle", box: [176, 178, 292, 262] }] },
  { name: "parking", tint: "#fbbf24", ground: 170, objects: [{ cls: "car", box: [16, 118, 142, 180] }, { cls: "car", box: [168, 196, 304, 270] }, { cls: "person", box: [262, 60, 292, 150] }] },
  { name: "yard", tint: "#f472b6", ground: 220, objects: [{ cls: "dog", box: [196, 226, 282, 278] }, { cls: "bicycle", box: [26, 166, 152, 254] }] },
  { name: "far street", tint: "#22d3ee", ground: 160, objects: [{ cls: "car", box: [40, 150, 84, 172] }, { cls: "person", box: [150, 136, 162, 166] }, { cls: "car", box: [220, 154, 272, 180] }] },
];

export type Placed = {
  scene: Scene;
  k: number;
  /** Top-left corner of the scaled scene in the output. */
  ox: number;
  oy: number;
  /** The quadrant this scene may fill. */
  clip: Box;
};

export type OutBox = { cls: Cls; box: Box; status: "kept" | "cut" | "dropped"; from: number };

/** Draws four scenes and four scales for one shuffle; shuffle 0 is the default. */
export function pick(shuffle: number) {
  if (shuffle === 0) return { scenes: [0, 1, 2, 3], scales: [0.5, 0.5, 0.5, 0.5] };
  const r = seeded(1000 + shuffle * 7919);
  const order = SCENES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { scenes: order.slice(0, 4), scales: [0, 1, 2, 3].map(() => +(0.4 + 0.4 * r()).toFixed(2)) };
}

export function place(sceneIdx: number[], scales: number[], cx: number, cy: number): Placed[] {
  return sceneIdx.map((si, q) => {
    const k = scales[q];
    const size = S * k;
    const right = q === 1 || q === 3;
    const bottom = q === 2 || q === 3;
    return {
      scene: SCENES[si],
      k,
      ox: right ? cx : cx - size,
      oy: bottom ? cy : cy - size,
      clip: [right ? cx : 0, bottom ? cy : 0, right ? S : cx, bottom ? S : cy],
    };
  });
}

/** Moves every box into the output and cuts it to its quadrant. A box is dropped when less than 20% of its area, or less than 4 pixels of width or height, is left (an example rule). */
export function transform(placed: Placed[]): OutBox[] {
  const out: OutBox[] = [];
  placed.forEach((p, from) => {
    for (const o of p.scene.objects) {
      const b: Box = [o.box[0] * p.k + p.ox, o.box[1] * p.k + p.oy, o.box[2] * p.k + p.ox, o.box[3] * p.k + p.oy];
      const c: Box = [Math.max(b[0], p.clip[0]), Math.max(b[1], p.clip[1]), Math.min(b[2], p.clip[2]), Math.min(b[3], p.clip[3])];
      const w = c[2] - c[0];
      const h = c[3] - c[1];
      const full = (b[2] - b[0]) * (b[3] - b[1]);
      if (w < 4 || h < 4 || (w * h) / full < 0.2) {
        out.push({ cls: o.cls, box: c, status: "dropped", from });
        continue;
      }
      const cut = c[0] > b[0] || c[1] > b[1] || c[2] < b[2] || c[3] < b[3];
      out.push({ cls: o.cls, box: c, status: cut ? "cut" : "kept", from });
    }
  });
  return out;
}

/** One label line in the YOLO text format: class id, then x-center, y-center, width and height as fractions of the image. */
export function yoloLine(b: OutBox) {
  const [x1, y1, x2, y2] = b.box;
  const f = (v: number) => (v / S).toFixed(3);
  return `${CLASSES.indexOf(b.cls)} ${f((x1 + x2) / 2)} ${f((y1 + y2) / 2)} ${f(x2 - x1)} ${f(y2 - y1)}`;
}
