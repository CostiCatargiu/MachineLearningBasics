"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// A 6 × 6 patch with a bright round blob (1 = bright, 0 = dark). The cell is its inner 4 × 4 pixels;
// the outer ring only feeds the 3 × 3 Sobel windows.
const patch = [
  [0, 0, 0, 0, 0, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 1, 1, 1, 1, 0],
  [0, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, 0],
];
const pixels = Array.from({ length: 16 }, (_, k) => {
  const r = 1 + Math.floor(k / 4);
  const c = 1 + (k % 4);
  const p = (i: number, j: number) => patch[r + i][c + j];
  const gx = p(-1, 1) + 2 * p(0, 1) + p(1, 1) - (p(-1, -1) + 2 * p(0, -1) + p(1, -1));
  const gy = p(1, -1) + 2 * p(1, 0) + p(1, 1) - (p(-1, -1) + 2 * p(-1, 0) + p(-1, 1));
  const g = Math.hypot(gx, gy);
  const raw = (Math.atan2(gy, gx) * 180) / Math.PI;
  const theta = ((raw % 180) + 180) % 180;
  const bin = Math.floor(theta / 20);
  return { k, r, c, gx, gy, g, raw, theta, bin };
});
const hists = pixels.map((_, s) => {
  const h = Array<number>(9).fill(0);
  for (const px of pixels.slice(0, s + 1)) h[px.bin] += px.g;
  return h;
});
const HMAX = Math.max(...hists[hists.length - 1]);

const m = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
const d1 = (v: number) => (v < 0 ? `−${(-v).toFixed(1)}` : v.toFixed(1));
const f2 = (v: number) => v.toFixed(2);

const steps: AnimStep[] = pixels.map((px) => ({
  label: (
    <>
      Pixel {px.k + 1} of 16: G<sub>x</sub> = {m(px.gx)} and G<sub>y</sub> = {m(px.gy)}, so G = {f2(px.g)} and θ ={" "}
      {px.raw < 0 ? `${d1(px.raw)}°, which counts as ${d1(px.theta)}°` : `${d1(px.theta)}°`}. It adds {f2(px.g)} to bin {px.bin}
      {px.k === 15 ? ". All 16 pixels have voted: these 9 numbers describe the cell." : "."}
    </>
  ),
  ms: px.k === 0 ? 3200 : px.k === 15 ? 4000 : px.raw < 0 && pixels[px.k - 1].raw >= 0 ? 2800 : 1500,
}));

const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const CYAN = "#22d3ee";
const C = 40;
const PX0 = 20;
const PY0 = 40;
const HX = 560;
const BW = 30;
const BSTEP = 36;
const BASE = 250;
const BH = 140;

/** A HOG cell histogram filling pixel by pixel: each pixel's Sobel gradient votes its strength into one of 9 direction bins. */
export function HogCellAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One HOG cell, pixel by pixel"
      steps={steps}
      ariaLabel={`Animation of an orientation histogram. A 6 by 6 patch holds a bright round blob; the cell is its inner 4 by 4 pixels. For each of the 16 pixels, Sobel filters give Gx and Gy, the strength G and the direction θ modulo 180 degrees, and the pixel adds G to bin floor(θ / 20). The finished histogram over bins 0 to 8 is ${hists[15].map(f2).join(", ")}.`}
      caption="Arrows point from dark to bright. Directions are unsigned: an arrow at −26.6° and one at 153.4° lie on the same line, so they share a bin."
    >
      {(s) => {
        const px = pixels[s];
        const h = hists[s];
        return (
          <svg viewBox="0 0 900 290" className="mx-auto h-auto w-full min-w-[640px]">
            <defs>
              <marker id="hog-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={VIOLET} />
              </marker>
            </defs>

            <text x={PX0 + 3 * C} y={24} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
              Patch 6 × 6, cell 4 × 4
            </text>
            {patch.map((row, i) =>
              row.map((v, j) => (
                <g key={`p${i}${j}`}>
                  <rect x={PX0 + j * C} y={PY0 + i * C} width={C} height={C} fill={AMBER} fillOpacity={v ? 0.3 : 0.02} stroke="currentColor" strokeOpacity={0.15} />
                  <text x={PX0 + j * C + 6} y={PY0 + i * C + 15} fontSize={12} fill="currentColor" opacity={0.45}>
                    {v}
                  </text>
                </g>
              )),
            )}
            <rect x={PX0 + C} y={PY0 + C} width={4 * C} height={4 * C} fill="none" stroke={CYAN} strokeWidth={2} strokeDasharray="6 4" />
            {pixels.map((p) => {
              const cx = PX0 + p.c * C + C / 2;
              const cy = PY0 + p.r * C + C / 2;
              const len = 4 * p.g;
              return (
                <line
                  key={`a${p.k}`}
                  x1={cx - (len / 2) * (p.gx / p.g)}
                  y1={cy - (len / 2) * (p.gy / p.g)}
                  x2={cx + (len / 2) * (p.gx / p.g)}
                  y2={cy + (len / 2) * (p.gy / p.g)}
                  stroke={VIOLET}
                  strokeWidth={p.k === s ? 3 : 2.2}
                  markerEnd="url(#hog-arrow)"
                  opacity={p.k <= s ? 1 : 0}
                />
              );
            })}
            <rect
              x={PX0}
              y={PY0}
              width={3 * C}
              height={3 * C}
              rx={4}
              fill="none"
              stroke={PINK}
              strokeWidth={3}
              style={{ transform: `translate(${(px.c - 1) * C}px, ${(px.r - 1) * C}px)` }}
            />

            <g fill="currentColor" fontSize={15}>
              <text x={292} y={24} fontSize={14} fontWeight={600}>
                {`Pixel ${px.k + 1}: row ${px.r}, column ${px.c}`}
              </text>
              <text x={292} y={68}>{`Gx = ${m(px.gx)},  Gy = ${m(px.gy)}`}</text>
              <text x={292} y={104}>{`G = √(${m(px.gx)}² + ${m(px.gy)}²) = ${f2(px.g)}`}</text>
              <text x={292} y={140}>{`θ = atan2(${m(px.gy)}, ${m(px.gx)}) = ${d1(px.raw)}°`}</text>
              <text x={292} y={164} fontSize={14} opacity={px.raw < 0 ? 0.85 : 0}>
                {`unsigned: ${d1(px.raw)}° + 180° = ${d1(px.theta)}°`}
              </text>
              <text x={292} y={200}>{`bin ⌊${d1(px.theta)} / 20⌋ = ${px.bin}`}</text>
              <rect x={288} y={218} width={220} height={34} rx={8} fill={PINK} fillOpacity={0.18} stroke={PINK} strokeWidth={1.5} />
              <text x={398} y={241} textAnchor="middle" fontWeight={700}>{`+${f2(px.g)} to bin ${px.bin}`}</text>
            </g>

            <text x={HX + (9 * BSTEP) / 2} y={24} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
              Histogram, 9 bins of 20°
            </text>
            <line x1={HX - 6} y1={BASE} x2={HX + 9 * BSTEP} y2={BASE} stroke="currentColor" strokeOpacity={0.5} />
            {h.map((v, b) => {
              const x = HX + b * BSTEP;
              const now = b === px.bin;
              return (
                <g key={`b${b}`}>
                  <rect
                    x={x}
                    y={BASE - BH}
                    width={BW}
                    height={BH}
                    fill={now ? PINK : VIOLET}
                    fillOpacity={now ? 0.45 : 0.3}
                    stroke={now ? PINK : VIOLET}
                    strokeWidth={1.5}
                    style={{ transform: `scaleY(${Math.max(0.001, v / HMAX)})`, transformOrigin: `0px ${BASE}px`, transformBox: "view-box" }}
                  />
                  <text x={x + BW / 2} y={BASE - BH - 14} textAnchor="middle" fontSize={12} fontWeight={now ? 700 : 400} fill="currentColor" opacity={v > 0 ? 1 : 0.35}>
                    {f2(v)}
                  </text>
                  <text x={x + BW / 2} y={BASE + 18} textAnchor="middle" fontSize={13} fill="currentColor" fontWeight={now ? 700 : 400}>
                    {b}
                  </text>
                </g>
              );
            })}
            <text x={HX + (9 * BSTEP) / 2} y={BASE + 36} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.65}>
              bin 0 is 0° to 20°, bin 8 is 160° to 180°
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
