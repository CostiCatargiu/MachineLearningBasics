"use client";

import { useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { DemoFrame, Button, seeded } from "./ui";

/* A 16 × 16 feature map at stride 16, so it covers a 256 × 256 pixel image. The RoI is stored in image pixels. */
const N = 16;
const STRIDE = 16;
const IMG = N * STRIDE;
const CS = 22;
const M = 24;
const MIN_PX = 8;

const AMBER = "#fbbf24";
const GREEN = "#34d399";
const RED = "#f87171";
const HEAT = "#22d3ee";

type Roi = { x1: number; y1: number; x2: number; y2: number };
type Handle = "move" | "nw" | "ne" | "sw" | "se";
type Drag = { handle: Handle; px: number; py: number; start: Roi };
type Sample = { bi: number; bj: number; s: number };

const PRESETS: { label: string; roi: Roi }[] = [
  { label: "Lesson example", roi: { x1: 75, y1: 42, x2: 203, y2: 178 } },
  { label: "On the grid", roi: { x1: 64, y1: 48, x2: 192, y2: 176 } },
  { label: "Small region", roi: { x1: 100, y1: 100, x2: 118, y2: 114 } },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const f1 = (v: number) => v.toFixed(1);
const f2 = (v: number) => v.toFixed(2);
const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

function makeMap() {
  const rand = seeded(7);
  const blobs = [
    { x: 5.5, y: 4.5, s: 2.6, a: 1 },
    { x: 11, y: 9, s: 2.2, a: 0.85 },
    { x: 7, y: 12, s: 1.8, a: 0.6 },
    { x: 13, y: 3, s: 1.5, a: 0.5 },
  ];
  const v: number[][] = [];
  for (let r = 0; r < N; r++) {
    v.push([]);
    for (let c = 0; c < N; c++) {
      let s = 0;
      for (const b of blobs) s += b.a * Math.exp(-((c + 0.5 - b.x) ** 2 + (r + 0.5 - b.y) ** 2) / (2 * b.s * b.s));
      v[r].push(Math.round(Math.min(9, 8 * s + rand() * 1.4) * 10) / 10);
    }
  }
  return v;
}

const MAP = makeMap();

/** Bilinear interpolation, with each cell's value placed at the cell's center. x and y are in cells. */
function bilinear(x: number, y: number) {
  const u = clamp(x - 0.5, 0, N - 1);
  const w = clamp(y - 0.5, 0, N - 1);
  const c0 = Math.floor(u);
  const r0 = Math.floor(w);
  const c1 = Math.min(c0 + 1, N - 1);
  const r1 = Math.min(r0 + 1, N - 1);
  const lx = u - c0;
  const ly = w - r0;
  const parts = [
    { r: r0, c: c0, w: (1 - lx) * (1 - ly) },
    { r: r0, c: c1, w: lx * (1 - ly) },
    { r: r1, c: c0, w: (1 - lx) * ly },
    { r: r1, c: c1, w: lx * ly },
  ];
  return { value: parts.reduce((s, p) => s + p.w * MAP[p.r][p.c], 0), parts, lx, ly };
}

function roiPool(roi: Roi, k: number) {
  const rx1 = Math.round(roi.x1 / STRIDE);
  const ry1 = Math.round(roi.y1 / STRIDE);
  const rx2 = Math.max(Math.round(roi.x2 / STRIDE), rx1 + 1);
  const ry2 = Math.max(Math.round(roi.y2 / STRIDE), ry1 + 1);
  const nw = rx2 - rx1;
  const nh = ry2 - ry1;
  const bins: { c0: number; c1: number; r0: number; r1: number; value: number; at: { r: number; c: number } }[][] = [];
  for (let i = 0; i < k; i++) {
    bins.push([]);
    for (let j = 0; j < k; j++) {
      const c0 = rx1 + Math.floor((j * nw) / k);
      const c1 = rx1 + Math.ceil(((j + 1) * nw) / k);
      const r0 = ry1 + Math.floor((i * nh) / k);
      const r1 = ry1 + Math.ceil(((i + 1) * nh) / k);
      let value = -Infinity;
      let at = { r: r0, c: c0 };
      for (let r = r0; r < Math.min(r1, N); r++)
        for (let c = c0; c < Math.min(c1, N); c++)
          if (MAP[r][c] > value) {
            value = MAP[r][c];
            at = { r, c };
          }
      bins[i].push({ c0, c1, r0, r1, value, at });
    }
  }
  return { rx1, ry1, rx2, ry2, bins };
}

function roiAlign(roi: Roi, k: number, useMax: boolean) {
  const x1 = roi.x1 / STRIDE;
  const y1 = roi.y1 / STRIDE;
  const bw = (roi.x2 - roi.x1) / STRIDE / k;
  const bh = (roi.y2 - roi.y1) / STRIDE / k;
  const bins: { samples: { x: number; y: number; v: number }[]; value: number }[][] = [];
  for (let i = 0; i < k; i++) {
    bins.push([]);
    for (let j = 0; j < k; j++) {
      const samples: { x: number; y: number; v: number }[] = [];
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < 2; b++) {
          const x = x1 + (j + (b + 0.5) / 2) * bw;
          const y = y1 + (i + (a + 0.5) / 2) * bh;
          samples.push({ x, y, v: bilinear(x, y).value });
        }
      const value = useMax ? Math.max(...samples.map((p) => p.v)) : samples.reduce((s, p) => s + p.v, 0) / 4;
      bins[i].push({ samples, value });
    }
  }
  return { x1, y1, bw, bh, bins };
}

function moveRoi(d: Drag, dx: number, dy: number): Roi {
  const s = d.start;
  if (d.handle === "move") {
    const ox = clamp(dx, -s.x1, IMG - s.x2);
    const oy = clamp(dy, -s.y1, IMG - s.y2);
    return { x1: s.x1 + ox, y1: s.y1 + oy, x2: s.x2 + ox, y2: s.y2 + oy };
  }
  const b = { ...s };
  if (d.handle === "nw" || d.handle === "sw") b.x1 = clamp(s.x1 + dx, 0, s.x2 - MIN_PX);
  if (d.handle === "ne" || d.handle === "se") b.x2 = clamp(s.x2 + dx, s.x1 + MIN_PX, IMG);
  if (d.handle === "nw" || d.handle === "ne") b.y1 = clamp(s.y1 + dy, 0, s.y2 - MIN_PX);
  if (d.handle === "sw" || d.handle === "se") b.y2 = clamp(s.y2 + dy, s.y1 + MIN_PX, IMG);
  return b;
}

/** Heatmap of the feature map, with numbers in the cells near the RoI. */
function HeatMap({ near }: { near: { c0: number; c1: number; r0: number; r1: number } }) {
  const cells: ReactNode[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const v = MAP[r][c];
      const show = c >= near.c0 && c < near.c1 && r >= near.r0 && r < near.r1;
      cells.push(
        <g key={`${r}-${c}`}>
          <rect x={c * CS} y={r * CS} width={CS} height={CS} fill={HEAT} fillOpacity={Math.round((0.04 + (v / 9) * 0.6) * 1000) / 1000} />
          {show && (
            <text x={c * CS + CS / 2} y={r * CS + CS / 2 + 3.5} textAnchor="middle" fontSize={9.5} fill="currentColor" fillOpacity={0.8}>
              {f1(v)}
            </text>
          )}
        </g>,
      );
    }
  return (
    <g pointerEvents="none">
      {cells}
      {Array.from({ length: N + 1 }, (_, i) => (
        <g key={i} stroke="currentColor" strokeOpacity={0.12}>
          <line x1={i * CS} x2={i * CS} y1={0} y2={N * CS} />
          <line x1={0} x2={N * CS} y1={i * CS} y2={i * CS} />
        </g>
      ))}
      {Array.from({ length: N / 2 + 1 }, (_, i) => (
        <g key={`t${i}`} fontSize={10} fill="currentColor" fillOpacity={0.55}>
          <text x={i * 2 * CS} y={-6} textAnchor="middle">
            {i * 2}
          </text>
          <text x={-6} y={i * 2 * CS + 3.5} textAnchor="end">
            {i * 2}
          </text>
        </g>
      ))}
    </g>
  );
}

function OutputGrid({ values, label }: { values: number[][]; label: string }) {
  const k = values.length;
  return (
    <div>
      <div className="mb-1 text-xs text-foreground/60">{label}</div>
      <div className="inline-grid gap-0.5" style={{ gridTemplateColumns: `repeat(${k}, minmax(0, 1fr))` }}>
        {values.flatMap((row, i) =>
          row.map((v, j) => (
            <div
              key={`${i}-${j}`}
              className="grid h-11 w-11 place-items-center rounded border border-border font-mono text-xs"
              style={{ background: `color-mix(in srgb, ${HEAT} ${Math.round(5 + (v / 9) * 60)}%, transparent)` }}
            >
              {f2(v)}
            </div>
          )),
        )}
      </div>
    </div>
  );
}

const px = (v: number) => (v / STRIDE) * CS;

export function RoiAlignDemo() {
  const [roi, setRoi] = useState<Roi>(PRESETS[0].roi);
  const [k, setK] = useState(2);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hover, setHover] = useState<Sample | null>(null);
  const [useMax, setUseMax] = useState(false);

  const pool = useMemo(() => roiPool(roi, k), [roi, k]);
  const align = useMemo(() => roiAlign(roi, k, useMax), [roi, k, useMax]);

  const toImage = (e: ReactPointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return { x: (p.x / CS) * STRIDE, y: (p.y / CS) * STRIDE };
  };
  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const handle = (e.target as Element).getAttribute("data-handle") as Handle | null;
    if (!handle) return;
    const p = toImage(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ handle, px: p.x, py: p.y, start: roi });
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!drag) return;
    const p = toImage(e);
    setRoi(moveRoi(drag, Math.round(p.x - drag.px), Math.round(p.y - drag.py)));
  };
  const endDrag = () => setDrag(null);

  const real = { x1: px(roi.x1), y1: px(roi.y1), x2: px(roi.x2), y2: px(roi.y2) };
  const rounded = { x1: pool.rx1 * CS, y1: pool.ry1 * CS, x2: pool.rx2 * CS, y2: pool.ry2 * CS };
  const near = {
    c0: Math.max(0, Math.min(pool.rx1, Math.floor(roi.x1 / STRIDE)) - 1),
    c1: Math.min(N, Math.max(pool.rx2, Math.ceil(roi.x2 / STRIDE)) + 1),
    r0: Math.max(0, Math.min(pool.ry1, Math.floor(roi.y1 / STRIDE)) - 1),
    r1: Math.min(N, Math.max(pool.ry2, Math.ceil(roi.y2 / STRIDE)) + 1),
  };

  const roundedPx = { x1: pool.rx1 * STRIDE, y1: pool.ry1 * STRIDE, x2: pool.rx2 * STRIDE, y2: pool.ry2 * STRIDE };
  const shifts = [roundedPx.x1 - roi.x1, roundedPx.y1 - roi.y1, roundedPx.x2 - roi.x2, roundedPx.y2 - roi.y2];
  const ix = Math.max(0, Math.min(roi.x2, roundedPx.x2) - Math.max(roi.x1, roundedPx.x1));
  const iy = Math.max(0, Math.min(roi.y2, roundedPx.y2) - Math.max(roi.y1, roundedPx.y1));
  const inter = ix * iy;
  const aReal = (roi.x2 - roi.x1) * (roi.y2 - roi.y1);
  const aRound = (roundedPx.x2 - roundedPx.x1) * (roundedPx.y2 - roundedPx.y1);
  const union = aReal + aRound - inter;
  const misaligned = union - inter;

  const poolValues = pool.bins.map((row) => row.map((b) => b.value));
  const alignValues = align.bins.map((row) => row.map((b) => b.value));
  const maxDiff = Math.max(...poolValues.flatMap((row, i) => row.map((v, j) => Math.abs(v - alignValues[i][j]))));

  const hovered = hover && hover.bi < k && hover.bj < k ? align.bins[hover.bi][hover.bj].samples[hover.s] : null;
  const hoveredInterp = hovered ? bilinear(hovered.x, hovered.y) : null;

  const handles = (b: typeof real, color: string) =>
    (
      [
        ["nw", b.x1, b.y1],
        ["ne", b.x2, b.y1],
        ["sw", b.x1, b.y2],
        ["se", b.x2, b.y2],
      ] as [Handle, number, number][]
    ).map(([h, x, y]) => (
      <g key={h} className={h === "nw" || h === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"}>
        <rect x={x - 4.5} y={y - 4.5} width={9} height={9} rx={2} fill={color} stroke="#0b1020" strokeWidth={1} pointerEvents="none" />
        <circle data-handle={h} cx={x} cy={y} r={12} fill="transparent" />
      </g>
    ));

  const svgProps = {
    viewBox: `${-M} ${-M} ${N * CS + M + 6} ${N * CS + M + 6}`,
    className: "w-full touch-none select-none rounded-lg bg-inset text-foreground",
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };
  const moveCursor = drag?.handle === "move" ? "cursor-grabbing" : "cursor-grab";

  return (
    <DemoFrame
      title="RoI pooling and RoIAlign"
      subtitle="A 16 × 16 feature map at stride 16: each cell stands for 16 × 16 pixels of the image. Drag the region (RoI) or its corners. Both methods turn it into the same small grid; only RoIAlign keeps the exact position."
    >
      <div data-demo="roi-align">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <Button key={p.label} onClick={() => setRoi(p.roi)}>
              {p.label}
            </Button>
          ))}
          <span className="ml-1 text-sm text-foreground/60">Output size:</span>
          {[2, 4].map((n) => (
            <Button key={n} primary={k === n} onClick={() => setK(n)}>
              {n} × {n}
            </Button>
          ))}
          <span className="ml-1 text-sm text-foreground/60">RoIAlign combines its 4 samples by:</span>
          <Button primary={!useMax} onClick={() => setUseMax(false)}>
            mean
          </Button>
          <Button primary={useMax} onClick={() => setUseMax(true)}>
            max
          </Button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="min-w-0">
            <h5 className="mb-1 text-sm font-semibold">RoI pooling: round, then take the max</h5>
            <svg {...svgProps} role="img" aria-label="RoI pooling: the region rounded to whole cells and split into bins">
              <HeatMap near={near} />
              <path
                d={`M${real.x1} ${real.y1}H${real.x2}V${real.y2}H${real.x1}Z M${rounded.x1} ${rounded.y1}H${rounded.x2}V${rounded.y2}H${rounded.x1}Z`}
                fillRule="evenodd"
                fill={RED}
                fillOpacity={0.7}
                pointerEvents="none"
              />
              <g pointerEvents="none">
                {pool.bins.flat().map((b, i) => (
                  <g key={i}>
                    <rect
                      x={b.c0 * CS}
                      y={b.r0 * CS}
                      width={(b.c1 - b.c0) * CS}
                      height={(b.r1 - b.r0) * CS}
                      fill="none"
                      stroke={AMBER}
                      strokeWidth={1.5}
                      strokeOpacity={0.8}
                    />
                    <rect x={b.at.c * CS + 2} y={b.at.r * CS + 2} width={CS - 4} height={CS - 4} fill="none" stroke={AMBER} strokeWidth={2.5} rx={3} />
                  </g>
                ))}
                <rect
                  x={rounded.x1}
                  y={rounded.y1}
                  width={rounded.x2 - rounded.x1}
                  height={rounded.y2 - rounded.y1}
                  fill="none"
                  stroke={AMBER}
                  strokeWidth={3}
                />
              </g>
              <rect
                data-handle="move"
                x={real.x1}
                y={real.y1}
                width={real.x2 - real.x1}
                height={real.y2 - real.y1}
                fill="transparent"
                stroke="currentColor"
                strokeWidth={2}
                strokeDasharray="6 4"
                className={moveCursor}
              />
              {handles(real, "#e2e8f0")}
            </svg>
            <p className="mt-1 text-xs text-foreground/60">
              Dashed: the real region. Amber: rounded to whole cells, with its bins and the max cell of each bin. Red: the area
              that is gained or lost by rounding.
            </p>
          </div>

          <div className="min-w-0">
            <h5 className="mb-1 text-sm font-semibold">RoIAlign: exact bins, 4 bilinear samples each</h5>
            <svg {...svgProps} role="img" aria-label="RoIAlign: the exact region split into equal bins with four sampling points each">
              <HeatMap near={near} />
              <g pointerEvents="none">
                {Array.from({ length: k + 1 }, (_, i) => (
                  <g key={i} stroke={GREEN} strokeWidth={1.5} strokeOpacity={0.8}>
                    <line x1={px(roi.x1) + i * align.bw * CS} x2={px(roi.x1) + i * align.bw * CS} y1={real.y1} y2={real.y2} />
                    <line x1={real.x1} x2={real.x2} y1={px(roi.y1) + i * align.bh * CS} y2={px(roi.y1) + i * align.bh * CS} />
                  </g>
                ))}
              </g>
              <rect
                data-handle="move"
                x={real.x1}
                y={real.y1}
                width={real.x2 - real.x1}
                height={real.y2 - real.y1}
                fill="transparent"
                stroke={GREEN}
                strokeWidth={3}
                className={moveCursor}
              />
              {hovered && hoveredInterp && (
                <g pointerEvents="none">
                  {hoveredInterp.parts.map((p, i) => (
                    <g key={i}>
                      <line
                        x1={hovered.x * CS}
                        y1={hovered.y * CS}
                        x2={(p.c + 0.5) * CS}
                        y2={(p.r + 0.5) * CS}
                        stroke={AMBER}
                        strokeWidth={1 + 3 * p.w}
                      />
                      <circle cx={(p.c + 0.5) * CS} cy={(p.r + 0.5) * CS} r={3} fill={AMBER} />
                    </g>
                  ))}
                </g>
              )}
              {align.bins.flatMap((row, bi) =>
                row.flatMap((bin, bj) =>
                  bin.samples.map((p, s) => {
                    const on = hover?.bi === bi && hover?.bj === bj && hover?.s === s;
                    return (
                      <circle
                        key={`${bi}-${bj}-${s}`}
                        data-sample={`${bi}-${bj}-${s}`}
                        cx={p.x * CS}
                        cy={p.y * CS}
                        r={on ? 5.5 : 3.5}
                        fill={on ? AMBER : GREEN}
                        stroke="#0b1020"
                        strokeWidth={1}
                        className="cursor-help"
                        onPointerEnter={() => setHover({ bi, bj, s })}
                        onClick={() => setHover({ bi, bj, s })}
                      />
                    );
                  }),
                ),
              )}
              {handles(real, GREEN)}
            </svg>
            <p className="mt-1 text-xs text-foreground/60">
              Green: the exact region and its equal bins. Dots: sampling points. Hover a dot to see the 4 cells it blends.
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="flex flex-wrap items-end gap-4">
            <OutputGrid values={poolValues} label={`RoI pooling output (${k} × ${k}, max per bin)`} />
            <div className="min-w-[min(100%,15rem)] flex-1 rounded-lg bg-inset p-3 text-sm" data-roi-error>
              Real region x {roi.x1} to {roi.x2}, y {roi.y1} to {roi.y2} px, which is cells {f2(roi.x1 / STRIDE)} to{" "}
              {f2(roi.x2 / STRIDE)} and {f2(roi.y1 / STRIDE)} to {f2(roi.y2 / STRIDE)}. Rounded to cells {pool.rx1} to {pool.rx2}{" "}
              and {pool.ry1} to {pool.ry2}, which is x {roundedPx.x1} to {roundedPx.x2}, y {roundedPx.y1} to {roundedPx.y2} px.
              <div className="mt-1 font-medium text-red-300">
                Edges move: left {signed(shifts[0])}, top {signed(shifts[1])}, right {signed(shifts[2])}, bottom{" "}
                {signed(shifts[3])} px; {misaligned.toLocaleString("en-US")} px² gained or lost; IoU with the real region{" "}
                {f2(union > 0 ? inter / union : 0)}.
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <OutputGrid values={alignValues} label={`RoIAlign output (${k} × ${k}, ${useMax ? "max" : "mean"} of 4 samples)`} />
            <div className="min-w-[min(100%,15rem)] flex-1 rounded-lg bg-inset p-3 font-mono text-[12px] leading-5" data-sample-info>
              {hovered && hoveredInterp ? (
                <>
                  <div className="font-sans text-sm">
                    Sample at x = {f2(hovered.x)}, y = {f2(hovered.y)} cells
                  </div>
                  {hoveredInterp.parts.map((p, i) => (
                    <div key={i}>
                      {f2(p.w)} × {f1(MAP[p.r][p.c])} <span className="text-foreground/50">(cell {p.c}, {p.r})</span>
                    </div>
                  ))}
                  <div className="border-t border-border pt-0.5">= {f2(hoveredInterp.value)}</div>
                </>
              ) : (
                <span className="font-sans text-sm text-foreground/60">
                  Hover or tap a sampling point to see its bilinear interpolation.
                </span>
              )}
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm text-foreground/70">
          Largest difference between the two outputs: <span className="font-mono text-accent-2">{f2(maxDiff)}</span>. The four
          bilinear weights of a sample always add up to 1: a sample close to a cell center takes most of that cell&apos;s value.
        </p>
      </div>
    </DemoFrame>
  );
}
