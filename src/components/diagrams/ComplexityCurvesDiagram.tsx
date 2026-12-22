import { DiagramFrame } from "../content/Layout";

// Training and validation MSE against the polynomial degree. Computed by least squares on 15 evenly spaced training
// points and 30 validation points from sin(pi x) with Gaussian noise of 0.25 (one fixed random draw).
const DATA: [number, number, number][] = [
  [0, 0.4978, 0.5484],
  [1, 0.2465, 0.2325],
  [2, 0.2461, 0.2335],
  [3, 0.0784, 0.083],
  [4, 0.0777, 0.0832],
  [5, 0.061, 0.0826],
  [6, 0.0589, 0.0885],
  [7, 0.057, 0.0875],
  [8, 0.0551, 0.0918],
  [9, 0.0503, 0.092],
  [10, 0.0501, 0.0927],
  [11, 0.0469, 0.1617],
  [12, 0.0322, 1.0145],
];
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const X0 = 80;
const X1 = 560;
const Y0 = 40;
const Y1 = 290;
const LMIN = Math.log10(0.02);
const LMAX = Math.log10(1.5);
const px = (d: number) => +(X0 + (d / 12) * (X1 - X0)).toFixed(2);
const py = (v: number) => +(Y1 - ((Math.log10(v) - LMIN) / (LMAX - LMIN)) * (Y1 - Y0)).toFixed(2);
const path = (k: 1 | 2) => DATA.map((r, i) => `${i ? "L" : "M"}${px(r[0])} ${py(r[k])}`).join(" ");
const best = DATA.reduce((b, r) => (r[2] < b[2] ? r : b));

const ARIA = `Training and validation error against the polynomial degree, from 0 to 12, on a log scale. Both errors fall from degree 0 to 3. Between degree 3 and 10 the training error keeps falling slowly, from 0.078 to 0.050, while the validation error stays near 0.083 to 0.093. The lowest validation error, ${best[2]}, is at degree ${best[0]}. At degree 11 and 12 the training error falls further, to 0.032, but the validation error jumps to 0.16 and then 1.01.`;

export function ComplexityCurvesDiagram() {
  const ticks = [0.02, 0.05, 0.1, 0.2, 0.5, 1];
  return (
    <DiagramFrame caption="Training error falls with every extra degree; validation error falls, flattens, then shoots up. Computed on one random draw of 15 training and 30 validation points (example data, noise 0.25). The vertical axis is logarithmic: each grid line is a constant factor.">
      <svg viewBox="0 0 820 340" className="h-auto w-full" role="img" aria-label={ARIA}>
        <rect x={px(0)} y={Y0} width={px(2.5) - px(0)} height={Y1 - Y0} fill={AMBER} fillOpacity={0.08} />
        <rect x={px(2.5)} y={Y0} width={px(10.5) - px(2.5)} height={Y1 - Y0} fill={GREEN} fillOpacity={0.07} />
        <rect x={px(10.5)} y={Y0} width={px(12) - px(10.5)} height={Y1 - Y0} fill={PINK} fillOpacity={0.09} />
        <g fontSize={13} fontWeight={600} fill="currentColor" textAnchor="middle">
          <text x={(px(0) + px(2.5)) / 2} y={Y0 - 10}>underfitting</text>
          <text x={(px(2.5) + px(10.5)) / 2} y={Y0 - 10}>good range</text>
          <text x={(px(10.5) + px(12)) / 2} y={Y0 - 10}>overfit</text>
        </g>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={X0} x2={X1} y1={py(t)} y2={py(t)} stroke="currentColor" strokeOpacity={0.1} />
            <text x={X0 - 8} y={py(t) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.65}>
              {t}
            </text>
          </g>
        ))}
        {DATA.map((r) => (
          <text key={r[0]} x={px(r[0])} y={Y1 + 18} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.65}>
            {r[0]}
          </text>
        ))}
        <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke="currentColor" strokeOpacity={0.5} />
        <line x1={X0} x2={X0} y1={Y0} y2={Y1} stroke="currentColor" strokeOpacity={0.5} />
        <text x={(X0 + X1) / 2} y={Y1 + 40} textAnchor="middle" fontSize={13} fill="currentColor">
          Polynomial degree (model complexity)
        </text>
        <text x={22} y={(Y0 + Y1) / 2} textAnchor="middle" fontSize={13} fill="currentColor" transform={`rotate(-90 22 ${(Y0 + Y1) / 2})`}>
          MSE (log scale)
        </text>

        <path d={path(1)} fill="none" stroke={CYAN} strokeWidth={3} />
        <path d={path(2)} fill="none" stroke={PINK} strokeWidth={3} />
        {DATA.map((r) => (
          <g key={r[0]}>
            <circle cx={px(r[0])} cy={py(r[1])} r={4} fill={CYAN} />
            <circle cx={px(r[0])} cy={py(r[2])} r={4} fill="none" stroke={PINK} strokeWidth={2} />
          </g>
        ))}
        <circle cx={px(best[0])} cy={py(best[2])} r={9} fill="none" stroke="currentColor" strokeWidth={1.5} />

        <g fontSize={13} fill="currentColor">
          <line x1={600} x2={626} y1={60} y2={60} stroke={CYAN} strokeWidth={3} />
          <text x={634} y={65}>training MSE</text>
          <line x1={600} x2={626} y1={84} y2={84} stroke={PINK} strokeWidth={3} />
          <text x={634} y={89}>validation MSE</text>
          <text x={600} y={128} fontWeight={700}>Read the numbers</text>
          <text x={600} y={150}>degree 1: 0.247 and 0.233</text>
          <text x={600} y={170} opacity={0.75}>both high, close together</text>
          <text x={600} y={196}>{`degree ${best[0]}: ${best[1]} and ${best[2]}`}</text>
          <text x={600} y={216} opacity={0.75}>lowest validation error</text>
          <text x={600} y={242}>degree 12: 0.032 and 1.01</text>
          <text x={600} y={262} opacity={0.75}>best training, worst validation</text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
