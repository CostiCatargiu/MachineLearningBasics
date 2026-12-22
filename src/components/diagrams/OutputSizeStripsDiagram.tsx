import { DiagramFrame } from "../content/Layout";

// One row of 7 pixels and a 3-wide kernel, with three padding and stride settings. Each bracket is one window position.
const n = 7;
const k = 3;
const cases = [
  { p: 0, s: 1 },
  { p: 0, s: 2 },
  { p: 1, s: 2 },
];
const rows = cases.map(({ p, s }) => {
  const out = Math.floor((n + 2 * p - k) / s) + 1;
  const starts = Array.from({ length: out }, (_, i) => i * s);
  return { p, s, out, starts, total: n + 2 * p, formula: `⌊(${n} + ${2 * p} − ${k}) / ${s}⌋ + 1 = ⌊${n + 2 * p - k} / ${s}⌋ + 1 = ${out}` };
});

const C = 34;
const ROW_H = 118;
const COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#34d399", "#fbbf24"];
const PINK = "#f472b6";

const ARIA =
  "Three rows of 7 pixels with a kernel 3 pixels wide. Without padding and with stride 1 the window fits at 5 positions. With stride 2 it fits at 3 positions, centred on pixels 2, 4 and 6. With one zero of padding on each side the row is 9 cells long, and stride 2 gives 4 positions, centred on pixels 1, 3, 5 and 7. Each row shows the formula: floor of (n + 2p − k) / s, plus 1.";

export function OutputSizeStripsDiagram() {
  const x0 = 20;
  return (
    <DiagramFrame caption="Count the window positions in one row of 7 pixels, kernel width 3. The number of positions is the output size, and the formula counts them without drawing: the steps that fit after the first position, plus 1 for the first.">
      <svg viewBox="0 0 860 370" className="h-auto w-full" role="img" aria-label={ARIA}>
        {rows.map((r, ri) => {
          const y = 34 + ri * ROW_H;
          const shift = (1 - r.p) * C;
          return (
            <g key={ri}>
              <text x={x0} y={y - 10} fontSize={14} fontWeight={600} fill="currentColor">
                {`Padding ${r.p}, stride ${r.s}: ${r.out} positions`}
              </text>
              {Array.from({ length: r.total }, (_, j) => {
                const pad = j < r.p || j >= n + r.p;
                return (
                  <g key={j}>
                    <rect
                      x={x0 + shift + j * C}
                      y={y}
                      width={C}
                      height={C}
                      fill={pad ? PINK : "currentColor"}
                      fillOpacity={pad ? 0.12 : 0.06}
                      stroke="currentColor"
                      strokeOpacity={pad ? 0.2 : 0.35}
                      strokeDasharray={pad ? "3 3" : undefined}
                    />
                    <text x={x0 + shift + j * C + C / 2} y={y + C / 2 + 5} textAnchor="middle" fontSize={13} fill="currentColor" opacity={pad ? 0.5 : 0.8}>
                      {pad ? 0 : j - r.p + 1}
                    </text>
                  </g>
                );
              })}
              {r.starts.map((st, wi) => {
                const bx = x0 + shift + st * C + 3;
                const by = y + C + 8 + wi * 9;
                const c = COLORS[wi % COLORS.length];
                return (
                  <g key={wi}>
                    <line x1={bx} x2={bx + k * C - 6} y1={by} y2={by} stroke={c} strokeWidth={4} strokeLinecap="round" />
                    <text x={bx - 8} y={by + 4} textAnchor="middle" fontSize={11} fill={c}>
                      {wi + 1}
                    </text>
                  </g>
                );
              })}
              <text x={400} y={y + 14} fontSize={14} fill="currentColor">
                {`n = ${n}, k = ${k}, p = ${r.p}, s = ${r.s}`}
              </text>
              <text x={400} y={y + 38} fontSize={14} fill="currentColor" opacity={0.85}>
                {r.formula}
              </text>
              <text x={400} y={y + 60} fontSize={13} fill="currentColor" opacity={0.65}>
                {ri === 0 ? "steps of 1: centres on pixels 2, 3, 4, 5, 6" : ri === 1 ? "steps of 2: centres on pixels 2, 4, 6" : "the zeros let windows centre on pixels 1, 3, 5, 7"}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
