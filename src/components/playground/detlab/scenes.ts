// Procedural scenes for the Detection lab: each one is drawn in code from a fixed seed and has
// ground-truth objects stored as oriented boxes (cx, cy, w, h, angle in radians, y pointing down).
// The upright box of an object is always enclosingBox(box) from src/lib/rotated.ts.

import type { RBox } from "@/lib/rotated";
import { seeded } from "../../demos/ui";

export const SCENE_W = 640;
export const SCENE_H = 480;

export type SceneId = "street" | "harbor" | "parking" | "airport" | "conveyor";

export type SceneObject = { cls: string; box: RBox };

export type Scene = {
  id: SceneId;
  label: string;
  about: string;
  /** Class name to class index, as written in the label files. */
  classIds: Record<string, number>;
  /** Where the class indices come from. */
  classNote: string;
  objects: SceneObject[];
  /** Paints the scene at 640 × 480 (scale the context for other sizes). */
  draw: (ctx: CanvasRenderingContext2D) => void;
};

/** The DOTAv1 classes in the order of the Ultralytics DOTAv1.yaml file. */
export const DOTA_CLASSES = [
  "plane",
  "ship",
  "storage tank",
  "baseball diamond",
  "tennis court",
  "basketball court",
  "ground track field",
  "harbor",
  "bridge",
  "large vehicle",
  "small vehicle",
  "helicopter",
  "roundabout",
  "soccer ball field",
  "swimming pool",
];
const DOTA_IDS = Object.fromEntries(DOTA_CLASSES.map((c, i) => [c, i]));
const DOTA_NOTE = "Class indices follow the DOTAv1 list (0 plane, 1 ship, 2 storage tank, 7 harbor, 9 large vehicle, 10 small vehicle).";

const deg = (d: number) => (d * Math.PI) / 180;

// ---------- drawing helpers ----------

type Ctx = CanvasRenderingContext2D;

function inBox(ctx: Ctx, b: RBox, paint: () => void) {
  ctx.save();
  ctx.translate(b.cx, b.cy);
  ctx.rotate(b.angle);
  paint();
  ctx.restore();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function noiseDots(ctx: Ctx, seed: number, n: number, colors: string[], size: [number, number], area = [0, 0, SCENE_W, SCENE_H]) {
  const r = seeded(seed);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colors[Math.floor(r() * colors.length)];
    const s = size[0] + r() * (size[1] - size[0]);
    ctx.fillRect(area[0] + r() * area[2], area[1] + r() * area[3], s, s);
  }
}

function shipTop(ctx: Ctx, b: RBox, hull: string, deck: string) {
  inBox(ctx, b, () => {
    const w = b.w / 2;
    const h = b.h / 2;
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(2, 3, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(-w, -h * 0.85);
    ctx.lineTo(w - b.h * 0.9, -h);
    ctx.quadraticCurveTo(w, -h * 0.2, w, 0);
    ctx.quadraticCurveTo(w, h * 0.2, w - b.h * 0.9, h);
    ctx.lineTo(-w, h * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = deck;
    ctx.fillRect(-w + 3, -h * 0.55, b.w * 0.6, h * 1.1);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-w + 4, -h * 0.6, b.w * 0.14, h * 1.2);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (let i = 1; i < 4; i++) ctx.fillRect(-w + b.w * (0.18 + i * 0.12), -h * 0.45, 2, h * 0.9);
  });
}

function carTop(ctx: Ctx, b: RBox, body: string) {
  inBox(ctx, b, () => {
    const w = b.w / 2;
    const h = b.h / 2;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    roundRect(ctx, -w + 1.5, -h + 2, b.w, b.h, h * 0.6);
    ctx.fill();
    ctx.fillStyle = body;
    roundRect(ctx, -w, -h, b.w, b.h, h * 0.6);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    roundRect(ctx, w * 0.2, -h * 0.75, b.w * 0.18, b.h * 0.75, 2);
    ctx.fill();
    roundRect(ctx, -w * 0.75, -h * 0.7, b.w * 0.12, b.h * 0.7, 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(-w * 0.5, -h * 0.65, b.w * 0.4, b.h * 0.65);
  });
}

function truckTop(ctx: Ctx, b: RBox, trailer: string, cab: string) {
  inBox(ctx, b, () => {
    const w = b.w / 2;
    const h = b.h / 2;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(-w + 2, -h + 2, b.w, b.h);
    ctx.fillStyle = trailer;
    ctx.fillRect(-w, -h, b.w * 0.8, b.h);
    ctx.fillStyle = "rgba(0,0,0,0.15)";
    for (let i = 1; i < 6; i++) ctx.fillRect(-w + (b.w * 0.8 * i) / 6, -h, 1.5, b.h);
    ctx.fillStyle = cab;
    roundRect(ctx, -w + b.w * 0.83, -h * 0.92, b.w * 0.17, b.h * 0.92 * 2, 3);
    ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(w - b.w * 0.07, -h * 0.75, b.w * 0.04, b.h * 0.75);
  });
}

function planeTop(ctx: Ctx, b: RBox, color: string) {
  inBox(ctx, b, () => {
    const w = b.w / 2;
    const h = b.h / 2;
    const f = b.h * 0.07;
    const shape = (dx: number, dy: number) => {
      ctx.beginPath();
      // fuselage
      ctx.ellipse(dx, dy, w, f, 0, 0, Math.PI * 2);
      ctx.fill();
      // wings
      ctx.beginPath();
      ctx.moveTo(dx + w * 0.25, dy - f);
      ctx.lineTo(dx - w * 0.2, dy - h);
      ctx.lineTo(dx - w * 0.38, dy - h);
      ctx.lineTo(dx - w * 0.15, dy - f);
      ctx.lineTo(dx - w * 0.15, dy + f);
      ctx.lineTo(dx - w * 0.38, dy + h);
      ctx.lineTo(dx - w * 0.2, dy + h);
      ctx.lineTo(dx + w * 0.25, dy + f);
      ctx.closePath();
      ctx.fill();
      // tail
      ctx.beginPath();
      ctx.moveTo(dx - w * 0.72, dy);
      ctx.lineTo(dx - w * 0.92, dy - h * 0.36);
      ctx.lineTo(dx - w, dy - h * 0.36);
      ctx.lineTo(dx - w * 0.92, dy);
      ctx.lineTo(dx - w, dy + h * 0.36);
      ctx.lineTo(dx - w * 0.92, dy + h * 0.36);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    shape(4, 6);
    ctx.fillStyle = color;
    shape(0, 0);
    ctx.fillStyle = "#64748b";
    ctx.fillRect(-w * 0.05, -h * 0.55, w * 0.18, f * 0.9);
    ctx.fillRect(-w * 0.05, h * 0.55 - f * 0.9, w * 0.18, f * 0.9);
  });
}

function tankTop(ctx: Ctx, b: RBox) {
  const r = Math.min(b.w, b.h) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath();
  ctx.arc(b.cx + 4, b.cy + 4, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.arc(b.cx, b.cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#9ca3af";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.cx, b.cy, r * 0.7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#9ca3af";
  ctx.beginPath();
  ctx.arc(b.cx, b.cy, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- street (side view, upright objects) ----------

function streetObjects(): SceneObject[] {
  const up = (cls: string, cx: number, cy: number, w: number, h: number): SceneObject => ({ cls, box: { cx, cy, w, h, angle: 0 } });
  return [
    up("car", 140, 392, 170, 64),
    up("car", 430, 404, 190, 70),
    up("car", 575, 336, 96, 38),
    up("person", 262, 360, 26, 84),
    up("person", 296, 366, 24, 74),
    up("person", 520, 318, 16, 52),
    up("bicycle", 350, 404, 76, 46),
    up("traffic light", 222, 196, 20, 54),
    up("traffic light", 612, 210, 16, 44),
  ];
}

function drawStreet(ctx: Ctx, objects: SceneObject[]) {
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, "#7dd3fc");
  sky.addColorStop(1, "#e0f2fe");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  const r = seeded(11);
  const cols = ["#94a3b8", "#a8a29e", "#cbd5e1", "#d6d3d1", "#9ca3af"];
  for (let x = -10; x < SCENE_W; ) {
    const w = 60 + r() * 70;
    const h = 120 + r() * 150;
    ctx.fillStyle = cols[Math.floor(r() * cols.length)];
    ctx.fillRect(x, 320 - h, w, h);
    ctx.fillStyle = "rgba(30,41,59,0.45)";
    for (let wy = 320 - h + 14; wy < 300; wy += 22) for (let wx = x + 8; wx < x + w - 12; wx += 18) ctx.fillRect(wx, wy, 9, 12);
    x += w + 4;
  }
  ctx.fillStyle = "#d4d4d8";
  ctx.fillRect(0, 300, SCENE_W, 42);
  ctx.fillStyle = "#3f3f46";
  ctx.fillRect(0, 342, SCENE_W, SCENE_H - 342);
  ctx.fillStyle = "#f4f4f5";
  for (let x = 10; x < SCENE_W; x += 80) ctx.fillRect(x, 452, 44, 5);
  // poles
  ctx.fillStyle = "#52525b";
  ctx.fillRect(219, 222, 6, 100);
  ctx.fillRect(610, 232, 5, 80);
  for (const o of objects) {
    const b = o.box;
    const x = b.cx - b.w / 2;
    const y = b.cy - b.h / 2;
    if (o.cls === "car") {
      const body = b.w > 150 ? (b.w > 180 ? "#2563eb" : "#dc2626") : "#16a34a";
      ctx.fillStyle = body;
      roundRect(ctx, x + b.w * 0.2, y, b.w * 0.55, b.h * 0.5, b.h * 0.18);
      ctx.fill();
      roundRect(ctx, x, y + b.h * 0.35, b.w, b.h * 0.45, b.h * 0.12);
      ctx.fill();
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(x + b.w * 0.26, y + b.h * 0.07, b.w * 0.2, b.h * 0.28);
      ctx.fillRect(x + b.w * 0.5, y + b.h * 0.07, b.w * 0.2, b.h * 0.28);
      ctx.fillStyle = "#18181b";
      for (const fx of [0.22, 0.78]) {
        ctx.beginPath();
        ctx.arc(x + b.w * fx, y + b.h * 0.8, b.h * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (o.cls === "person") {
      ctx.fillStyle = "#fcd9b6";
      ctx.beginPath();
      ctx.arc(b.cx, y + b.w * 0.42, b.w * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = o.box.cx < 280 ? "#7c3aed" : "#ea580c";
      roundRect(ctx, x + b.w * 0.12, y + b.w * 0.82, b.w * 0.76, b.h * 0.42, 4);
      ctx.fill();
      ctx.fillStyle = "#1e3a8a";
      ctx.fillRect(x + b.w * 0.18, y + b.h * 0.58, b.w * 0.28, b.h * 0.42);
      ctx.fillRect(x + b.w * 0.54, y + b.h * 0.58, b.w * 0.28, b.h * 0.42);
    } else if (o.cls === "bicycle") {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 3;
      const rr = b.h * 0.3;
      const y0 = y + b.h - rr;
      for (const fx of [rr, b.w - rr]) {
        ctx.beginPath();
        ctx.arc(x + fx, y0, rr - 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = "#e11d48";
      ctx.beginPath();
      ctx.moveTo(x + rr, y0);
      ctx.lineTo(x + b.w * 0.42, y0);
      ctx.lineTo(x + b.w * 0.62, y + b.h * 0.3);
      ctx.lineTo(x + b.w - rr, y0);
      ctx.moveTo(x + b.w * 0.42, y0);
      ctx.lineTo(x + b.w * 0.34, y + b.h * 0.25);
      ctx.moveTo(x + b.w * 0.62, y + b.h * 0.3);
      ctx.lineTo(x + b.w * 0.66, y + 2);
      ctx.stroke();
    } else if (o.cls === "traffic light") {
      ctx.fillStyle = "#18181b";
      roundRect(ctx, x, y, b.w, b.h, 4);
      ctx.fill();
      const lights = ["#ef4444", "#3f3f46", "#3f3f46"];
      lights.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(b.cx, y + (b.h * (i + 0.5)) / 3, b.w * 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }
}

// ---------- harbor from above ----------

function harborObjects(): SceneObject[] {
  const r = seeded(23);
  const pier: RBox = { cx: 300, cy: 250, w: 330, h: 26, angle: deg(-45) };
  const along: [number, number] = [Math.cos(pier.angle), Math.sin(pier.angle)];
  const across: [number, number] = [Math.cos(deg(45)), Math.sin(deg(45))];
  const out: SceneObject[] = [{ cls: "harbor", box: pier }];
  for (const side of [1, -1]) {
    for (let k = 0; k < 6; k++) {
      const t = -60 + k * 24;
      const w = 142 + r() * 14;
      const h = 19 + r() * 2;
      const off = side * (pier.h / 2 + w / 2 + 3);
      out.push({
        cls: "ship",
        box: { cx: pier.cx + t * along[0] + off * across[0], cy: pier.cy + t * along[1] + off * across[1], w, h, angle: side === 1 ? deg(45) : deg(-135) },
      });
    }
  }
  out.push({ cls: "ship", box: { cx: 532, cy: 88, w: 120, h: 28, angle: deg(20) } });
  out.push({ cls: "ship", box: { cx: 562, cy: 402, w: 100, h: 24, angle: deg(-28) } });
  for (const [cx, cy, rr] of [
    [52, 342, 26],
    [112, 424, 30],
    [180, 448, 20],
  ])
    out.push({ cls: "storage tank", box: { cx, cy, w: rr * 2, h: rr * 2, angle: 0 } });
  return out;
}

const HARBOR_LAND: [number, number][] = [
  [0, 290],
  [118, 290],
  [236, 404],
  [236, 480],
  [0, 480],
];

function drawHarbor(ctx: Ctx, objects: SceneObject[]) {
  const water = ctx.createLinearGradient(0, 0, SCENE_W, SCENE_H);
  water.addColorStop(0, "#1e5f74");
  water.addColorStop(1, "#173f5f");
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  const r = seeded(5);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 140; i++) {
    const x = r() * SCENE_W;
    const y = r() * SCENE_H;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 6, y - 3, x + 12, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#8b8f7a";
  ctx.beginPath();
  HARBOR_LAND.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  noiseDots(ctx, 9, 500, ["#7c806b", "#9a9d87", "#6b705c"], [2, 5]);
  ctx.restore();
  ctx.strokeStyle = "#d6d3d1";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 290);
  ctx.lineTo(118, 290);
  ctx.lineTo(236, 404);
  ctx.lineTo(236, 480);
  ctx.stroke();
  const pier = objects.find((o) => o.cls === "harbor")!.box;
  inBox(ctx, pier, () => {
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(-pier.w / 2, -pier.h / 2, pier.w, pier.h);
    ctx.fillStyle = "#94a3b8";
    for (let x = -pier.w / 2 + 10; x < pier.w / 2; x += 25) ctx.fillRect(x, -pier.h / 2, 2, pier.h);
  });
  const hulls = ["#f8fafc", "#fde68a", "#e2e8f0", "#fecaca", "#f1f5f9", "#bfdbfe"];
  const decks = ["#475569", "#b45309", "#1d4ed8", "#991b1b", "#334155", "#0f766e"];
  let i = 0;
  for (const o of objects) {
    if (o.cls === "ship") {
      shipTop(ctx, o.box, hulls[i % hulls.length], decks[(i * 5) % decks.length]);
      i++;
    } else if (o.cls === "storage tank") tankTop(ctx, o.box);
  }
}

// ---------- parking lot from a drone ----------

function parkingObjects(): SceneObject[] {
  const r = seeded(41);
  const out: SceneObject[] = [];
  // two rows of cars, the cars at 45 degrees, side by side
  const carAngle = deg(45);
  const rowDir: [number, number] = [Math.cos(deg(-45)), Math.sin(deg(-45))];
  const rows: [number, number, number][] = [
    [140, 200, 7],
    [215, 275, 7],
  ];
  for (const [x0, y0, n] of rows)
    for (let k = 0; k < n; k++) {
      if (r() < 0.18) continue;
      const t = (k - (n - 1) / 2) * 27;
      out.push({
        cls: "small vehicle",
        box: { cx: x0 + t * rowDir[0] + (r() - 0.5) * 2, cy: y0 + t * rowDir[1] + (r() - 0.5) * 2, w: 44 + r() * 6, h: 19 + r() * 2, angle: carAngle + deg((r() - 0.5) * 6) },
      });
    }
  // a lorry park: trailers side by side
  for (let k = 0; k < 5; k++) {
    const t = (k - 2) * 22;
    out.push({
      cls: "large vehicle",
      box: { cx: 470 + t * rowDir[0], cy: 300 + t * rowDir[1], w: 136 + r() * 8, h: 18.5 + r() * 1.5, angle: carAngle },
    });
  }
  // a few cars driving on the access road
  out.push({ cls: "small vehicle", box: { cx: 90, cy: 420, w: 46, h: 20, angle: deg(-8) } });
  out.push({ cls: "small vehicle", box: { cx: 330, cy: 438, w: 44, h: 19, angle: deg(172) } });
  return out;
}

function drawParking(ctx: Ctx, objects: SceneObject[]) {
  ctx.fillStyle = "#4b5563";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  noiseDots(ctx, 3, 1400, ["#475569", "#52525b", "#57534e", "#3f3f46"], [1, 3]);
  // grass border and access road
  ctx.fillStyle = "#4d7c0f";
  ctx.fillRect(0, 0, SCENE_W, 26);
  ctx.fillStyle = "#374151";
  ctx.fillRect(0, 392, SCENE_W, 70);
  ctx.fillStyle = "#e5e7eb";
  for (let x = 0; x < SCENE_W; x += 50) ctx.fillRect(x, 426, 26, 3);
  ctx.fillStyle = "#4d7c0f";
  ctx.fillRect(0, 462, SCENE_W, 18);
  // bay lines along the rows
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  const d = [Math.cos(deg(-45)), Math.sin(deg(-45))];
  const n = [Math.cos(deg(45)), Math.sin(deg(45))];
  for (const [x0, y0, len, half, step] of [
    [140, 200, 7, 28, 27],
    [215, 275, 7, 28, 27],
    [470, 300, 5, 76, 22],
  ]) {
    for (let k = 0; k <= len; k++) {
      const t = (k - len / 2) * step;
      const cx = x0 + t * d[0];
      const cy = y0 + t * d[1];
      ctx.beginPath();
      ctx.moveTo(cx - n[0] * half, cy - n[1] * half);
      ctx.lineTo(cx + n[0] * half, cy + n[1] * half);
      ctx.stroke();
    }
  }
  const bodies = ["#f8fafc", "#dc2626", "#1d4ed8", "#111827", "#9ca3af", "#facc15", "#e5e7eb", "#15803d"];
  const trailers = ["#f1f5f9", "#e2e8f0", "#fde68a", "#f8fafc", "#cbd5e1"];
  let i = 0;
  let j = 0;
  for (const o of objects) {
    if (o.cls === "small vehicle") carTop(ctx, o.box, bodies[i++ % bodies.length]);
    else truckTop(ctx, o.box, trailers[j++ % trailers.length], "#b91c1c");
  }
}

// ---------- airport apron ----------

function airportObjects(): SceneObject[] {
  return [
    { cls: "plane", box: { cx: 120, cy: 200, w: 120, h: 112, angle: deg(90) } },
    { cls: "plane", box: { cx: 270, cy: 205, w: 128, h: 118, angle: deg(90) } },
    { cls: "plane", box: { cx: 462, cy: 230, w: 112, h: 104, angle: deg(30) } },
    { cls: "plane", box: { cx: 560, cy: 395, w: 96, h: 90, angle: deg(-150) } },
    { cls: "plane", box: { cx: 250, cy: 395, w: 104, h: 96, angle: deg(-12) } },
    { cls: "small vehicle", box: { cx: 190, cy: 286, w: 24, h: 12, angle: deg(0) } },
    { cls: "small vehicle", box: { cx: 352, cy: 300, w: 22, h: 11, angle: deg(55) } },
    { cls: "large vehicle", box: { cx: 395, cy: 140, w: 48, h: 16, angle: deg(-35) } },
    { cls: "large vehicle", box: { cx: 60, cy: 300, w: 44, h: 15, angle: deg(90) } },
  ];
}

function drawAirport(ctx: Ctx, objects: SceneObject[]) {
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  noiseDots(ctx, 17, 900, ["#a1a1aa", "#94a3b8", "#a3a3a3"], [2, 4]);
  // concrete slabs
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x < SCENE_W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, SCENE_H);
    ctx.stroke();
  }
  for (let y = 0; y < SCENE_H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(SCENE_W, y);
    ctx.stroke();
  }
  // terminal and taxi lines
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, 0, SCENE_W, 92);
  ctx.fillStyle = "#64748b";
  for (let x = 10; x < SCENE_W; x += 70) ctx.fillRect(x, 10, 50, 72);
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 320);
  ctx.lineTo(SCENE_W, 320);
  ctx.stroke();
  for (const x of [120, 270]) {
    ctx.beginPath();
    ctx.moveTo(x, 92);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(380, 92);
  ctx.quadraticCurveTo(420, 200, 560, 320);
  ctx.stroke();
  const colors = ["#f8fafc", "#e0f2fe", "#fef3c7", "#f1f5f9", "#fce7f3"];
  let i = 0;
  for (const o of objects) {
    if (o.cls === "plane") planeTop(ctx, o.box, colors[i++ % colors.length]);
    else if (o.cls === "small vehicle") carTop(ctx, o.box, "#f59e0b");
    else truckTop(ctx, o.box, "#e5e7eb", "#f59e0b");
  }
}

// ---------- conveyor ----------

function conveyorObjects(): SceneObject[] {
  const r = seeded(77);
  const kinds: [string, number, number][] = [
    ["bolt", 78, 16],
    ["bracket", 64, 40],
    ["washer", 34, 34],
  ];
  const out: SceneObject[] = [];
  const spots: [number, number][] = [
    [70, 170],
    [170, 300],
    [250, 160],
    [330, 290],
    [420, 180],
    [500, 310],
    [580, 190],
    [95, 330],
    [400, 360],
    [560, 120],
  ];
  spots.forEach(([cx, cy], i) => {
    const [cls, w, h] = kinds[i % 3 === 2 && i > 5 ? 0 : i % 3];
    const s = 0.9 + r() * 0.25;
    out.push({ cls, box: { cx, cy, w: w * s, h: h * s, angle: cls === "washer" ? 0 : (r() - 0.5) * Math.PI } });
  });
  return out;
}

function drawConveyor(ctx: Ctx, objects: SceneObject[]) {
  ctx.fillStyle = "#27272a";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  ctx.fillStyle = "#3f3f46";
  ctx.fillRect(0, 70, SCENE_W, 340);
  ctx.fillStyle = "#52525b";
  for (let x = 0; x < SCENE_W; x += 32) ctx.fillRect(x, 70, 3, 340);
  ctx.fillStyle = "#a1a1aa";
  ctx.fillRect(0, 62, SCENE_W, 8);
  ctx.fillRect(0, 410, SCENE_W, 8);
  for (const o of objects) {
    const b = o.box;
    if (o.cls === "washer") {
      ctx.fillStyle = "#d4d4d8";
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.w / 2, 0, Math.PI * 2);
      ctx.arc(b.cx, b.cy, b.w / 5, 0, Math.PI * 2, true);
      ctx.fill();
      continue;
    }
    inBox(ctx, b, () => {
      const w = b.w / 2;
      const h = b.h / 2;
      if (o.cls === "bolt") {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(-w, -h, b.h * 0.9, b.h);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(-w + b.h * 0.9, -h * 0.5, b.w - b.h * 0.9, h);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        for (let x = -w + b.h * 1.6; x < w; x += 4) ctx.fillRect(x, -h * 0.5, 1.2, h);
      } else {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(-w, -h);
        ctx.lineTo(w, -h);
        ctx.lineTo(w, -h + b.h * 0.35);
        ctx.lineTo(-w + b.w * 0.3, -h + b.h * 0.35);
        ctx.lineTo(-w + b.w * 0.3, h);
        ctx.lineTo(-w, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3f3f46";
        ctx.beginPath();
        ctx.arc(w - b.w * 0.15, -h + b.h * 0.17, 3, 0, Math.PI * 2);
        ctx.arc(-w + b.w * 0.15, h - b.h * 0.2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
}

// ---------- the list ----------

function make(id: SceneId, label: string, about: string, classIds: Record<string, number>, classNote: string, objects: SceneObject[], paint: (ctx: Ctx, o: SceneObject[]) => void): Scene {
  return { id, label, about, classIds, classNote, objects, draw: (ctx) => paint(ctx, objects) };
}

export const SCENES: Scene[] = [
  make(
    "street",
    "Street",
    "a street seen from the side: cars, people, a bike and traffic lights, all upright",
    { person: 0, bicycle: 1, car: 2, "traffic light": 9 },
    "Class indices follow the COCO list used by the standard YOLO models (0 person, 1 bicycle, 2 car, 9 traffic light).",
    streetObjects(),
    drawStreet,
  ),
  make("harbor", "Harbor from above", "ships moored side by side at a pier, seen from above at 45 degrees", DOTA_IDS, DOTA_NOTE, harborObjects(), drawHarbor),
  make("parking", "Parking lot from a drone", "rows of cars and a row of trailers parked at 45 degrees", DOTA_IDS, DOTA_NOTE, parkingObjects(), drawParking),
  make("airport", "Airport apron", "planes at different headings, with service vehicles", DOTA_IDS, DOTA_NOTE, airportObjects(), drawAirport),
  make(
    "conveyor",
    "Conveyor",
    "parts lying at random angles on a conveyor belt",
    { bolt: 0, bracket: 1, washer: 2 },
    "Class indices for this scene's own list (0 bolt, 1 bracket, 2 washer).",
    conveyorObjects(),
    drawConveyor,
  ),
];

export const SCENE_BY_ID = Object.fromEntries(SCENES.map((s) => [s.id, s])) as Record<SceneId, Scene>;
