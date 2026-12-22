"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Example corners of a page photographed at an angle, in photo pixels.
const P: [number, number][] = [
  [75, 30],
  [205, 48],
  [228, 262],
  [38, 246],
];
const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// Output size as scanner code usually picks it: the longer of each pair of opposite sides.
const OUT_W = Math.round(Math.max(dist(P[0], P[1]), dist(P[3], P[2])));
const OUT_H = Math.round(Math.max(dist(P[0], P[3]), dist(P[1], P[2])));
const LINES = [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82];
const LINE_END = [0.88, 0.8, 0.86, 0.6, 0.88, 0.84, 0.7, 0.5];

function bilinear(u: number, v: number): [number, number] {
  const top = [P[0][0] + u * (P[1][0] - P[0][0]), P[0][1] + u * (P[1][1] - P[0][1])];
  const bot = [P[3][0] + u * (P[2][0] - P[3][0]), P[3][1] + u * (P[2][1] - P[3][1])];
  return [top[0] + v * (bot[0] - top[0]), top[1] + v * (bot[1] - top[1])];
}

const f = (p: [number, number]) => `(${p[0]}, ${p[1]})`;

const steps: AnimStep[] = [
  { label: <>A phone photo of a page, taken at an angle. The page is a slanted four-sided shape on a table.</>, ms: 2400 },
  { label: <>cvtColor to gray: one brightness number per pixel. Color is not needed to find the page.</> },
  { label: <>GaussianBlur 5 × 5: small details such as the letters and the table grain fade, so they will not turn into edges.</> },
  { label: <>Canny: only the strong brightness changes remain. The outline of the page is the longest closed edge.</> },
  {
    label: (
      <>
        findContours and approxPolyDP: the largest outline with 4 corners is the page, at {P.map(f).join(", ")} (example values).
      </>
    ),
    ms: 3000,
  },
  {
    label: (
      <>
        getPerspectiveTransform and warpPerspective map the 4 corners to an upright rectangle of {OUT_W} × {OUT_H} pixels, the longer of each pair of opposite sides.
      </>
    ),
    ms: 3000,
  },
  { label: <>adaptiveThreshold: ink becomes black and paper white, and the gray shading of the photo is gone. The scan is ready.</>, ms: 2600 },
];

const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";

/** A document scanner, step by step: gray, blur, edges, the four corners, the perspective warp and the threshold. */
export function DocScanAnimDiagram() {
  const oy = 26;
  const ox = 10;
  const outX = 290;
  const outY = oy + 24;
  const k = Math.min(1, 236 / OUT_H);
  const w = OUT_W * k;
  const h = OUT_H * k;
  const quad = P.map(([x, y]) => `${x + ox},${y + oy}`).join(" ");
  const outCorners: [number, number][] = [
    [outX, outY],
    [outX + w, outY],
    [outX + w, outY + h],
    [outX, outY + h],
  ];
  return (
    <AnimatedDiagram
      title="How a scanner app straightens a page"
      size="md"
      steps={steps}
      ariaLabel={`Animation of a document scanner: a photo of a slanted page is turned gray, blurred, reduced to edges, its four corners are found, it is warped to an upright ${OUT_W} by ${OUT_H} pixel page and thresholded to black ink on white paper.`}
      caption="The same OpenCV functions you meet in this lesson, in the order a scanner app uses them."
    >
      {(s) => {
        const color = s === 0;
        const blur = s === 2;
        const edges = s >= 3;
        const corners = s >= 4;
        const warped = s >= 5;
        const binary = s >= 6;
        return (
          <svg viewBox="0 0 500 320" className="mx-auto h-auto w-full max-w-2xl">
            <g fontSize={15} fontWeight={600} fill="currentColor">
              <text x={ox} y={16}>
                photo
              </text>
              <text x={outX} y={16} opacity={warped ? 1 : 0.35}>
                output
              </text>
            </g>
            <rect x={ox} y={oy} width={260} height={285} rx={8} fill={color ? AMBER : "currentColor"} fillOpacity={color ? 0.22 : 0.1} stroke="currentColor" strokeOpacity={0.3} />
            <g opacity={edges ? 0.2 : 1} style={{ filter: blur ? "blur(2px)" : "none" }}>
              <polygon points={quad} fill={color ? CYAN : "currentColor"} fillOpacity={color ? 0.14 : 0.16} stroke="currentColor" strokeOpacity={0.4} />
              {LINES.map((v, i) => {
                const a = bilinear(0.12, v);
                const b = bilinear(LINE_END[i], v);
                return <line key={i} x1={a[0] + ox} y1={a[1] + oy} x2={b[0] + ox} y2={b[1] + oy} stroke="currentColor" strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />;
              })}
            </g>
            <polygon points={quad} fill="none" stroke={CYAN} strokeWidth={3} opacity={edges ? 1 : 0} />
            {P.map(([x, y], i) => (
              <g key={i} opacity={corners ? 1 : 0}>
                <circle cx={x + ox} cy={y + oy} r={9} fill={VIOLET} />
                <text x={x + ox} y={y + oy + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">
                  {i + 1}
                </text>
              </g>
            ))}
            {P.map(([x, y], i) => (
              <line key={`c${i}`} x1={x + ox} y1={y + oy} x2={outCorners[i][0]} y2={outCorners[i][1]} stroke={VIOLET} strokeWidth={1.5} strokeDasharray="5 5" opacity={warped && !binary ? 0.8 : 0} />
            ))}

            <g opacity={warped ? 1 : 0}>
              <rect x={outX} y={outY} width={w} height={h} fill="currentColor" fillOpacity={binary ? 0 : 0.16} stroke="currentColor" strokeOpacity={binary ? 0.9 : 0.4} strokeWidth={binary ? 2 : 1} />
              {LINES.map((v, i) => (
                <line key={i} x1={outX + 0.12 * w} y1={outY + v * h} x2={outX + LINE_END[i] * w} y2={outY + v * h} stroke="currentColor" strokeOpacity={binary ? 1 : 0.6} strokeWidth={binary ? 4 : 3} strokeLinecap={binary ? "butt" : "round"} />
              ))}
              {outCorners.map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r={5} fill={VIOLET} opacity={binary ? 0 : 1} />
              ))}
              <text x={outX + w / 2} y={outY + h + 22} textAnchor="middle" fontSize={14} fill="currentColor">
                {`${OUT_W} × ${OUT_H} px`}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
