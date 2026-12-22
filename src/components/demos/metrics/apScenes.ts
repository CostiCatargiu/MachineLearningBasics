// Three small street scenes with ground-truth boxes and a detector's predictions, for the AP calculator demo.
import type { SceneObject } from "../detection/Scene";
import type { Detection, GroundTruth } from "./ap";

export const CLASSES = ["car", "person"] as const;
export type ClassName = (typeof CLASSES)[number];

export const GROUND_TRUTH: GroundTruth[] = [
  { id: "C1", img: 1, cls: "car", box: { x1: 30, y1: 112, x2: 170, y2: 192 } },
  { id: "C2", img: 1, cls: "car", box: { x1: 232, y1: 122, x2: 330, y2: 178 } },
  { id: "P1", img: 1, cls: "person", box: { x1: 350, y1: 92, x2: 378, y2: 182 } },
  { id: "C3", img: 2, cls: "car", box: { x1: 16, y1: 120, x2: 176, y2: 212 } },
  { id: "C4", img: 2, cls: "car", box: { x1: 206, y1: 110, x2: 296, y2: 162 } },
  { id: "C5", img: 2, cls: "car", box: { x1: 318, y1: 98, x2: 358, y2: 122 } },
  { id: "C6", img: 3, cls: "car", box: { x1: 150, y1: 112, x2: 300, y2: 198 } },
  { id: "P2", img: 3, cls: "person", box: { x1: 40, y1: 78, x2: 76, y2: 192 } },
  { id: "P3", img: 3, cls: "person", box: { x1: 334, y1: 96, x2: 362, y2: 176 } },
];

export const DETECTIONS: Detection[] = [
  { id: "d1", img: 1, cls: "car", score: 0.96, box: { x1: 33, y1: 114, x2: 168, y2: 195 } },
  { id: "d2", img: 2, cls: "car", score: 0.93, box: { x1: 24, y1: 126, x2: 184, y2: 214 } },
  { id: "d3", img: 3, cls: "car", score: 0.88, box: { x1: 160, y1: 104, x2: 306, y2: 194 } },
  { id: "d4", img: 1, cls: "car", score: 0.81, box: { x1: 14, y1: 100, x2: 150, y2: 186 } },
  { id: "d5", img: 2, cls: "car", score: 0.74, box: { x1: 212, y1: 118, x2: 304, y2: 170 } },
  { id: "d6", img: 1, cls: "car", score: 0.66, box: { x1: 248, y1: 130, x2: 348, y2: 190 } },
  { id: "d7", img: 3, cls: "car", score: 0.58, box: { x1: 310, y1: 180, x2: 390, y2: 222 } },
  { id: "d8", img: 2, cls: "car", score: 0.47, box: { x1: 324, y1: 101, x2: 366, y2: 128 } },
  { id: "d9", img: 2, cls: "car", score: 0.35, box: { x1: 176, y1: 116, x2: 260, y2: 172 } },
  { id: "d10", img: 1, cls: "car", score: 0.22, box: { x1: 236, y1: 121, x2: 333, y2: 180 } },
  { id: "e1", img: 3, cls: "person", score: 0.91, box: { x1: 42, y1: 80, x2: 78, y2: 190 } },
  { id: "e2", img: 1, cls: "person", score: 0.84, box: { x1: 346, y1: 98, x2: 380, y2: 190 } },
  { id: "e3", img: 3, cls: "person", score: 0.62, box: { x1: 332, y1: 110, x2: 366, y2: 192 } },
  { id: "e4", img: 1, cls: "person", score: 0.41, box: { x1: 190, y1: 60, x2: 206, y2: 110 } },
  { id: "e5", img: 3, cls: "person", score: 0.28, box: { x1: 336, y1: 94, x2: 364, y2: 172 } },
];

const OBJECT_COLORS = ["#7c5cff", "#fbbf24", "#34d399", "#a78bfa", "#94a3b8"];

/** The objects drawn in each image: one per ground-truth box. */
export const SCENE_OBJECTS: Record<number, SceneObject[]> = Object.fromEntries(
  [1, 2, 3].map((img) => [
    img,
    GROUND_TRUTH.filter((g) => g.img === img).map((g, k) => ({
      kind: g.cls as "car" | "person",
      box: g.box,
      color: OBJECT_COLORS[(img + k) % OBJECT_COLORS.length],
    })),
  ]),
);
