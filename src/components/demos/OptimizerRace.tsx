"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { useTheme } from "@/lib/useTheme";

type Pt = [number, number];
type Fn = (x: number, y: number) => number;

type Surface = {
  label: string;
  note: string;
  f: Fn;
  /** x0, x1, y0, y1. Every domain has the 3:2 shape of the canvas. */
  domain: [number, number, number, number];
  start: Pt;
  lr: number;
  /** Scale of the log mapping used for colors, contour levels and 3D height. */
  s: number;
  min: Pt;
  localMin?: Pt;
  fmax: number;
};

const TH = 0.3;
const CT = Math.cos(TH);
const ST = Math.sin(TH);
const gauss = (x: number, y: number, cx: number, cy: number, sg: number) =>
  Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * sg * sg));

function grad(f: Fn, x: number, y: number): Pt {
  const h = 1e-5;
  return [(f(x + h, y) - f(x - h, y)) / (2 * h), (f(x, y + h) - f(x, y - h)) / (2 * h)];
}

function refineMin(f: Fn, p: Pt): Pt {
  let [x, y] = p;
  for (let i = 0; i < 4000; i++) {
    const [gx, gy] = grad(f, x, y);
    x -= 0.05 * gx;
    y -= 0.05 * gy;
  }
  return [x, y];
}

function makeSurface(def: Omit<Surface, "fmax" | "min" | "localMin"> & { min?: Pt; minHint?: Pt; localHint?: Pt }): Surface {
  const raw = def.f;
  const min = def.min ?? refineMin(raw, def.minHint ?? [0, 0]);
  const localMin = def.localHint ? refineMin(raw, def.localHint) : undefined;
  const fmin = raw(min[0], min[1]);
  const f: Fn = (x, y) => raw(x, y) - fmin;
  const [x0, x1, y0, y1] = def.domain;
  let fmax = 0;
  for (let i = 0; i <= 60; i++)
    for (let j = 0; j <= 40; j++) fmax = Math.max(fmax, f(x0 + ((x1 - x0) * i) / 60, y0 + ((y1 - y0) * j) / 40));
  return { ...def, f, min, localMin, fmax };
}

const surfaces = {
  valley: makeSurface({
    label: "Long valley",
    note: "A long, narrow valley: steep across, almost flat along its length. SGD reaches the floor fast, then crawls along it. Raise the learning rate to make it zigzag.",
    f: (x, y) => {
      const u = CT * x + ST * y;
      const v = -ST * x + CT * y;
      return 0.05 * u * u + 2 * v * v;
    },
    domain: [-3, 3, -2, 2],
    start: [-2.6, 1.3],
    lr: 0.2,
    s: 0.5,
    min: [0, 0],
  }),
  banana: makeSurface({
    label: "Rosenbrock-like",
    note: "A curved banana valley. Finding the valley is easy; following its bend to the minimum at (1, 1) is slow.",
    f: (x, y) => 0.1 * ((1 - x) ** 2 + 5 * (y - x * x) ** 2),
    domain: [-2.25, 2.25, -1.25, 1.75],
    start: [-1.6, -0.6],
    lr: 0.05,
    s: 0.05,
    min: [1, 1],
  }),
  two: makeSurface({
    label: "Two minima",
    note: "Two wells. The deeper one (★) is the global minimum; the shallow one is a trap. Who escapes it?",
    f: (x, y) =>
      2 - 1.6 * gauss(x, y, 1.1, -0.6, 0.65) - 1.0 * gauss(x, y, -1.1, 0.7, 0.5) + 0.05 * (x * x + y * y),
    domain: [-3, 3, -2, 2],
    start: [-2.5, 1.6],
    lr: 0.2,
    s: 0.3,
    minHint: [1, -0.5],
    localHint: [-1, 0.6],
  }),
};

type SurfaceName = keyof typeof surfaces;

const OPTS = [
  { id: "sgd", name: "SGD", color: "#fbbf24" },
  { id: "momentum", name: "Momentum", color: "#f472b6" },
  { id: "rmsprop", name: "RMSProp", color: "#34d399" },
  { id: "adam", name: "Adam", color: "#22d3ee" },
] as const;
type OptId = (typeof OPTS)[number]["id"];

type Run = {
  path: Pt[];
  losses: number[];
  m: Pt;
  v: Pt;
  t: number;
  done: boolean;
  status: "running" | "reached" | "diverged" | "stopped";
  reachedAt?: number;
};
type Sim = { steps: number; runs: Record<OptId, Run> };

const MAX_STEPS = 400;
const TOL = 0.05;
const EPS = 1e-8;

function newRun(surf: Surface, start: Pt): Run {
  return { path: [start], losses: [surf.f(start[0], start[1])], m: [0, 0], v: [0, 0], t: 0, done: false, status: "running" };
}

function newSim(surf: Surface, start: Pt): Sim {
  return {
    steps: 0,
    runs: {
      sgd: newRun(surf, start),
      momentum: newRun(surf, start),
      rmsprop: newRun(surf, start),
      adam: newRun(surf, start),
    },
  };
}

function stepRun(r: Run, id: OptId, surf: Surface, lr: number): Run {
  const [x, y] = r.path[r.path.length - 1];
  const [gx, gy] = grad(surf.f, x, y);
  let m: Pt = r.m;
  let v: Pt = r.v;
  const t = r.t + 1;
  let dx = 0;
  let dy = 0;
  if (id === "sgd") {
    dx = lr * gx;
    dy = lr * gy;
  } else if (id === "momentum") {
    m = [0.9 * m[0] + gx, 0.9 * m[1] + gy];
    dx = lr * m[0];
    dy = lr * m[1];
  } else if (id === "rmsprop") {
    v = [0.9 * v[0] + 0.1 * gx * gx, 0.9 * v[1] + 0.1 * gy * gy];
    dx = (lr * gx) / (Math.sqrt(v[0]) + EPS);
    dy = (lr * gy) / (Math.sqrt(v[1]) + EPS);
  } else {
    m = [0.9 * m[0] + 0.1 * gx, 0.9 * m[1] + 0.1 * gy];
    v = [0.999 * v[0] + 0.001 * gx * gx, 0.999 * v[1] + 0.001 * gy * gy];
    const b1 = 1 - 0.9 ** t;
    const b2 = 1 - 0.999 ** t;
    dx = (lr * (m[0] / b1)) / (Math.sqrt(v[0] / b2) + EPS);
    dy = (lr * (m[1] / b1)) / (Math.sqrt(v[1] / b2) + EPS);
  }
  const nx = x - dx;
  const ny = y - dy;
  const p: Pt = [nx, ny];
  const loss = surf.f(nx, ny);
  const next: Run = { ...r, path: [...r.path, p], losses: [...r.losses, loss], m, v, t };
  if (!Number.isFinite(nx) || !Number.isFinite(ny) || Math.abs(nx) > 1e3 || Math.abs(ny) > 1e3) {
    return { ...r, done: true, status: "diverged" };
  }
  if (Math.hypot(nx - surf.min[0], ny - surf.min[1]) < TOL) return { ...next, done: true, status: "reached", reachedAt: t };
  if (Math.hypot(dx, dy) < 1e-6) return { ...next, done: true, status: "stopped" };
  return next;
}

function advance(sim: Sim, surf: Surface, lr: number, enabled: Record<OptId, boolean>): Sim {
  const runs = { ...sim.runs };
  for (const o of OPTS) if (enabled[o.id] && !runs[o.id].done) runs[o.id] = stepRun(runs[o.id], o.id, surf, lr);
  return { steps: sim.steps + 1, runs };
}

/** Log mapping of the loss to [0, 1], shared by the colors, the contour levels and the 3D height. */
function level(surf: Surface, f: number) {
  return Math.min(1, Math.log1p(Math.max(0, f) / surf.s) / Math.log1p(surf.fmax / surf.s));
}

const RAMP: [number, number, number][] = [
  [10, 16, 40],
  [26, 50, 100],
  [52, 96, 150],
  [110, 145, 190],
  [200, 212, 234],
];
function ramp(t: number): [number, number, number] {
  const u = Math.max(0, Math.min(0.9999, t)) * (RAMP.length - 1);
  const i = Math.floor(u);
  const a = RAMP[i];
  const b = RAMP[i + 1];
  const k = u - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

const CW = 900;
const CH = 600;
const LEVELS = 14;

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,0,0,0.75)";
  ctx.strokeText("★", x, y);
  ctx.fillStyle = "#fde68a";
  ctx.fillText("★", x, y);
  ctx.restore();
}

/** Heatmap, contour lines and minimum markers, drawn once per surface. */
function buildBase(surf: Surface): HTMLCanvasElement {
  const [x0, x1, y0, y1] = surf.domain;
  const base = document.createElement("canvas");
  base.width = CW;
  base.height = CH;
  const ctx = base.getContext("2d")!;

  const GW = 300;
  const GH = 200;
  const heat = document.createElement("canvas");
  heat.width = GW;
  heat.height = GH;
  const hctx = heat.getContext("2d")!;
  const img = hctx.createImageData(GW, GH);
  for (let j = 0; j < GH; j++) {
    for (let i = 0; i < GW; i++) {
      const x = x0 + ((i + 0.5) / GW) * (x1 - x0);
      const y = y1 - ((j + 0.5) / GH) * (y1 - y0);
      const [r, g, b] = ramp(level(surf, surf.f(x, y)));
      const k = (j * GW + i) * 4;
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = 255;
    }
  }
  hctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(heat, 0, 0, CW, CH);

  // Contour lines by marching squares on a coarser grid.
  const NX = 180;
  const NY = 120;
  const vals: number[] = [];
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) vals.push(level(surf, surf.f(x0 + (i / NX) * (x1 - x0), y1 - (j / NY) * (y1 - y0))));
  const at = (i: number, j: number) => vals[j * (NX + 1) + i];
  const sx = CW / NX;
  const sy = CH / NY;
  for (let l = 1; l < LEVELS; l++) {
    const L = l / LEVELS;
    ctx.beginPath();
    for (let j = 0; j < NY; j++) {
      for (let i = 0; i < NX; i++) {
        const c = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        const corners: Pt[] = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ];
        const pts: Pt[] = [];
        for (let e = 0; e < 4; e++) {
          const a = c[e];
          const b = c[(e + 1) % 4];
          if (a < L !== b < L) {
            const k = (L - a) / (b - a);
            const p = corners[e];
            const q = corners[(e + 1) % 4];
            pts.push([(p[0] + (q[0] - p[0]) * k) * sx, (p[1] + (q[1] - p[1]) * k) * sy]);
          }
        }
        for (let k = 0; k + 1 < pts.length; k += 2) {
          ctx.moveTo(pts[k][0], pts[k][1]);
          ctx.lineTo(pts[k + 1][0], pts[k + 1][1]);
        }
      }
    }
    ctx.strokeStyle = L < 0.6 ? "rgba(255,255,255,0.22)" : "rgba(10,16,40,0.25)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  const toPx = (p: Pt): Pt => [((p[0] - x0) / (x1 - x0)) * CW, (1 - (p[1] - y0) / (y1 - y0)) * CH];
  if (surf.localMin) {
    const [lx, ly] = toPx(surf.localMin);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx, ly, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = "600 18px sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.textAlign = "center";
    ctx.fillText("local min", lx, ly + 36);
    ctx.restore();
  }
  const [mx, my] = toPx(surf.min);
  drawStar(ctx, mx, my, 34);
  return base;
}

function strokePath(ctx: CanvasRenderingContext2D, pts: Pt[], color: string) {
  if (pts.length < 2) return;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [w, c] of [
    [5, "rgba(0,0,0,0.55)"],
    [2.5, color],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, r = 8) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#0b1020";
  ctx.stroke();
}

function drawContour(ctx: CanvasRenderingContext2D, base: HTMLCanvasElement, surf: Surface, sim: Sim, enabled: Record<OptId, boolean>, start: Pt) {
  const [x0, x1, y0, y1] = surf.domain;
  const toPx = (p: Pt): Pt => [((p[0] - x0) / (x1 - x0)) * CW, (1 - (p[1] - y0) / (y1 - y0)) * CH];
  ctx.clearRect(0, 0, CW, CH);
  ctx.drawImage(base, 0, 0);
  const [sx, sy] = toPx(start);
  ctx.beginPath();
  ctx.arc(sx, sy, 11, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.stroke();
  for (const o of OPTS) {
    if (!enabled[o.id]) continue;
    const pts = sim.runs[o.id].path.map(toPx);
    strokePath(ctx, pts, o.color);
  }
  for (const o of OPTS) {
    if (!enabled[o.id]) continue;
    const path = sim.runs[o.id].path;
    const [px, py] = toPx(path[path.length - 1]);
    dot(ctx, px, py, o.color);
  }
}

function draw3D(
  ctx: CanvasRenderingContext2D,
  surf: Surface,
  sim: Sim,
  enabled: Record<OptId, boolean>,
  yaw: number,
  pitchDeg: number,
  light: boolean,
) {
  const [x0, x1, y0, y1] = surf.domain;
  const span = Math.max(x1 - x0, y1 - y0);
  const xc = (x0 + x1) / 2;
  const yc = (y0 + y1) / 2;
  const p = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(p);
  const sp = Math.sin(p);
  const HZ = 0.9;
  const R = Math.hypot(x1 - x0, y1 - y0) / span;
  // Fit for any rotation, so the mesh keeps its size while the user drags.
  const SCALE = Math.min((CW * 0.47) / R, (CH * 0.46) / ((HZ / 2) * cp + R * sp));

  const world = (x: number, y: number, t: number): [number, number, number] => [
    ((x - xc) / span) * 2,
    ((y - yc) / span) * 2,
    t * HZ - HZ / 2,
  ];
  // Returns screen x, screen y and depth (larger is farther from the viewer).
  const project = (X: number, Y: number, Z: number): [number, number, number] => {
    const xr = X * cy - Y * sy;
    const yr = X * sy + Y * cy;
    const up = Z * cp + yr * sp;
    return [CW / 2 + xr * SCALE, CH / 2 - up * SCALE, yr * cp - Z * sp];
  };

  const bg = ctx.createLinearGradient(0, 0, 0, CH);
  // The backdrop around the mesh follows the page: navy in dark mode, pale slate in light mode.
  bg.addColorStop(0, light ? "#f8fafc" : "#0b1020");
  bg.addColorStop(1, light ? "#e2e8f0" : "#1a2340");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CW, CH);

  const N = 44;
  const M = Math.round((N * (y1 - y0)) / (x1 - x0));
  const pts: [number, number, number][] = [];
  const wpts: [number, number, number][] = [];
  const lv: number[] = [];
  for (let j = 0; j <= M; j++) {
    for (let i = 0; i <= N; i++) {
      const x = x0 + (i / N) * (x1 - x0);
      const y = y0 + (j / M) * (y1 - y0);
      const t = level(surf, surf.f(x, y));
      const w = world(x, y, t);
      wpts.push(w);
      pts.push(project(w[0], w[1], w[2]));
      lv.push(t);
    }
  }
  const idx = (i: number, j: number) => j * (N + 1) + i;
  const L = [-0.35, -0.45, 0.82];
  const ln = Math.hypot(L[0], L[1], L[2]);
  const quads: { d: number; k: number[]; col: string; edge: string }[] = [];
  for (let j = 0; j < M; j++) {
    for (let i = 0; i < N; i++) {
      const k = [idx(i, j), idx(i + 1, j), idx(i + 1, j + 1), idx(i, j + 1)];
      const a = wpts[k[0]];
      const b = wpts[k[1]];
      const d = wpts[k[3]];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const nn = Math.hypot(n[0], n[1], n[2]) || 1;
      const lambert = Math.abs((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / (nn * ln));
      const shade = 0.45 + 0.6 * lambert;
      const t = (lv[k[0]] + lv[k[1]] + lv[k[2]] + lv[k[3]]) / 4;
      const [r, g, bb] = ramp(t);
      const c = (s: number) =>
        `rgb(${Math.min(255, r * s) | 0},${Math.min(255, g * s) | 0},${Math.min(255, bb * s) | 0})`;
      quads.push({
        d: (pts[k[0]][2] + pts[k[1]][2] + pts[k[2]][2] + pts[k[3]][2]) / 4,
        k,
        col: c(shade),
        edge: c(shade * 0.78),
      });
    }
  }
  quads.sort((a, b) => b.d - a.d);
  ctx.lineJoin = "round";
  for (const q of quads) {
    ctx.beginPath();
    ctx.moveTo(pts[q.k[0]][0], pts[q.k[0]][1]);
    for (let m = 1; m < 4; m++) ctx.lineTo(pts[q.k[m]][0], pts[q.k[m]][1]);
    ctx.closePath();
    ctx.fillStyle = q.col;
    ctx.fill();
    ctx.strokeStyle = q.edge;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  const inside = (q: Pt) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1;
  const onSurface = (q: Pt): Pt => {
    const w = world(q[0], q[1], level(surf, surf.f(q[0], q[1])));
    const s = project(w[0], w[1], w[2] + 0.012);
    return [s[0], s[1]];
  };
  for (const o of OPTS) {
    if (!enabled[o.id]) continue;
    const path = sim.runs[o.id].path;
    // Split the path where it leaves the plotted area.
    let seg: Pt[] = [];
    for (const q of path) {
      if (inside(q)) seg.push(onSurface(q));
      else {
        strokePath(ctx, seg, o.color);
        seg = [];
      }
    }
    strokePath(ctx, seg, o.color);
    const last = path[path.length - 1];
    if (inside(last)) {
      const [px, py] = onSurface(last);
      dot(ctx, px, py, o.color, 7);
    }
  }
  const [mx, my] = onSurface(surf.min);
  drawStar(ctx, mx, my - 4, 30);
}

const fmtLoss = (v: number) => (v < 1e-3 ? v.toExponential(1) : v < 10 ? v.toFixed(4) : v.toFixed(1));
const fmtLr = (e: number) => {
  const v = 10 ** e;
  return v < 0.01 ? v.toFixed(4) : v < 0.1 ? v.toFixed(3) : v.toFixed(2);
};

const LW = 360;
const LH = 180;
const PAD = { l: 38, r: 10, t: 10, b: 26 };
const YLO = -4;

function LossChart({ sim, enabled }: { sim: Sim; enabled: Record<OptId, boolean> }) {
  let hi = 0;
  for (const o of OPTS) if (enabled[o.id]) hi = Math.max(hi, ...sim.runs[o.id].losses.map((v) => Math.log10(Math.max(v, 1e-4))));
  const yhi = Math.max(1, Math.ceil(hi));
  const xmax = Math.max(50, Math.ceil(sim.steps / 50) * 50);
  const px = (i: number) => PAD.l + (i / xmax) * (LW - PAD.l - PAD.r);
  const py = (v: number) => {
    const lg = Math.min(yhi, Math.max(YLO, Math.log10(Math.max(v, 1e-4))));
    return PAD.t + (1 - (lg - YLO) / (yhi - YLO)) * (LH - PAD.t - PAD.b);
  };
  const ticks: number[] = [];
  for (let e = YLO; e <= yhi; e++) ticks.push(e);
  return (
    <svg viewBox={`0 0 ${LW} ${LH}`} className="w-full rounded-lg bg-inset text-foreground">
      {ticks.map((e) => (
        <g key={e}>
          <line x1={PAD.l} x2={LW - PAD.r} y1={py(10 ** e)} y2={py(10 ** e)} stroke="currentColor" strokeOpacity={0.1} />
          <text x={PAD.l - 4} y={py(10 ** e) + 3} textAnchor="end" fontSize={9} fill="currentColor" fillOpacity={0.6}>
            {e === 0 ? "1" : `1e${e}`}
          </text>
        </g>
      ))}
      <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={LH - PAD.b} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={PAD.l} x2={LW - PAD.r} y1={LH - PAD.b} y2={LH - PAD.b} stroke="currentColor" strokeOpacity={0.4} />
      {[0, xmax / 2, xmax].map((s) => (
        <text key={s} x={px(s)} y={LH - PAD.b + 12} textAnchor="middle" fontSize={9} fill="currentColor" fillOpacity={0.6}>
          {s}
        </text>
      ))}
      <text x={(PAD.l + LW - PAD.r) / 2} y={LH - 3} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.7}>
        step
      </text>
      <text x={PAD.l + 6} y={PAD.t + 10} fontSize={10} fill="currentColor" fillOpacity={0.7}>
        loss (log scale)
      </text>
      {OPTS.map((o) =>
        enabled[o.id] ? (
          <polyline
            key={o.id}
            fill="none"
            stroke={o.color}
            strokeWidth={2}
            strokeLinejoin="round"
            points={sim.runs[o.id].losses.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(" ")}
          />
        ) : null,
      )}
    </svg>
  );
}

const ALL_ON: Record<OptId, boolean> = { sgd: true, momentum: true, rmsprop: true, adam: true };

export function OptimizerRace({ surface: initial = "valley" }: { surface?: SurfaceName }) {
  const [surfName, setSurfName] = useState<SurfaceName>(initial);
  const surf = surfaces[surfName];
  const [start, setStart] = useState<Pt>(surf.start);
  const [lrExp, setLrExp] = useState(Math.log10(surf.lr));
  const [sim, setSim] = useState<Sim>(() => newSim(surf, surf.start));
  const [enabled, setEnabled] = useState<Record<OptId, boolean>>(ALL_ON);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<"contour" | "3d">("contour");
  const [yaw, setYaw] = useState(-0.6);
  const [pitch, setPitch] = useState(45);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseCache = useRef<Partial<Record<SurfaceName, HTMLCanvasElement>>>({});
  const drag = useRef<{ x: number; yaw: number } | null>(null);
  const light = useTheme() === "light";

  const lr = 10 ** lrExp;
  const allDone = OPTS.every((o) => !enabled[o.id] || sim.runs[o.id].done);
  const running = playing && !allDone && sim.steps < MAX_STEPS;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSim((s) => advance(s, surf, lr, enabled)), 33);
    return () => clearInterval(id);
  }, [running, surf, lr, enabled]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (view === "contour") {
      let base = baseCache.current[surfName];
      if (!base) {
        base = buildBase(surf);
        baseCache.current[surfName] = base;
      }
      drawContour(ctx, base, surf, sim, enabled, start);
    } else {
      draw3D(ctx, surf, sim, enabled, yaw, pitch, light);
    }
  }, [view, surfName, surf, sim, enabled, start, yaw, pitch, light]);

  const reset = (from: Pt = start, s: Surface = surf) => {
    setPlaying(false);
    setSim(newSim(s, from));
  };

  const chooseSurface = (k: SurfaceName) => {
    const s = surfaces[k];
    setSurfName(k);
    setStart(s.start);
    setLrExp(Math.log10(s.lr));
    reset(s.start, s);
  };

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (view === "contour") {
      const [x0, x1, y0, y1] = surf.domain;
      const x = x0 + ((e.clientX - rect.left) / rect.width) * (x1 - x0);
      const y = y1 - ((e.clientY - rect.top) / rect.height) * (y1 - y0);
      const p: Pt = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
      setStart(p);
      reset(p);
    } else {
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, yaw };
    }
  };
  const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setYaw(drag.current.yaw + ((e.clientX - drag.current.x) / rect.width) * Math.PI * 1.5);
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const statusText = (r: Run) => {
    if (r.status === "reached") return `✓ reached, step ${r.reachedAt}`;
    if (r.status === "diverged") return "💥 diverged";
    const last = r.path[r.path.length - 1];
    if (surf.localMin && Math.hypot(last[0] - surf.localMin[0], last[1] - surf.localMin[1]) < 0.15 && r.t > 10)
      return "stuck in local min";
    if (r.status === "stopped") return "stopped";
    return "";
  };

  return (
    <DemoFrame
      title="Optimizer race: SGD, momentum, RMSProp and Adam"
      subtitle="Four optimizers start from the same point on the same loss surface, with the same learning rate. Click the map to choose a new start, then press Play."
    >
      <div data-demo="optimizer-race">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {(Object.keys(surfaces) as SurfaceName[]).map((k) => (
            <button
              key={k}
              onClick={() => chooseSurface(k)}
              className={`rounded-md px-3 py-1 text-sm ${surfName === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
            >
              {surfaces[k].label}
            </button>
          ))}
          <div className="ml-auto flex overflow-hidden rounded-md border border-border text-sm">
            {(["contour", "3d"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 ${view === v ? "bg-accent-2 text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
              >
                {v === "contour" ? "Contour" : "3D"}
              </button>
            ))}
          </div>
        </div>
        <p className="mb-3 text-sm text-foreground/70">{surf.note}</p>

        <div className="overflow-hidden rounded-xl border border-border bg-[#0b1020] light:bg-[#e2e8f0]">
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className={`block aspect-[3/2] w-full ${view === "3d" ? "cursor-grab touch-none active:cursor-grabbing" : "cursor-crosshair"}`}
          />
        </div>
        <p className="mt-1 text-xs text-foreground/60">
          {view === "contour"
            ? "Darker means lower loss. Colors and contour lines use a log scale. ★ is the global minimum, the white ring is the start."
            : "Drag sideways to rotate. Height uses the same log scale as the colors. ★ is the global minimum."}
        </p>

        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <Slider label="Learning rate η (shared)" value={lrExp} min={-3} max={0} step={0.05} onChange={setLrExp} format={fmtLr} />
            {view === "3d" && (
              <Slider label="Tilt" value={pitch} min={10} max={80} step={1} onChange={setPitch} format={(v) => `${v.toFixed(0)}°`} />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button primary onClick={() => (allDone || sim.steps >= MAX_STEPS ? (reset(), setPlaying(true)) : setPlaying(!running))}>
                {running ? "❚❚ Pause" : allDone || sim.steps >= MAX_STEPS ? "↺ Replay" : "▶ Play"}
              </Button>
              <Button onClick={() => setSim((s) => advance(s, surf, lr, enabled))} disabled={running || allDone}>
                Step
              </Button>
              <Button onClick={() => reset()}>Reset</Button>
              <span className="ml-auto font-mono text-sm text-foreground/60">step {sim.steps}</span>
            </div>
            <div className="rounded-lg bg-inset p-2">
              {OPTS.map((o) => {
                const r = sim.runs[o.id];
                return (
                  <label key={o.id} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-soft">
                    <input
                      type="checkbox"
                      checked={enabled[o.id]}
                      onChange={() => {
                        setEnabled((en) => ({ ...en, [o.id]: !en[o.id] }));
                        reset();
                      }}
                      className="accent-[var(--accent)]"
                    />
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: o.color }} />
                    <span className="w-[4.5rem] shrink-0 font-medium">{o.name}</span>
                    <span className="w-14 shrink-0 font-mono text-xs text-foreground/80">
                      {enabled[o.id] ? fmtLoss(r.losses[r.losses.length - 1]) : "off"}
                    </span>
                    <span
                      className={`min-w-0 text-xs leading-tight ${r.status === "reached" ? "text-emerald-300" : r.status === "diverged" ? "text-red-300" : "text-foreground/60"}`}
                    >
                      {enabled[o.id] ? statusText(r) : ""}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div>
            <LossChart sim={sim} enabled={enabled} />
            <p className="mt-1 text-xs text-foreground/60">
              Loss is measured above the global minimum, so 0 means the optimizer is at the ★. An optimizer stops when it is within {TOL} of the ★.
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
