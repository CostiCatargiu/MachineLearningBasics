"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 14: the gradient flowing back through 8 blocks. Each block's own slope F′ is ±0.2 (example values,
// alternating in sign). A plain block multiplies the gradient by F′; a residual block y = F(x) + x by 1 + F′.
const N = 8;
const slope = (b: number) => (b % 2 === 0 ? 0.2 : -0.2); // block b = 0 … 7, counted from the input
const plain: number[] = [1];
const resid: number[] = [1];
for (let i = 0; i < N; i++) {
  const b = N - 1 - i;
  plain.push(plain[i] * slope(b));
  resid.push(resid[i] * (1 + slope(b)));
}

const minus = (s: string) => (s.startsWith("-") ? `−${s.slice(1)}` : s);
const fmt = (x: number) => {
  const a = Math.abs(x);
  if (a >= 0.01) return minus(x.toFixed(a >= 0.1 ? 2 : 3));
  return minus(x.toFixed(Math.min(8, Math.ceil(-Math.log10(a)) + 1)));
};

const steps: AnimStep[] = [
  { label: "Backpropagation starts at the loss with a gradient of 1 and walks back through 8 blocks.", ms: 2600 },
  ...Array.from({ length: N }, (_, i) => {
    const b = N - 1 - i;
    const s = slope(b);
    return {
      label: (
        <>
          <b className="text-foreground">Block {b + 1}.</b> Its own slope is {minus(s.toFixed(1))}. Plain: {fmt(plain[i])} · {minus(s.toFixed(1))} ={" "}
          <b className="text-foreground">{fmt(plain[i + 1])}</b>. Residual: {fmt(resid[i])} · (1 {s < 0 ? "−" : "+"} 0.2) ={" "}
          <b className="text-foreground">{fmt(resid[i + 1])}</b>.
        </>
      ),
      ms: i < 2 ? 3200 : 2400,
    };
  }),
  {
    label: (
      <>
        At the first layer the plain chain has <b className="text-foreground">{fmt(plain[N])}</b> of the gradient left, too little to train it. The residual chain still
        has <b className="text-foreground">{fmt(resid[N])}</b>, because the skip path adds a 1 at every block.
      </>
    ),
    ms: 4600,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

const X0 = 96;
const GAP = 76;
const BW = 50;
const bx = (b: number) => X0 + b * GAP; // left edge of block b
const LOSS_X = bx(N) + 6;
const ROW = [70, 214];

function Row({ y, label, values, t, residual }: { y: number; label: string; values: number[]; t: number; residual: boolean }) {
  // values[i] is the gradient after walking back through i blocks; it sits at the input of block N − i.
  const color = residual ? CYAN : AMBER;
  return (
    <g>
      <text x={10} y={y - 46} fontSize={14} fontWeight={700} fill="currentColor">
        {label}
      </text>
      <line x1={bx(0) - 30} x2={LOSS_X} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} />
      {Array.from({ length: N }, (_, b) => {
        const active = t >= N - b;
        return (
          <g key={b}>
            {residual && (
              <path
                d={`M${bx(b) - 8},${y} C${bx(b) - 8},${y - 40} ${bx(b) + BW + 8},${y - 40} ${bx(b) + BW + 8},${y}`}
                fill="none"
                stroke={CYAN}
                strokeWidth={2}
                strokeOpacity={active ? 0.9 : 0.35}
                strokeDasharray="5 4"
              />
            )}
            <rect x={bx(b)} y={y - 15} width={BW} height={30} rx={6} fill={VIOLET} fillOpacity={active ? 0.3 : 0.12} stroke={VIOLET} strokeOpacity={0.7} />
            <text x={bx(b) + BW / 2} y={y + 5} textAnchor="middle" fontSize={13} fill="currentColor">
              {residual ? `F${b + 1}` : `L${b + 1}`}
            </text>
          </g>
        );
      })}
      <rect x={LOSS_X} y={y - 15} width={44} height={30} rx={6} fill={PINK} fillOpacity={0.2} stroke={PINK} />
      <text x={LOSS_X + 22} y={y + 5} textAnchor="middle" fontSize={13} fill="currentColor">
        loss
      </text>
      {values.map((v, i) => {
        const x = i === 0 ? LOSS_X - 13 : bx(N - i) - 13;
        const shown = i <= t;
        const strength = Math.min(1, Math.max(0.08, Math.abs(v)));
        return (
          <g key={i} opacity={shown ? 1 : 0}>
            <circle cx={x} cy={y} r={6} fill={color} fillOpacity={strength} stroke={color} />
            <text x={x} y={y + 36} textAnchor="middle" fontSize={12} fontWeight={i === t ? 700 : 400} fill="currentColor">
              {fmt(v)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The gradient walking back through 8 plain blocks and through 8 residual blocks. */
export function ResidualGradientAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The gradient on its way back: plain blocks and residual blocks"
      steps={steps}
      ariaLabel={`Animation: the gradient flows back from the loss through 8 blocks. Each block's own slope is plus or minus 0.2. In the plain chain the gradient is multiplied by 0.2 in size at every block and ends at ${fmt(plain[N])}. In the residual chain each block multiplies it by 1 plus or minus 0.2, so it ends at ${fmt(resid[N])}.`}
      caption="Example slopes of ±0.2 per block. A plain block multiplies the gradient by its slope F′. A residual block y = F(x) + x multiplies it by 1 + F′: the dashed skip path carries the 1."
    >
      {(s) => {
        const t = Math.min(s, N);
        return (
          <svg viewBox="0 0 760 290" className="mx-auto h-auto w-full min-w-[600px] max-w-4xl">
            <Row y={ROW[0]} label="Plain: gradient · F′" values={plain} t={t} residual={false} />
            <Row y={ROW[1]} label="Residual: gradient · (1 + F′)" values={resid} t={t} residual />
            <text x={10} y={284} fontSize={12} fill="currentColor" opacity={0.7}>
              input side
            </text>
            <text x={LOSS_X + 44} y={284} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
              ← the gradient flows this way
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
