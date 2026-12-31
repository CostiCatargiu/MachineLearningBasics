"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// Lesson 16: a 640 x 480 image, windows moved in steps of 8 pixels, 5 ms per classifier run.
const IW = 640;
const IH = 480;
const count = (w: number, h: number) => ((IW - w) / 8 + 1) * ((IH - h) / 8 + 1);
const SIZES = [
  { w: 64, h: 128, c: AMBER },
  { w: 32, h: 64, c: PINK },
  { w: 128, h: 256, c: VIOLET },
];
const N = SIZES.map((s) => count(s.w, s.h));
const TOTAL = N.reduce((a, b) => a + b, 0);
const ANCHORS = (IW / 16) * (IH / 16) * 9;
const n = (v: number) => v.toLocaleString("en-US");

// Window position in image pixels for each step, and which size it has.
const POS: ([number, number, number] | null)[] = [[0, 0, 0], [8, 0, 0], [16, 0, 0], [576, 0, 0], [0, 8, 0], [576, 352, 0], [304, 208, 1], [256, 112, 2], null, null, null];
const DONE = [0, 0, 0, 0, 0, 1, 2, 3, 3, 3, 3];

const steps: AnimStep[] = [
  { label: "Cut out a 64 × 128 window and ask a classifier: is there an object in it?" },
  { label: "Move the window 8 pixels to the right and ask again. That is one more full classifier run.", ms: 1200 },
  { label: "And again.", ms: 900 },
  { label: "After 73 runs the window reaches the right edge." },
  { label: "Go back to the left, 8 pixels lower, and start the next row." },
  { label: <>45 rows of 73 positions: <b>{n(N[0])}</b> runs for a single window size.</> },
  { label: <>Small objects need a smaller window: 32 × 64 adds {n(N[1])} runs.</> },
  { label: <>Large objects need a larger one: 128 × 256 adds {n(N[2])} runs.</> },
  { label: <>Total: <b>{n(TOTAL)}</b> runs. At 5 ms each, one image takes about {Math.round(TOTAL * 0.005)} seconds.</> },
  { label: <>A modern detector runs the CNN <b>once</b> on the whole image. Each cell of the feature map covers 16 × 16 pixels.</> },
  { label: <>Nine anchors at each of the 40 × 30 cells give {n(ANCHORS)} candidate boxes, more than the windows had, from that <b>single pass</b>.</> },
];

const K = 0.58;
const OX = 20;
const OY = 14;

export function SlidingWindowAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Thousands of windows, or one pass"
      steps={steps}
      ariaLabel="A window slides over a 640 by 480 street image in steps of 8 pixels. Three window sizes need 3,285, 4,081 and 1,885 classifier runs, 9,251 in total, about 46 seconds. A detector runs one CNN pass and scores 10,800 anchor boxes from a 40 by 30 feature map."
      caption="Times assume 5 ms per classifier run, as in the text."
    >
      {(s) => {
        const p = POS[s];
        const size = SIZES[p ? p[2] : 0];
        const one = s >= 9;
        return (
          <svg viewBox="0 0 760 306" className="mx-auto h-auto w-full max-w-4xl">
            {/* the street scene */}
            <rect x={OX} y={OY} width={IW * K} height={IH * K} rx={6} fill={CYAN} fillOpacity={0.08} stroke="currentColor" strokeOpacity={0.35} />
            <rect x={OX} y={OY + 330 * K} width={IW * K} height={150 * K} fill="currentColor" fillOpacity={0.1} />
            <g fill="currentColor" fillOpacity={0.14}>
              <rect x={OX + 40 * K} y={OY + 120 * K} width={120 * K} height={210 * K} />
              <rect x={OX + 190 * K} y={OY + 180 * K} width={90 * K} height={150 * K} />
              <rect x={OX + 470 * K} y={OY + 90 * K} width={130 * K} height={240 * K} />
            </g>
            <g fill={GREEN} fillOpacity={0.75}>
              <rect x={OX + 330 * K} y={OY + 330 * K} width={170 * K} height={56 * K} rx={8} />
              <rect x={OX + 362 * K} y={OY + 292 * K} width={100 * K} height={46 * K} rx={8} />
              <circle cx={OX + 366 * K} cy={OY + 390 * K} r={17 * K} />
              <circle cx={OX + 464 * K} cy={OY + 390 * K} r={17 * K} />
              <circle cx={OX + 320 * K} cy={OY + 226 * K} r={8 * K} />
              <rect x={OX + 312 * K} y={OY + 236 * K} width={16 * K} height={36 * K} rx={4} />
            </g>
            {/* feature-map grid */}
            <g opacity={one ? 1 : 0} stroke={CYAN} strokeOpacity={0.55} strokeWidth={0.7}>
              {Array.from({ length: 39 }, (_, i) => (
                <line key={`v${i}`} x1={OX + (i + 1) * 16 * K} x2={OX + (i + 1) * 16 * K} y1={OY} y2={OY + IH * K} />
              ))}
              {Array.from({ length: 29 }, (_, i) => (
                <line key={`h${i}`} y1={OY + (i + 1) * 16 * K} y2={OY + (i + 1) * 16 * K} x1={OX} x2={OX + IW * K} />
              ))}
            </g>
            <g opacity={s === 10 ? 1 : 0} fill="none" stroke={PINK} strokeWidth={1.6}>
              {[64, 128, 256].flatMap((a) =>
                [0.5, 1, 2].map((r) => {
                  const w = (a / Math.sqrt(r)) * K;
                  const h = a * Math.sqrt(r) * K;
                  return <rect key={`${a}-${r}`} x={OX + 344 * K - w / 2} y={OY + 248 * K - h / 2} width={w} height={h} />;
                }),
              )}
              <circle cx={OX + 344 * K} cy={OY + 248 * K} r={4} fill={PINK} />
            </g>
            <g opacity={p ? 1 : 0} style={{ transform: `translate(${(p ? p[0] : 0) * K}px, ${(p ? p[1] : 0) * K}px)` }}>
              <rect x={OX} y={OY} width={size.w * K} height={size.h * K} fill={size.c} fillOpacity={0.25} stroke={size.c} strokeWidth={3} />
            </g>

            {/* counters */}
            <g fill="currentColor">
              <text x={424} y={34} fontSize={15} fontWeight={700} opacity={one ? 0.45 : 1}>
                Sliding window: one run per window
              </text>
              {SIZES.map((z, i) => (
                <g key={i} opacity={DONE[s] > i ? (one ? 0.5 : 1) : 0.15}>
                  <rect x={424} y={46 + i * 34} width={(N[i] / N[1]) * 200} height={24} rx={5} fill={z.c} fillOpacity={0.3} stroke={z.c} />
                  <text x={433} y={63 + i * 34} fontSize={13.5} fontWeight={600}>
                    {z.w} × {z.h}
                  </text>
                  <text x={738} y={63 + i * 34} textAnchor="end" fontSize={15} fontWeight={600}>
                    {n(N[i])}
                  </text>
                </g>
              ))}
              <g opacity={s >= 8 ? (one ? 0.6 : 1) : 0}>
                <line x1={424} x2={738} y1={152} y2={152} stroke="currentColor" strokeOpacity={0.5} />
                <text x={424} y={174} fontSize={15} fontWeight={700}>
                  about {Math.round(TOTAL * 0.005)} s per image
                </text>
                <text x={738} y={174} textAnchor="end" fontSize={17} fontWeight={700}>
                  {n(TOTAL)} runs
                </text>
              </g>
              <g opacity={one ? 1 : 0}>
                <rect x={414} y={198} width={334} height={86} rx={12} fill={CYAN} fillOpacity={0.12} stroke={CYAN} strokeWidth={2} />
                <text x={430} y={224} fontSize={15} fontWeight={700}>
                  Detector: one run for the image
                </text>
                <text x={430} y={248} fontSize={14}>
                  40 × 30 = 1,200 cells
                </text>
                <text x={430} y={270} fontSize={14} opacity={s === 10 ? 1 : 0}>
                  × 9 anchors = {n(ANCHORS)} boxes
                </text>
              </g>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
