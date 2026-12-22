import { DiagramFrame } from "../content/Layout";

// Data from lesson 3: the three points (1, 2), (2, 3), (3, 5).
const xs = [1, 2, 3];
const ys = [2, 3, 5];
const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const mse = (w: number, b: number) => mean(xs.map((x, i) => (w * x + b - ys[i]) ** 2));

const xm = mean(xs);
const ym = mean(ys);
const W_BEST = xs.reduce((s, x, i) => s + (x - xm) * (ys[i] - ym), 0) / xs.reduce((s, x) => s + (x - xm) ** 2, 0);
const B_BEST = ym - W_BEST * xm;
const L_MIN = mse(W_BEST, B_BEST);
// L(w, b) = L_MIN + d^T A d with d = (w - w*, b - b*) and A = [[mean(x^2), mean(x)], [mean(x), 1]].
const A11 = mean(xs.map((x) => x * x));
const A12 = xm;

// Main plot: w from -0.5 to 3.5, b from -3.5 to 4.
const P = { left: 78, top: 44, w: 440, h: 300 };
const W_MIN = -0.5;
const W_MAX = 3.5;
const B_MIN = -3.5;
const B_MAX = 4;
const px = (w: number) => P.left + ((w - W_MIN) / (W_MAX - W_MIN)) * P.w;
const py = (b: number) => P.top + P.h - ((b - B_MIN) / (B_MAX - B_MIN)) * P.h;

// Inset: x from 0 to 4, y from -1 to 8.
const I = { left: 78, top: 448, w: 180, h: 180 };
const ix = (x: number) => I.left + (x / 4) * I.w;
const iy = (y: number) => I.top + I.h - ((y + 1) / 9) * I.h;

const levels = [0.25, 0.5, 1, 2, 4];

function contour(level: number) {
  const c = level - L_MIN;
  const pts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const t = (k / 120) * 2 * Math.PI;
    const u = [Math.cos(t), Math.sin(t)];
    const q = A11 * u[0] * u[0] + 2 * A12 * u[0] * u[1] + u[1] * u[1];
    const r = Math.sqrt(c / q);
    pts.push(`${px(W_BEST + r * u[0]).toFixed(1)},${py(B_BEST + r * u[1]).toFixed(1)}`);
  }
  return `M${pts.join(" L")} Z`;
}

const candidates = [
  { w: 0.5, b: 2, color: "#22d3ee" },
  { w: 2.5, b: -1, color: "#f472b6" },
  { w: 1, b: -0.5, color: "#fbbf24" },
  { w: W_BEST, b: B_BEST, color: "#34d399", best: true },
];

// 2 decimals at most, no trailing zeros, a real minus sign.
const fmt = (v: number) => String(Number(v.toFixed(2))).replace("-", "\u2212");

function Star({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const pts: string[] = [];
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r * 0.45;
    pts.push(`${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`);
  }
  return <polygon points={pts.join(" ")} fill={fill} stroke="currentColor" strokeWidth={1} />;
}

export function LossBowlDiagram() {
  return (
    <DiagramFrame caption="Top: the MSE of the points (1, 2), (2, 3), (3, 5) for every choice of w and b. Each ring joins choices with the same MSE (0.25, 0.5, 1, 2, 4). Bottom: the lines that the four marked choices draw.">
      <svg
        viewBox="0 0 540 660"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label={`Contour plot of the mean squared error over the slope w and the intercept b. The rings are long ellipses around the minimum at w = 1.5, b = 0.33, where the MSE is ${L_MIN.toFixed(3)}. Three other choices of w and b are marked, with higher MSE. Below, a small plot shows the three data points and the four lines.`}
      >
        <defs>
          <clipPath id="lb-main">
            <rect x={P.left} y={P.top} width={P.w} height={P.h} />
          </clipPath>
          <clipPath id="lb-inset">
            <rect x={I.left} y={I.top} width={I.w} height={I.h} />
          </clipPath>
        </defs>

        <text x={P.left} y={24} fill="currentColor" fontSize={16} fontWeight={600}>
          MSE for every (w, b)
        </text>

        <g clipPath="url(#lb-main)">
          {levels
            .slice()
            .reverse()
            .map((lv, k) => (
              <path key={lv} d={contour(lv)} fill="#7c5cff" fillOpacity={0.09} stroke="#7c5cff" strokeOpacity={0.45 + k * 0.1} strokeWidth={1.5} />
            ))}
        </g>
        <rect x={P.left} y={P.top} width={P.w} height={P.h} fill="none" stroke="currentColor" strokeOpacity={0.4} />

        {[0, 1, 2, 3].map((w) => (
          <g key={w}>
            <line x1={px(w)} x2={px(w)} y1={P.top + P.h} y2={P.top + P.h + 6} stroke="currentColor" strokeOpacity={0.5} />
            <text x={px(w)} y={P.top + P.h + 23} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.7}>
              {w}
            </text>
          </g>
        ))}
        {[-3, -2, -1, 0, 1, 2, 3, 4].map((b) => (
          <g key={b}>
            <line x1={P.left - 6} x2={P.left} y1={py(b)} y2={py(b)} stroke="currentColor" strokeOpacity={0.5} />
            <text x={P.left - 10} y={py(b)} textAnchor="end" dominantBaseline="central" fill="currentColor" fontSize={14} opacity={0.7}>
              {fmt(b)}
            </text>
          </g>
        ))}
        <text x={P.left + P.w / 2} y={P.top + P.h + 48} textAnchor="middle" fill="currentColor" fontSize={16}>
          w (slope)
        </text>
        <text x={22} y={P.top + P.h / 2} textAnchor="middle" fill="currentColor" fontSize={16} transform={`rotate(-90 22 ${P.top + P.h / 2})`}>
          b (intercept)
        </text>

        {candidates.map((c) =>
          c.best ? (
            <Star key={c.color} x={px(c.w)} y={py(c.b)} r={11} fill={c.color} />
          ) : (
            <circle key={c.color} cx={px(c.w)} cy={py(c.b)} r={7} fill={c.color} stroke="currentColor" strokeWidth={1} />
          ),
        )}
        <text x={px(W_BEST) + 16} y={py(B_BEST) - 8} fill="currentColor" fontSize={15} fontWeight={600}>
          minimum
        </text>

        {/* the same choices as lines on the data */}
        <line x1={0} x2={540} y1={412} y2={412} stroke="currentColor" strokeOpacity={0.15} />
        <text x={P.left} y={436} fill="currentColor" fontSize={16} fontWeight={600}>
          The same choices as lines
        </text>
        <rect x={I.left} y={I.top} width={I.w} height={I.h} rx={6} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.4} />
        <g clipPath="url(#lb-inset)">
          {candidates.map((c) => (
            <line key={c.color} x1={ix(0)} y1={iy(c.b)} x2={ix(4)} y2={iy(4 * c.w + c.b)} stroke={c.color} strokeWidth={c.best ? 3.5 : 2.5} />
          ))}
        </g>
        {xs.map((x, i) => (
          <circle key={x} cx={ix(x)} cy={iy(ys[i])} r={5.5} fill="currentColor" />
        ))}
        {[0, 2, 4].map((x) => (
          <text key={x} x={ix(x)} y={I.top + I.h + 20} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.7}>
            {x}
          </text>
        ))}
        {[0, 4, 8].map((y) => (
          <text key={y} x={I.left - 8} y={iy(y)} textAnchor="end" dominantBaseline="central" fill="currentColor" fontSize={14} opacity={0.7}>
            {y}
          </text>
        ))}

        {candidates.map((c, k) => {
          const y = I.top + 22 + k * 44;
          return (
            <g key={c.color}>
              <line x1={I.left + I.w + 26} x2={I.left + I.w + 52} y1={y} y2={y} stroke={c.color} strokeWidth={c.best ? 4 : 3} />
              <text x={I.left + I.w + 62} y={y} dominantBaseline="central" fill="currentColor" fontSize={15} fontWeight={c.best ? 700 : 400}>
                {`w = ${fmt(c.w)}, b = ${fmt(c.b)}`}
              </text>
              <text x={I.left + I.w + 62} y={y + 19} dominantBaseline="central" fill="currentColor" fontSize={14} opacity={0.75}>
                {`MSE = ${mse(c.w, c.b).toFixed(c.best ? 3 : 2)}${c.best ? " (best)" : ""}`}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
