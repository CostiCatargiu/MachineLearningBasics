import { DiagramFrame } from "../content/Layout";

// f(x, y) = 0.05 x² + 2 y², the valley of this lesson. The gradient descent path is computed
// (η = 0.45, the zig-zag of the box above); momentum and Adam are sketches of their typical paths.
const grad = (p: number[]) => [0.1 * p[0], 4 * p[1]];
const start = [-10, 1];
const steps = 30;

function gd(lr: number) {
  let p = start;
  const out = [p];
  for (let i = 0; i < steps; i++) {
    const g = grad(p);
    p = [p[0] - lr * g[0], p[1] - lr * g[1]];
    out.push(p);
  }
  return out;
}

const momentumSketch = [
  [-10, 1],
  [-9.1, -0.55],
  [-7.7, -0.4],
  [-6.2, 0.3],
  [-4.6, 0.2],
  [-3, -0.13],
  [-1.5, -0.07],
  [0.2, 0.05],
  [0.9, 0.02],
  [0.5, -0.02],
  [0, 0],
];

const adamSketch = [
  [-10, 1],
  [-9.3, 0.45],
  [-8.3, 0.15],
  [-6.5, 0.04],
  [-4, 0.01],
  [-1.5, 0],
  [0, 0],
];

const runs = [
  { name: "Gradient descent", note: "zig-zags, then crawls", color: "#fbbf24", pts: gd(0.45), dots: true },
  { name: "Momentum", note: "smooth swings, overshoots", color: "#22d3ee", pts: momentumSketch, dots: false },
  { name: "Adam", note: "more direct", color: "#f472b6", pts: adamSketch, dots: false },
];

const view = { x0: -11, x1: 2, y0: -1.5, y1: 1.5 };
const box = { left: 30, top: 30, width: 900, height: 320 };
const sx = (x: number) => box.left + ((x - view.x0) / (view.x1 - view.x0)) * box.width;
const sy = (y: number) => box.top + ((view.y1 - y) / (view.y1 - view.y0)) * box.height;
const kx = box.width / (view.x1 - view.x0);
const ky = box.height / (view.y1 - view.y0);
const levels = [0.02, 0.1, 0.3, 0.7, 1.4, 2.5, 4, 6, 8.5];

// A smooth curve through the points (Catmull-Rom spline as cubic Béziers).
function smooth(pts: number[][]) {
  const p = pts.map(([x, y]) => [sx(x), sy(y)]);
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(i - 1, 0)];
    const b = p[i];
    const c = p[i + 1];
    const e = p[Math.min(i + 2, p.length - 1)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

export function OptimizerPathsDiagram() {
  return (
    <DiagramFrame caption={`Typical paths from the same start (−10, 1) on the valley f(x, y) = 0.05x² + 2y². The gradient descent path is computed: ${steps} steps with η = 0.45, one dot per step. The momentum and Adam paths are sketches. The star is the minimum.`}>
      <svg
        viewBox="0 0 960 420"
        className="h-auto w-full"
        role="img"
        aria-label="Contour lines of a long, narrow valley with the minimum at the right. Gradient descent zig-zags across the valley and is still far from the minimum. Momentum swings in smooth curves and gets much closer. Adam heads more directly towards the minimum."
      >
        <defs>
          <clipPath id="op-clip">
            <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={12} />
          </clipPath>
        </defs>
        <rect x={box.left} y={box.top} width={box.width} height={box.height} rx={12} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.18} />
        <g clipPath="url(#op-clip)">
          {levels.map((c, i) => (
            <ellipse
              key={c}
              cx={sx(0)}
              cy={sy(0)}
              rx={Math.sqrt(c / 0.05) * kx}
              ry={Math.sqrt(c / 2) * ky}
              fill="#7c5cff"
              fillOpacity={0.05}
              stroke="#7c5cff"
              strokeOpacity={0.25 + 0.04 * (levels.length - i)}
              strokeWidth={1.2}
            />
          ))}
          {runs.map((r) => (
            <g key={r.name}>
              {r.dots ? (
                <polyline points={r.pts.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ")} fill="none" stroke={r.color} strokeWidth={2.2} strokeLinejoin="round" />
              ) : (
                <path d={smooth(r.pts)} fill="none" stroke={r.color} strokeWidth={3} strokeLinecap="round" />
              )}
              {r.dots &&
                r.pts.map((p, i) => <circle key={i} cx={sx(p[0])} cy={sy(p[1])} r={3.2} fill={r.color} stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.6} />)}
            </g>
          ))}
        </g>
        <circle cx={sx(start[0])} cy={sy(start[1])} r={7} fill="none" stroke="currentColor" strokeWidth={2} />
        <text x={sx(start[0]) + 14} y={sy(start[1]) - 10} fontSize={14} fill="currentColor">
          start
        </text>
        <path
          d={`M${sx(0)} ${sy(0) - 11} l3.2 7 7.6 0.8 -5.7 5.1 1.6 7.5 -6.7 -3.9 -6.7 3.9 1.6 -7.5 -5.7 -5.1 7.6 -0.8z`}
          fill="currentColor"
        />
        <text x={sx(0)} y={sy(0) + 28} textAnchor="middle" fontSize={14} fill="currentColor">
          minimum
        </text>

        {/* legend */}
        <g fontSize={14} fill="currentColor">
          {runs.map((r, i) => (
            <g key={r.name} transform={`translate(${90 + i * 290}, 382)`}>
              <line x1={0} y1={0} x2={30} y2={0} stroke={r.color} strokeWidth={3} />
              {r.dots && <circle cx={15} cy={0} r={3.6} fill={r.color} />}
              <text x={40} y={5} fontWeight={600}>
                {r.name}
              </text>
              <text x={40} y={24} fontSize={13} opacity={0.7}>
                {r.note}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </DiagramFrame>
  );
}
