"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The neuron from the lesson's code: w = (0.8, −0.4), b = −0.5, and two students from batch.py.
const W = [0.8, -0.4];
const B = -0.5;
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const examples = [
  [2, 1],
  [0.5, 3],
].map((x) => {
  const prod = x.map((v, i) => v * W[i]);
  const z = prod[0] + prod[1] + B;
  const y = sigmoid(z);
  return { x, prod, z, y, pass: y > 0.5 };
});

const fmt = (v: number, d = 3) => {
  const s = String(Number(v.toFixed(d)));
  return s === "-0" ? "0" : s.replace("-", "\u2212");
};
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));
/** "1.6 − 0.4 − 0.5" for a sum of terms. */
const terms = (vs: number[]) => vs.map((v, i) => (i === 0 ? fmt(v) : v < 0 ? `− ${fmt(-v)}` : `+ ${fmt(v)}`)).join(" ");

// Phase of the forward pass: 0 inputs, 1 first product, 2 second product, 3 bias, 4 sum, 5 sigmoid, 6 output.
type Frame = { ex: number; r: number };
const frames: Frame[] = [
  { ex: 0, r: 0 },
  { ex: 0, r: 1 },
  { ex: 0, r: 2 },
  { ex: 0, r: 3 },
  { ex: 0, r: 4 },
  { ex: 0, r: 5 },
  { ex: 0, r: 6 },
  { ex: 1, r: 0 },
  { ex: 1, r: 3 },
  { ex: 1, r: 4 },
  { ex: 1, r: 6 },
];

const caption = ({ ex, r }: Frame): string => {
  const e = examples[ex];
  const verdict = `${fmt(e.y)} is ${e.pass ? "above" : "below"} 0.5, so the neuron predicts ${e.pass ? "pass" : "fail"}.`;
  if (ex === 0) {
    return [
      `A student studied ${e.x[0]} hours and slept ${e.x[1]} hour: the inputs are x₁ = ${e.x[0]} and x₂ = ${e.x[1]}.`,
      `Input 1 is multiplied by its weight on the way in: ${e.x[0]} × ${W[0]} = ${fmt(e.prod[0])}.`,
      `Input 2 has a negative weight, so it pulls the sum down: ${e.x[1]} × ${fmtP(W[1])} = ${fmt(e.prod[1])}.`,
      `The bias adds ${fmt(B)}, whatever the inputs are.`,
      `The neuron adds everything up: z = ${terms([...e.prod, B])} = ${fmt(e.z)}.`,
      `The sigmoid squashes z into a number between 0 and 1: σ(${fmt(e.z)}) = ${fmt(e.y)}.`,
      `The output ${verdict}`,
    ][r];
  }
  return [
    `A second student studied ${e.x[0]} hours and slept ${e.x[1]} hours, with the same weights.`,
    "",
    "",
    `The products are ${e.x[0]} × ${W[0]} = ${fmt(e.prod[0])} and ${e.x[1]} × ${fmtP(W[1])} = ${fmt(e.prod[1])}, plus the bias ${fmt(B)}.`,
    `The sum is z = ${terms([...e.prod, B])} = ${fmt(e.z)}, a negative number.`,
    "",
    `The output is σ(${fmt(e.z)}) = ${verdict}`,
  ][r];
};

const steps: AnimStep[] = frames.map((f) => ({ label: caption(f), ms: f.r === 0 || f.r >= 4 ? 2800 : 2300 }));

const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const GREEN = "#34d399";

const IN = [
  { x: 56, y: 95 },
  { x: 56, y: 215 },
];
const IN_R = 28;
const SUM = { x: 240, y: 155, r: 34 };
const BIAS = { x: 240, y: 40 };
const along = (i: number, t: number) => ({ x: IN[i].x + (SUM.x - IN[i].x) * t, y: IN[i].y + (SUM.y - IN[i].y) * t });
// The sigmoid plot: z from −5 to 5, σ from 0 to 1.
const PLOT = { x: 322, y: 85, w: 136, h: 140 };
const zx = (z: number) => PLOT.x + 8 + ((z + 5) / 10) * (PLOT.w - 16);
const sy = (v: number) => PLOT.y + PLOT.h - 12 - v * (PLOT.h - 24);
const sigCurve = `M${Array.from({ length: 61 }, (_, k) => {
  const z = -5 + (k / 60) * 10;
  return `${zx(z).toFixed(1)},${sy(sigmoid(z)).toFixed(1)}`;
}).join(" L")}`;
const OUT = { x: 522, y: 155, r: 32 };

function Pill({ x, y, text, color, show }: { x: number; y: number; text: string; color: string; show: boolean }) {
  return (
    <g opacity={show ? 1 : 0} style={{ transform: `translate(${x}px, ${y}px)` }}>
      <rect x={-29} y={-14} width={58} height={28} rx={14} fill={color} fillOpacity={0.3} stroke={color} strokeWidth={2} />
      <text x={0} y={6} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700}>
        {text}
      </text>
    </g>
  );
}

/** Two inputs times their weights flow into the sum, then through the sigmoid to the output, for two students. */
export function NeuronAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One neuron, one prediction"
      size="md"
      steps={steps}
      ariaLabel={`Animation of the neuron with weights 0.8 and minus 0.4 and bias minus 0.5. For inputs 2 and 1, the products 1.6 and minus 0.4 flow into the sum with the bias, giving z = 0.7, and the sigmoid gives ${fmt(examples[0].y)}, a pass. For inputs 0.5 and 3, z = ${fmt(examples[1].z)} and the output is ${fmt(examples[1].y)}, a fail.`}
      caption="z = w₁x₁ + w₂x₂ + b, then ŷ = σ(z), with the weights from the code below: w = (0.8, −0.4) and b = −0.5."
    >
      {(s) => {
        const { ex, r } = frames[s];
        const e = examples[ex];
        const merged = r >= 4;
        const packet = (i: number) => (r < i + 1 ? along(i, 0) : merged ? along(i, 1) : along(i, 0.66));
        const biasY = r < 3 ? BIAS.y : merged ? SUM.y : 95;
        const dot = { x: zx(e.z), y: sy(e.y) };
        const outColor = e.pass ? GREEN : PINK;
        return (
          <svg viewBox="0 0 570 280" className="mx-auto h-auto w-full max-w-[36rem]">
            <defs>
              <marker id="na-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill="currentColor" opacity={0.6} />
              </marker>
            </defs>

            {/* edges */}
            <g stroke="currentColor" strokeOpacity={0.45} strokeWidth={1.8} fill="none" markerEnd="url(#na-arrow)">
              {IN.map((p, i) => {
                const len = Math.hypot(SUM.x - p.x, SUM.y - p.y);
                const ux = (SUM.x - p.x) / len;
                const uy = (SUM.y - p.y) / len;
                return <line key={i} x1={p.x + ux * IN_R} y1={p.y + uy * IN_R} x2={SUM.x - ux * (SUM.r + 3)} y2={SUM.y - uy * (SUM.r + 3)} />;
              })}
              <line x1={BIAS.x} y1={BIAS.y + 17} x2={SUM.x} y2={SUM.y - SUM.r - 3} />
              <line x1={SUM.x + SUM.r} y1={SUM.y} x2={PLOT.x - 3} y2={SUM.y} />
              <line x1={PLOT.x + PLOT.w} y1={SUM.y} x2={OUT.x - OUT.r - 3} y2={SUM.y} />
            </g>

            {/* weights */}
            <g fill="currentColor" fontSize={16} fontWeight={600} textAnchor="middle">
              <text x={along(0, 0.4).x} y={along(0, 0.4).y - 14}>{`w₁ = ${fmt(W[0])}`}</text>
              <text x={along(1, 0.4).x} y={along(1, 0.4).y + 28}>{`w₂ = ${fmt(W[1])}`}</text>
            </g>

            {/* inputs */}
            {IN.map((p, i) => (
              <g key={i}>
                <circle cx={p.x} cy={p.y} r={IN_R} fill={CYAN} fillOpacity={0.18} stroke={CYAN} strokeWidth={2} />
                <text x={p.x} y={p.y + 7} textAnchor="middle" fill="currentColor" fontSize={20} fontWeight={700}>
                  {fmt(e.x[i])}
                </text>
              </g>
            ))}
            <g fill="currentColor" fontSize={15} opacity={0.75}>
              <text x={12} y={52}>x₁: hours studied</text>
              <text x={12} y={268}>x₂: hours slept</text>
            </g>

            {/* bias */}
            <rect x={BIAS.x - 40} y={BIAS.y - 17} width={80} height={34} rx={10} fill={AMBER} fillOpacity={0.2} stroke={AMBER} strokeWidth={2} />
            <text x={BIAS.x} y={BIAS.y + 6} textAnchor="middle" fill="currentColor" fontSize={17}>
              {`b = ${fmt(B)}`}
            </text>

            {/* sum */}
            <circle cx={SUM.x} cy={SUM.y} r={SUM.r} fill={VIOLET} fillOpacity={merged ? 0.32 : 0.15} stroke={VIOLET} strokeWidth={2.5} />
            <text x={SUM.x} y={SUM.y + 10} textAnchor="middle" fill="currentColor" fontSize={30} opacity={merged ? 0 : 0.8}>
              Σ
            </text>
            <text x={SUM.x} y={SUM.y + 7} textAnchor="middle" fill="currentColor" fontSize={20} fontWeight={700} opacity={merged ? 1 : 0}>
              {fmt(e.z)}
            </text>
            <text x={SUM.x} y={SUM.y + SUM.r + 22} textAnchor="middle" fill="currentColor" fontSize={16} fontStyle="italic" opacity={0.75}>
              z
            </text>

            {/* products and bias flowing in */}
            <Pill {...packet(0)} text={fmt(e.prod[0])} color={CYAN} show={r >= 1 && !merged} />
            <Pill {...packet(1)} text={fmt(e.prod[1])} color={CYAN} show={r >= 2 && !merged} />
            <Pill x={BIAS.x} y={biasY} text={fmt(B)} color={AMBER} show={r === 3} />

            {/* sigmoid */}
            <rect x={PLOT.x} y={PLOT.y} width={PLOT.w} height={PLOT.h} rx={12} fill={PINK} fillOpacity={r >= 5 ? 0.16 : 0.08} stroke={PINK} strokeWidth={2} />
            <line x1={zx(-5)} x2={zx(5)} y1={sy(0.5)} y2={sy(0.5)} stroke="currentColor" strokeOpacity={0.25} strokeDasharray="3 4" />
            <line x1={zx(0)} x2={zx(0)} y1={sy(0)} y2={sy(1)} stroke="currentColor" strokeOpacity={0.25} />
            <path d={sigCurve} fill="none" stroke="currentColor" strokeOpacity={0.7} strokeWidth={2.2} />
            <text x={PLOT.x + PLOT.w / 2} y={PLOT.y - 10} textAnchor="middle" fill="currentColor" fontSize={16} opacity={0.75}>
              sigmoid σ
            </text>
            <g opacity={r >= 5 ? 1 : 0}>
              <line x1={dot.x} x2={dot.x} y1={sy(0)} y2={dot.y} stroke={PINK} strokeWidth={1.8} strokeDasharray="3 3" />
              <line x1={dot.x} x2={PLOT.x + PLOT.w} y1={dot.y} y2={dot.y} stroke={PINK} strokeWidth={1.8} strokeDasharray="3 3" />
            </g>
            <circle cx={0} cy={0} r={6.5} fill={PINK} stroke="currentColor" strokeWidth={1.2} opacity={r >= 5 ? 1 : 0} style={{ transform: `translate(${dot.x}px, ${dot.y}px)` }} />
            <text x={PLOT.x + PLOT.w / 2} y={PLOT.y + PLOT.h + 24} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={600} opacity={r >= 5 ? 1 : 0}>
              {`σ(${fmt(e.z)}) = ${fmt(e.y)}`}
            </text>

            {/* output */}
            <text x={OUT.x} y={OUT.y - OUT.r - 12} textAnchor="middle" fill="currentColor" fontSize={17} fontStyle="italic" opacity={0.75}>
              ŷ
            </text>
            <circle cx={OUT.x} cy={OUT.y} r={OUT.r} fill={r >= 6 ? outColor : GREEN} fillOpacity={r >= 6 ? 0.3 : 0.08} stroke={r >= 6 ? outColor : GREEN} strokeWidth={2.5} />
            <text x={OUT.x} y={OUT.y + 6} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={700} opacity={r >= 6 ? 1 : 0}>
              {fmt(e.y)}
            </text>
            <text x={OUT.x} y={OUT.y + OUT.r + 24} textAnchor="middle" fill={outColor} fontSize={17} fontWeight={700} opacity={r >= 6 ? 1 : 0}>
              {e.pass ? "pass" : "fail"}
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
