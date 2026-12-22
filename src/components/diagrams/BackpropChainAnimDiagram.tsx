"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Two sigmoid neurons in a row: z1 = w1 x, h = σ(z1), z2 = w2 h, a = σ(z2), L = (a − y)².
const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
const x = 2;
const w1 = 0.5;
const w2 = 1.5;
const y = 1;
const z1 = w1 * x;
const h = sigmoid(z1);
const z2 = w2 * h;
const a = sigmoid(z2);
const L = (a - y) ** 2;
const dA = 2 * (a - y);
const localA = a * (1 - a);
const dZ2 = dA * localA;
const dW2 = dZ2 * h;
const dH = dZ2 * w2;
const localH = h * (1 - h);
const dZ1 = dH * localH;
const dW1 = dZ1 * x;

const f = (v: number) => {
  const s = Number.isInteger(v) ? `${v}` : v.toFixed(4);
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};

type Step = AnimStep & { eq: string };
const steps: Step[] = [
  { eq: `x = ${x},  w₁ = ${w1},  w₂ = ${w2},  target y = ${y}`, label: <>Two neurons in a row. The input is x = {x}, the weights are w₁ = {w1} and w₂ = {w2}, and the target is y = {y}.</>, ms: 2400 },
  { eq: `z₁ = w₁ · x = ${w1} · ${x} = ${f(z1)}`, label: <>Forward: the first multiply node gives z₁ = {w1} · {x} = {f(z1)}.</> },
  { eq: `h = σ(z₁) = σ(${f(z1)}) = ${f(h)}`, label: <>Forward: the hidden neuron outputs h = σ({f(z1)}) = {f(h)}.</> },
  { eq: `z₂ = w₂ · h = ${w2} · ${f(h)} = ${f(z2)}`, label: <>Forward: the second multiply node gives z₂ = {w2} · {f(h)} = {f(z2)}.</> },
  { eq: `a = σ(z₂) = σ(${f(z2)}) = ${f(a)}`, label: <>Forward: the output neuron gives a = σ({f(z2)}) = {f(a)}.</> },
  { eq: `L = (a − y)² = (${f(a)} − 1)² = ${f(L)}`, label: <>Forward: the loss is L = ({f(a)} − 1)² = {f(L)}. Every value is kept for the backward pass.</>, ms: 2400 },
  { eq: `∂L/∂a = 2(a − y) = 2 · (${f(a)} − 1) = ${f(dA)}`, label: <>Backward: start with ∂L/∂L = 1. The square node gives ∂L/∂a = 2 · ({f(a)} − 1) = {f(dA)}.</>, ms: 2600 },
  { eq: `∂L/∂z₂ = ∂L/∂a · a(1 − a) = ${f(dA)} · ${f(localA)} = ${f(dZ2)}`, label: <>Backward: the sigmoid multiplies by its local derivative a(1 − a) = {f(localA)}, so ∂L/∂z₂ = {f(dZ2)}.</>, ms: 2600 },
  { eq: `∂L/∂w₂ = ∂L/∂z₂ · h = ${f(dZ2)} · ${f(h)} = ${f(dW2)}`, label: <>Backward: the multiply node sends ∂L/∂z₂ times its other input h to w₂: ∂L/∂w₂ = {f(dW2)}.</>, ms: 2600 },
  { eq: `∂L/∂h = ∂L/∂z₂ · w₂ = ${f(dZ2)} · ${w2} = ${f(dH)}`, label: <>Backward: the same node sends ∂L/∂z₂ times w₂ = {w2} into the hidden neuron: ∂L/∂h = {f(dH)}.</>, ms: 2600 },
  { eq: `∂L/∂z₁ = ∂L/∂h · h(1 − h) = ${f(dH)} · ${f(localH)} = ${f(dZ1)}`, label: <>Backward: the hidden sigmoid multiplies by h(1 − h) = {f(localH)}, so ∂L/∂z₁ = {f(dZ1)}.</>, ms: 2600 },
  { eq: `∂L/∂w₁ = ∂L/∂z₁ · x = ${f(dZ1)} · ${x} = ${f(dW1)}`, label: <>Backward: the first multiply node multiplies by its other input x = {x}, so ∂L/∂w₁ = {f(dW1)}.</>, ms: 2600 },
  {
    eq: `∂L/∂w₁ = ${f(dW1)},   ∂L/∂w₂ = ${f(dW2)}`,
    label: <>One backward pass gave both gradients. Both are negative, so making w₁ and w₂ a little larger lowers the loss.</>,
    ms: 3200,
  },
];

const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const GREEN = "#34d399";

const VX = [55, 215, 375, 535, 695, 855];
const OX = VX.slice(0, 5).map((v) => v + 80);
const BW = 84;
const VY = 100;
const VH = 50;
const GY = 176;
const MID = VY + VH / 2;
const R = 20;

// Forward values, the step at which they appear, and their gradients with the step at which those appear.
const nodes = [
  { name: "x", value: x, at: 0, grad: null, gAt: 99, color: AMBER },
  { name: "z₁", value: z1, at: 1, grad: dZ1, gAt: 10, color: VIOLET },
  { name: "h", value: h, at: 2, grad: dH, gAt: 9, color: VIOLET },
  { name: "z₂", value: z2, at: 3, grad: dZ2, gAt: 7, color: VIOLET },
  { name: "a", value: a, at: 4, grad: dA, gAt: 6, color: VIOLET },
  { name: "L", value: L, at: 5, grad: 1, gAt: 6, color: GREEN },
];
const ops = ["×", "σ", "×", "σ", "( )²"];
// Local derivative written on each backward arrow, from node i + 1 to node i.
const local = [null, `× ${f(localH)}`, `× ${w2}`, `× ${f(localA)}`, `× ${f(dA)}`];
const params = [
  { name: "w₁", value: w1, op: 0, grad: dW1, gAt: 11 },
  { name: "w₂", value: w2, op: 2, grad: dW2, gAt: 8 },
];

/** Forward values left to right, then gradients right to left through two sigmoid neurons, with the chain-rule product at each node. */
export function BackpropChainAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Forward, then backward through two neurons"
      steps={steps}
      ariaLabel={`Animation of backpropagation through two sigmoid neurons in a row. Forward: x = 2, z1 = w1 x = 1, h = σ(1) = ${f(h)}, z2 = w2 h = ${f(z2)}, a = ${f(a)}, L = ${f(L)}. Backward: ∂L/∂a = ${f(dA)}, ∂L/∂z2 = ${f(dZ2)}, ∂L/∂w2 = ${f(dW2)}, ∂L/∂h = ${f(dH)}, ∂L/∂z1 = ${f(dZ1)}, ∂L/∂w1 = ${f(dW1)}. Each gradient is the gradient on its right times the local derivative of the node.`}
      caption="Values flow left to right. Gradients (pink) flow right to left, multiplied by one local derivative per node."
    >
      {(s) => (
        <svg viewBox="0 0 910 290" className="mx-auto h-auto w-full min-w-[620px]">
          <defs>
            <marker id="bpc-back" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill={PINK} />
            </marker>
          </defs>

          {/* forward edges: value box, operation, next value box */}
          {OX.map((ox, i) => {
            const on = s >= nodes[i + 1].at && s < 6;
            const stroke = on ? AMBER : "currentColor";
            return (
              <g key={`fe${i}`} stroke={stroke} strokeOpacity={on ? 0.9 : 0.35} strokeWidth={on ? 2.2 : 1.5}>
                <line x1={VX[i] + BW / 2} y1={MID} x2={ox - R} y2={MID} />
                <line x1={ox + R} y1={MID} x2={VX[i + 1] - BW / 2} y2={MID} />
              </g>
            );
          })}

          {/* operations */}
          {ops.map((op, i) => {
            const fwd = s === nodes[i + 1].at;
            const back = nodes[i].gAt === s || params.some((p) => p.op === i && p.gAt === s);
            const c = back ? PINK : fwd ? AMBER : "currentColor";
            return (
              <g key={`op${i}`}>
                <circle cx={OX[i]} cy={MID} r={R} fill={c} fillOpacity={fwd || back ? 0.25 : 0.06} stroke={c} strokeOpacity={fwd || back ? 1 : 0.5} strokeWidth={1.8} />
                <text x={OX[i]} y={MID + 5} textAnchor="middle" fontSize={op.length > 1 ? 13 : 17} fontWeight={600} fill="currentColor">
                  {op}
                </text>
              </g>
            );
          })}

          {/* parameters and their gradients */}
          {params.map((p) => {
            const ox = OX[p.op];
            const shown = s >= p.gAt;
            return (
              <g key={p.name}>
                <line x1={ox} y1={58} x2={ox} y2={MID - R} stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
                <rect x={ox - 42} y={20} width={84} height={38} rx={8} fill={AMBER} fillOpacity={0.18} stroke={AMBER} strokeWidth={1.5} />
                <text x={ox} y={44} textAnchor="middle" fontSize={15} fill="currentColor">
                  {`${p.name} = ${p.value}`}
                </text>
                <g opacity={shown ? 1 : 0}>
                  <rect x={ox + 50} y={20} width={146} height={38} rx={8} fill={PINK} fillOpacity={s === p.gAt ? 0.32 : 0.16} stroke={PINK} strokeWidth={1.5} />
                  <text x={ox + 123} y={44} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
                    {`∂L/∂${p.name} = ${f(p.grad)}`}
                  </text>
                </g>
              </g>
            );
          })}

          {/* values (top row) and gradients (bottom row) */}
          {nodes.map((n, i) => {
            const shown = s >= n.at;
            const now = s === n.at;
            const gShown = s >= n.gAt;
            const gNow = s === n.gAt;
            return (
              <g key={n.name}>
                <rect x={VX[i] - BW / 2} y={VY} width={BW} height={VH} rx={8} fill={n.color} fillOpacity={now ? 0.35 : shown ? 0.16 : 0.03} stroke={n.color} strokeOpacity={shown ? 1 : 0.4} strokeWidth={now ? 2.5 : 1.5} />
                <text x={VX[i]} y={VY + 19} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
                  {n.name}
                </text>
                <text x={VX[i]} y={VY + 40} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor" opacity={shown ? 1 : 0}>
                  {f(n.value)}
                </text>
                {n.grad !== null && (
                  <g opacity={gShown ? 1 : 0}>
                    <rect x={VX[i] - BW / 2} y={GY} width={BW} height={VH} rx={8} fill={PINK} fillOpacity={gNow ? 0.34 : 0.14} stroke={PINK} strokeWidth={gNow ? 2.5 : 1.5} />
                    <text x={VX[i]} y={GY + 19} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
                      {`∂L/∂${n.name}`}
                    </text>
                    <text x={VX[i]} y={GY + 40} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
                      {f(n.grad)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* backward arrows with the local derivative on each */}
          {local.map((txt, i) =>
            txt === null ? null : (
              <g key={`be${i}`} opacity={s >= nodes[i].gAt ? 1 : 0}>
                <line x1={VX[i + 1] - BW / 2 - 4} y1={GY + VH / 2} x2={VX[i] + BW / 2 + 4} y2={GY + VH / 2} stroke={PINK} strokeWidth={2} markerEnd="url(#bpc-back)" />
                <text x={OX[i]} y={GY + VH / 2 - 8} textAnchor="middle" fontSize={13} fill="currentColor">
                  {txt}
                </text>
              </g>
            ),
          )}

          <text x={455} y={GY + VH + 42} textAnchor="middle" fontSize={16} fontWeight={600} fill="currentColor">
            {steps[s].eq}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
