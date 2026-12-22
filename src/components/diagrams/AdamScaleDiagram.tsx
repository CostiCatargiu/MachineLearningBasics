import { DiagramFrame } from "../content/Layout";

// Lesson 11: three weights, 6 steps each, η = 0.01. Plain gradient descent steps by η · g;
// Adam steps by η · m̂ / √v̂ (β₁ = 0.9, β₂ = 0.999). All values computed below.
const LR = 0.01;
const T = 6;

type Case = { title: string; sub: string; grads: number[]; color: string };
const cases: Case[] = [
  { title: "Small, steady", sub: "g = 0.1 every step", grads: Array(T).fill(0.1), color: "#34d399" },
  { title: "Large, steady", sub: "g = 4 every step", grads: Array(T).fill(4), color: "#22d3ee" },
  { title: "Large, flipping", sub: "g = +4, −4, +4, …", grads: Array.from({ length: T }, (_, i) => (i % 2 ? -4 : 4)), color: "#f472b6" },
];

const adam = (grads: number[]) => {
  let m = 0;
  let v = 0;
  let mh = 0;
  let vh = 0;
  grads.forEach((g, i) => {
    const t = i + 1;
    m = 0.9 * m + 0.1 * g;
    v = 0.999 * v + 0.001 * g * g;
    mh = m / (1 - 0.9 ** t);
    vh = v / (1 - 0.999 ** t);
  });
  return { mh, root: Math.sqrt(vh), step: (LR * mh) / Math.sqrt(vh) };
};

const fmt = (x: number, d: number) => {
  const s = x.toFixed(d);
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};

const rows = cases.map((c) => {
  const a = adam(c.grads);
  const g = c.grads[T - 1];
  return { ...c, g, gd: LR * g, ...a };
});

// Bars on a log scale of |step| from 0.0001 to 0.1.
const LO = Math.log10(0.0001);
const HI = Math.log10(0.1);
const BAR_X = 22;
const BAR_W = 196;
const barLen = (x: number) => Math.round(((Math.log10(Math.abs(x)) - LO) / (HI - LO)) * BAR_W * 100) / 100;

const COL_W = 240;

/** Why Adam divides by the root of the squared-gradient average: three gradient patterns, the plain step and Adam's step. */
export function AdamScaleDiagram() {
  return (
    <DiagramFrame caption="Step 6 of three weights with η = 0.01. Plain gradient descent moves each weight by η · g, so the step follows the size of the gradient. Adam divides m̂ by √v̂, the typical size of the gradient: steady gradients of any size give steps of η = 0.01, and a gradient that keeps flipping gives a tiny step. Bar lengths use a log scale.">
      <svg
        viewBox="0 0 740 300"
        className="mx-auto h-auto w-full min-w-[560px] max-w-4xl"
        role="img"
        aria-label={`Three columns. A weight with small steady gradients of 0.1: plain step ${fmt(rows[0].gd, 3)}, Adam step ${fmt(rows[0].step, 3)}. A weight with large steady gradients of 4: plain step ${fmt(rows[1].gd, 3)}, Adam step ${fmt(rows[1].step, 3)}. A weight whose gradient flips between 4 and minus 4: plain step 0.04 in alternating directions, Adam step ${fmt(Math.abs(rows[2].step), 4)}.`}
      >
        {rows.map((r, i) => {
          const x0 = 10 + i * (COL_W + 5);
          return (
            <g key={r.title} transform={`translate(${x0}, 0)`}>
              <rect x={0} y={6} width={COL_W} height={288} rx={10} fill={r.color} fillOpacity={0.07} stroke={r.color} strokeOpacity={0.55} />
              <text x={COL_W / 2} y={32} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                {r.title}
              </text>
              <text x={COL_W / 2} y={52} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
                {r.sub}
              </text>

              <g fontSize={13} fill="currentColor">
                <text x={BAR_X} y={84} opacity={0.75}>
                  average m̂
                </text>
                <text x={COL_W - 20} y={84} textAnchor="end" fontWeight={600}>
                  {fmt(r.mh, 2)}
                </text>
                <text x={BAR_X} y={106} opacity={0.75}>
                  typical size √v̂
                </text>
                <text x={COL_W - 20} y={106} textAnchor="end" fontWeight={600}>
                  {fmt(r.root, 2)}
                </text>
                <text x={BAR_X} y={128} opacity={0.75}>
                  ratio m̂ / √v̂
                </text>
                <text x={COL_W - 20} y={128} textAnchor="end" fontWeight={600}>
                  {fmt(r.mh / r.root, 3)}
                </text>
              </g>

              <text x={BAR_X} y={164} fontSize={13} fill="currentColor" opacity={0.75}>
                plain step η · g
              </text>
              <text x={COL_W - 20} y={164} textAnchor="end" fontSize={13} fontWeight={600} fill="currentColor">
                {i === 2 ? "±0.040" : fmt(r.gd, 3)}
              </text>
              <rect x={BAR_X} y={172} width={BAR_W} height={14} rx={4} fill="currentColor" fillOpacity={0.07} />
              <rect x={BAR_X} y={172} width={barLen(r.gd)} height={14} rx={4} fill="#fbbf24" fillOpacity={0.75} />

              <text x={BAR_X} y={214} fontSize={13} fill="currentColor" opacity={0.75}>
                Adam step η · m̂ / √v̂
              </text>
              <text x={COL_W - 20} y={236} textAnchor="end" fontSize={13} fontWeight={600} fill="currentColor">
                {fmt(Math.abs(r.step), i === 2 ? 4 : 3)}
              </text>
              <rect x={BAR_X} y={244} width={BAR_W} height={14} rx={4} fill="currentColor" fillOpacity={0.07} />
              <rect x={BAR_X} y={244} width={barLen(r.step)} height={14} rx={4} fill={r.color} fillOpacity={0.85} />
              <text x={COL_W / 2} y={282} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.65}>
                {i === 0 ? "10 times the plain step" : i === 1 ? "a quarter of the plain step" : "the jumps cancel in m̂"}
              </text>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
}
