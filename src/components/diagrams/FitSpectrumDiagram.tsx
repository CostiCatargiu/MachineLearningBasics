import { DiagramFrame } from "../content/Layout";

// The same 10 noisy training points in every panel, from y = 0.8 sin(2πx).
const truth = (x: number) => 0.8 * Math.sin(2 * Math.PI * x);
const trainX = [0.04, 0.14, 0.24, 0.34, 0.45, 0.55, 0.65, 0.76, 0.86, 0.96];
const trainNoise = [0.15, -0.12, 0.1, -0.18, 0.14, -0.1, 0.16, -0.14, 0.12, -0.15];
const trainY = trainX.map((x, i) => truth(x) + trainNoise[i]);
const valX = [0.09, 0.19, 0.29, 0.4, 0.5, 0.6, 0.7, 0.81, 0.91];
const valNoise = [-0.1, 0.12, -0.08, 0.15, -0.12, 0.1, -0.15, 0.1, -0.12];
const valY = valX.map((x, i) => truth(x) + valNoise[i]);

// Least-squares polynomial of a given degree (normal equations, Gaussian elimination).
function polyfit(degree: number) {
  const k = degree + 1;
  const M = Array.from({ length: k }, (_, r) => [
    ...Array.from({ length: k }, (_, c) => trainX.reduce((s, x) => s + x ** (r + c), 0)),
    trainX.reduce((s, x, i) => s + trainY[i] * x ** r, 0),
  ]);
  for (let c = 0; c < k; c++) {
    for (let r = c + 1; r < k; r++) {
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= k; j++) M[r][j] -= f * M[c][j];
    }
  }
  const w = new Array<number>(k).fill(0);
  for (let r = k - 1; r >= 0; r--) {
    let s = M[r][k];
    for (let j = r + 1; j < k; j++) s -= M[r][j] * w[j];
    w[r] = s / M[r][r];
  }
  return (x: number) => w.reduce((s, wi, i) => s + wi * x ** i, 0);
}

// Underfitting: the least-squares straight line. Good fit: the least-squares cubic.
const line = polyfit(1);
const cubic = polyfit(3);

// Overfitting: the degree-9 polynomial through all 10 points (Lagrange form).
const interp = (x: number) =>
  trainX.reduce((s, xi, i) => s + trainY[i] * trainX.reduce((p, xj, j) => (j === i ? p : (p * (x - xj)) / (xi - xj)), 1), 0);

const mse = (f: (x: number) => number, X: number[], Y: number[]) => X.reduce((s, x, i) => s + (f(x) - Y[i]) ** 2, 0) / X.length;

const panels = [
  { title: "Underfitting", sub: "degree 1: too simple for the curve", f: line },
  { title: "Good fit", sub: "degree 3: follows the trend", f: cubic },
  { title: "Overfitting", sub: "degree 9: passes through every point", f: interp },
].map((p) => ({ ...p, train: mse(p.f, trainX, trainY), val: mse(p.f, valX, valY) }));

const W = 290;
const plot = { left: 14, top: 72, width: 262, height: 190 };
const px = (x: number) => plot.left + 6 + x * (plot.width - 12);
const py = (y: number) => plot.top + plot.height / 2 - y * 66;

function path(f: (x: number) => number) {
  const pts: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const x = i / 200;
    const y = Math.max(-3, Math.min(3, f(x)));
    pts.push(`${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`);
  }
  return pts.join(" ");
}

const barMax = 0.25; // error that fills the whole bar
const barX = 112;
const barW = 150;

export function FitSpectrumDiagram() {
  return (
    <DiagramFrame caption="The same 10 training points fitted by polynomials of degree 1, 3 and 9. Bars: mean squared error on the training points and on 9 validation points from the same curve.">
      <svg
        viewBox="0 0 930 410"
        className="h-auto w-full"
        role="img"
        aria-label={`Three panels. Underfitting: a straight line through curved data, training error ${panels[0].train.toFixed(2)}, validation error ${panels[0].val.toFixed(2)}. Good fit: a smooth curve, training error ${panels[1].train.toFixed(2)}, validation error ${panels[1].val.toFixed(2)}. Overfitting: a wiggly curve through every point, training error ${panels[2].train.toFixed(2)}, validation error ${panels[2].val.toFixed(2)}.`}
      >
        <defs>
          <clipPath id="fs-clip">
            <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} rx={10} />
          </clipPath>
        </defs>
        {panels.map((p, k) => (
          <g key={p.title} transform={`translate(${10 + k * (W + 20)}, 0)`}>
            <text x={W / 2} y={30} textAnchor="middle" fontSize={17} fontWeight={600} fill="currentColor">
              {p.title}
            </text>
            <text x={W / 2} y={52} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.65}>
              {p.sub}
            </text>
            <rect x={plot.left} y={plot.top} width={plot.width} height={plot.height} rx={10} fill="currentColor" fillOpacity={0.03} stroke="currentColor" strokeOpacity={0.18} />
            <g clipPath="url(#fs-clip)">
              <path d={path(truth)} fill="none" stroke="currentColor" strokeOpacity={0.18} strokeWidth={1.5} strokeDasharray="5 5" />
              <path d={path(p.f)} fill="none" stroke="#7c5cff" strokeWidth={2.6} strokeLinejoin="round" />
            </g>
            {valX.map((x, i) => (
              <circle key={`v${i}`} cx={px(x)} cy={py(valY[i])} r={4} fill="none" stroke="#f472b6" strokeWidth={1.6} />
            ))}
            {trainX.map((x, i) => (
              <circle key={`t${i}`} cx={px(x)} cy={py(trainY[i])} r={4.5} fill="#22d3ee" stroke="currentColor" strokeOpacity={0.5} strokeWidth={0.8} />
            ))}

            {[
              { label: "training", v: p.train, color: "#22d3ee", y: 290 },
              { label: "validation", v: p.val, color: "#f472b6", y: 320 },
            ].map((b) => {
              const len = (Math.min(b.v, barMax) / barMax) * barW;
              const cut = b.v > barMax;
              return (
                <g key={b.label}>
                  <text x={plot.left} y={b.y + 13} fontSize={13} fill="currentColor" opacity={0.8}>
                    {`${b.label} error`}
                  </text>
                  <rect x={barX} y={b.y} width={barW} height={18} rx={4} fill="currentColor" fillOpacity={0.06} />
                  <rect x={barX} y={b.y} width={Math.max(len, 2)} height={18} rx={4} fill={b.color} fillOpacity={0.35} stroke={b.color} strokeWidth={1.2} />
                  {cut && <path d={`M${barX + barW - 14} ${b.y - 2} l6 22 M${barX + barW - 7} ${b.y - 2} l6 22`} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.4} />}
                  <text x={cut ? barX + barW - 22 : barX + len + 6} y={b.y + 13} textAnchor={cut ? "end" : "start"} fontSize={13} fontWeight={600} fill="currentColor">
                    {b.v.toFixed(2)}
                  </text>
                </g>
              );
            })}
          </g>
        ))}

        {/* legend */}
        <g fontSize={13} fill="currentColor" transform="translate(205, 382)">
          <circle cx={0} cy={0} r={4.5} fill="#22d3ee" stroke="currentColor" strokeOpacity={0.5} strokeWidth={0.8} />
          <text x={10} y={5}>training points</text>
          <circle cx={140} cy={0} r={4} fill="none" stroke="#f472b6" strokeWidth={1.6} />
          <text x={150} y={5}>validation points</text>
          <line x1={285} y1={0} x2={315} y2={0} stroke="#7c5cff" strokeWidth={2.6} />
          <text x={323} y={5}>model</text>
          <line x1={385} y1={0} x2={415} y2={0} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="5 5" />
          <text x={423} y={5}>true curve</text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
