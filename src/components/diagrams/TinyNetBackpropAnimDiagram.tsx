"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 9: 2 inputs, 1 hidden sigmoid neuron, 1 sigmoid output, squared loss. The hidden neuron
// is the lesson's neuron (x = (1, −2), w = (0.5, −0.3), b = 0.1); the output adds u = v·h + c.
const sigmoid = (t: number) => 1 / (1 + Math.exp(-t));
const x1 = 1;
const x2 = -2;
const y = 1;
const ETA = 0.5;
const P0 = { w1: 0.5, w2: -0.3, b: 0.1, v: 0.8, c: -0.2 };
type Params = typeof P0;

const forward = (p: Params) => {
  const z = p.w1 * x1 + p.w2 * x2 + p.b;
  const h = sigmoid(z);
  const u = p.v * h + p.c;
  const a = sigmoid(u);
  return { z, h, u, a, L: (a - y) ** 2 };
};
const F = forward(P0);
const dA = 2 * (F.a - y);
const sA = F.a * (1 - F.a);
const dU = dA * sA;
const dV = dU * F.h;
const dC = dU;
const dH = dU * P0.v;
const sH = F.h * (1 - F.h);
const dZ = dH * sH;
const G: Params = { w1: dZ * x1, w2: dZ * x2, b: dZ, v: dV, c: dC };
const P1: Params = { w1: P0.w1 - ETA * G.w1, w2: P0.w2 - ETA * G.w2, b: P0.b - ETA * G.b, v: P0.v - ETA * G.v, c: P0.c - ETA * G.c };
const F1 = forward(P1);

// Short example values such as −0.3 keep one decimal; computed values get d decimals.
const f = (v: number, d = 4) => {
  const s = Number.isInteger(v) ? `${v}` : Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? v.toFixed(1) : v.toFixed(d);
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
};

type Step = AnimStep & { eq: string };
const steps: Step[] = [
  { eq: `x₁ = ${x1},  x₂ = ${f(x2)},  target y = ${y}`, label: <>Two inputs, one hidden neuron h and one output neuron a. The weights are w₁ = {P0.w1}, w₂ = {f(P0.w2)}, v = {P0.v} and the biases b = {P0.b}, c = {f(P0.c)}.</>, ms: 3000 },
  { eq: `z = ${P0.w1}·${x1} + (${f(P0.w2)})·(${f(x2)}) + ${P0.b} = ${f(F.z, 1)},  h = σ(${f(F.z, 1)}) = ${f(F.h)}`, label: <>Forward: the hidden neuron is the neuron from this lesson, so z = {f(F.z, 1)} and h = {f(F.h)}.</>, ms: 2800 },
  { eq: `u = ${P0.v} · ${f(F.h)} + (${f(P0.c)}) = ${f(F.u)},  a = σ(${f(F.u)}) = ${f(F.a)}`, label: <>Forward: the output neuron gives u = {f(F.u)} and a = σ(u) = {f(F.a)}.</>, ms: 2800 },
  { eq: `L = (a − y)² = (${f(F.a)} − 1)² = ${f(F.L)}`, label: <>Forward: the loss is L = {f(F.L)}. Every value stays stored for the backward pass.</>, ms: 2600 },
  { eq: `∂L/∂a = 2(a − y) = 2 · (${f(F.a)} − 1) = ${f(dA)}`, label: <>Backward: the loss node gives ∂L/∂a = {f(dA)}. Negative: a larger a lowers the loss.</>, ms: 2800 },
  { eq: `∂L/∂u = ${f(dA)} · a(1 − a) = ${f(dA)} · ${f(sA)} = ${f(dU)}`, label: <>Backward: the output sigmoid has the local gradient a(1 − a) = {f(sA)}, so ∂L/∂u = {f(dU)}.</>, ms: 3000 },
  { eq: `∂L/∂v = ∂L/∂u · h = ${f(dU)} · ${f(F.h)} = ${f(dV)},   ∂L/∂c = ∂L/∂u · 1 = ${f(dC)}`, label: <>Backward: the output weight gets ∂L/∂u times its input h, ∂L/∂v = {f(dV)}. The bias c gets ∂L/∂u times 1.</>, ms: 3200 },
  { eq: `∂L/∂h = ∂L/∂u · v = ${f(dU)} · ${P0.v} = ${f(dH)}`, label: <>Backward: the edge from h to the output carries the gradient back, multiplied by its weight v = {P0.v}: ∂L/∂h = {f(dH)}.</>, ms: 3000 },
  { eq: `∂L/∂z = ${f(dH)} · h(1 − h) = ${f(dH)} · ${f(sH)} = ${f(dZ)}`, label: <>Backward: the hidden sigmoid has the local gradient h(1 − h) = {f(sH)}, so ∂L/∂z = {f(dZ)}.</>, ms: 3000 },
  { eq: `∂L/∂w₁ = ${f(dZ)} · ${x1} = ${f(G.w1)},  ∂L/∂w₂ = ${f(dZ)} · (${f(x2)}) = ${f(G.w2)},  ∂L/∂b = ${f(G.b)}`, label: <>Backward: each first-layer weight gets ∂L/∂z times its input, and the bias b gets ∂L/∂z times 1.</>, ms: 3200 },
  {
    eq: `∂L/∂w₁ = ${f(dA)} · ${f(sA)} · ${P0.v} · ${f(sH)} · ${x1} = ${f(G.w1)}`,
    label: <>The chain rule in one line: the gradient of w₁ is the product of the five local gradients on its path from the loss.</>,
    ms: 3600,
  },
  {
    eq: `w₁ ${P0.w1} → ${f(P1.w1)},  w₂ ${f(P0.w2)} → ${f(P1.w2)},  b ${P0.b} → ${f(P1.b)},  v ${P0.v} → ${f(P1.v)},  c ${f(P0.c)} → ${f(P1.c)}`,
    label: <>Update with η = {ETA}: every parameter moves by −{ETA} times its gradient. The output layer&apos;s c and v move most, because their gradients are the largest.</>,
    ms: 3600,
  },
  { eq: `a: ${f(F.a)} → ${f(F1.a)},   L: ${f(F.L)} → ${f(F1.L)}`, label: <>Forward again with the new weights: a rises to {f(F1.a)} and the loss falls from {f(F.L)} to {f(F1.L)}.</>, ms: 3400 },
];

const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const GREEN = "#34d399";
const CYAN = "#22d3ee";

const X1 = { x: 80, y: 100 };
const X2 = { x: 80, y: 250 };
const H = { x: 330, y: 175 };
const A = { x: 580, y: 175 };
const LB = { x: 690, y: 150, w: 100, h: 50 };
const R_IN = 28;
const R_N = 46;

// Points on the edge from an input circle to the hidden neuron.
const edge = (from: { x: number; y: number }, to: { x: number; y: number }, r1: number, r2: number) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy);
  const r = (v: number) => Math.round(v * 100) / 100;
  return { x1: r(from.x + (dx * r1) / len), y1: r(from.y + (dy * r1) / len), x2: r(to.x - (dx * r2) / len), y2: r(to.y - (dy * r2) / len) };
};
const E1 = edge(X1, H, R_IN, R_N);
const E2 = edge(X2, H, R_IN, R_N);

/** Forward values, then the local gradient on every edge and node, the chain-rule product for w₁ and one update, on a network with 2 inputs, 1 hidden neuron and 1 output. */
export function TinyNetBackpropAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Backpropagation through a hidden neuron"
      steps={steps}
      ariaLabel={`Animation of backpropagation in a network with inputs x1 = 1 and x2 = −2, one hidden sigmoid neuron and one sigmoid output. Forward: z = 1.2, h = ${f(F.h)}, u = ${f(F.u)}, a = ${f(F.a)}, L = ${f(F.L)}. Backward: ∂L/∂a = ${f(dA)}, ∂L/∂u = ${f(dU)}, ∂L/∂v = ${f(dV)}, ∂L/∂c = ${f(dC)}, ∂L/∂h = ${f(dH)}, ∂L/∂z = ${f(dZ)}, ∂L/∂w1 = ${f(G.w1)}, ∂L/∂w2 = ${f(G.w2)}, ∂L/∂b = ${f(G.b)}. After one update with learning rate 0.5 the loss falls to ${f(F1.L)}.`}
      caption="Values (white) flow left to right. Local gradients (pink, written on the edges and under the neurons) multiply from the loss back to each weight."
    >
      {(s) => {
        const P = s >= 11 ? P1 : P0;
        const V = s >= 12 ? F1 : F;
        const fwdH = s >= 1;
        const fwdA = s >= 2;
        const fwdL = s >= 3;
        const path = s === 10;
        const edgeColor = (on: boolean, back: boolean) => (back ? PINK : on ? AMBER : "currentColor");
        const paramBox = (name: string, key: keyof Params, cx: number, cy: number, gAt: number, gx: number, gy: number, anchor: "start" | "middle") => {
          const updated = s >= 11;
          const gOn = s >= gAt && s <= 11;
          return (
            <g key={key}>
              <rect x={cx - 50} y={cy - 15} width={100} height={30} rx={7} fill={updated ? GREEN : AMBER} fillOpacity={0.16} stroke={updated ? GREEN : AMBER} strokeWidth={s === 11 ? 2.4 : 1.5} />
              <text x={cx} y={cy + 5} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
                {`${name} = ${f(P[key], updated ? 4 : 1)}`}
              </text>
              <text x={gx} y={gy} textAnchor={anchor} fontSize={13} fontWeight={700} fill="currentColor" opacity={gOn ? 1 : 0}>
                <tspan fill={PINK}>{`∂L/∂${name}`}</tspan>
                {` = ${f(G[key])}`}
              </text>
            </g>
          );
        };
        return (
          <svg viewBox="0 0 810 340" className="mx-auto h-auto w-full min-w-[600px] max-w-4xl">
            {/* edges into the hidden neuron */}
            {[
              { e: E1, back: s === 9 || path },
              { e: E2, back: s === 9 },
            ].map(({ e, back }, i) => (
              <line key={`in${i}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={edgeColor(s === 1, back)} strokeOpacity={back || s === 1 ? 0.95 : 0.4} strokeWidth={back ? 3 : 1.8} />
            ))}
            <line x1={H.x} x2={H.x} y1={67} y2={H.y - R_N} stroke={edgeColor(s === 1, s === 9)} strokeOpacity={s === 9 || s === 1 ? 0.95 : 0.4} strokeWidth={s === 9 ? 3 : 1.8} />
            <line x1={H.x + R_N} x2={A.x - R_N} y1={H.y} y2={H.y} stroke={edgeColor(s === 2, s === 6 || s === 7 || path)} strokeOpacity={s >= 6 && s <= 7 ? 0.95 : path || s === 2 ? 0.95 : 0.4} strokeWidth={s === 7 || path ? 3 : 1.8} />
            <line x1={A.x} x2={A.x} y1={67} y2={A.y - R_N} stroke={edgeColor(s === 2, s === 6)} strokeOpacity={s === 6 || s === 2 ? 0.95 : 0.4} strokeWidth={s === 6 ? 3 : 1.8} />
            <line x1={A.x + R_N} x2={LB.x} y1={A.y} y2={A.y} stroke={edgeColor(s === 3, s === 4 || path)} strokeOpacity={s === 3 || s === 4 || path ? 0.95 : 0.4} strokeWidth={s === 4 || path ? 3 : 1.8} />

            {/* local gradients written on the edges */}
            <g fontSize={13} fontWeight={600} fill={PINK}>
              <text x={222} y={126} textAnchor="middle" opacity={s >= 9 && s <= 10 ? 1 : 0}>{`× x₁ = ${x1}`}</text>
              <text x={222} y={238} textAnchor="middle" opacity={s >= 9 && s <= 10 ? 1 : 0}>{`× x₂ = ${f(x2)}`}</text>
              <text x={H.x + 8} y={112} textAnchor="start" opacity={s >= 9 && s <= 10 ? 1 : 0}>× 1</text>
              <text x={A.x + 8} y={112} textAnchor="start" opacity={s >= 6 && s <= 10 ? 1 : 0}>× 1</text>
              <text x={455} y={196} textAnchor="middle" opacity={s >= 7 && s <= 10 ? 1 : 0}>{`× v = ${P0.v}`}</text>
              <text x={455} y={160} textAnchor="middle" opacity={s >= 6 && s <= 10 && s !== 7 ? 1 : 0}>{`× h = ${f(F.h)}`}</text>
            </g>

            {/* parameters */}
            {paramBox("w₁", "w1", 190, 86, 9, 190, 60, "middle")}
            {paramBox("w₂", "w2", 190, 266, 9, 190, 302, "middle")}
            {paramBox("b", "b", H.x, 52, 9, H.x + 58, 57, "start")}
            {paramBox("c", "c", A.x, 52, 6, A.x + 58, 57, "start")}
            <g>
              <rect x={405} y={113} width={100} height={30} rx={7} fill={s >= 11 ? GREEN : AMBER} fillOpacity={0.16} stroke={s >= 11 ? GREEN : AMBER} strokeWidth={s === 11 ? 2.4 : 1.5} />
              <text x={455} y={133} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
                {`v = ${f(P.v, s >= 11 ? 4 : 1)}`}
              </text>
              <text x={455} y={103} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor" opacity={s >= 6 && s <= 11 && s !== 7 ? 1 : 0}>
                <tspan fill={PINK}>∂L/∂v</tspan>
                {` = ${f(G.v)}`}
              </text>
            </g>

            {/* inputs */}
            {[
              { p: X1, name: "x₁", v: x1 },
              { p: X2, name: "x₂", v: x2 },
            ].map(({ p, name, v }) => (
              <g key={name}>
                <circle cx={p.x} cy={p.y} r={R_IN} fill={CYAN} fillOpacity={0.18} stroke={CYAN} strokeWidth={1.8} />
                <text x={p.x} y={p.y - 34} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
                  {name}
                </text>
                <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
                  {f(v)}
                </text>
              </g>
            ))}

            {/* neurons */}
            {[
              { p: H, on: fwdH, now: s === 1 || s === 12, top: `z = ${f(V.z, s >= 12 ? 4 : 1)}`, bottom: `h = ${f(V.h)}`, back: s === 8, local: `h(1 − h) = ${f(sH)}`, grad: `∂L/∂z = ${f(dZ)}`, gAt: 8, lAt: 8 },
              { p: A, on: fwdA, now: s === 2 || s === 12, top: `u = ${f(V.u)}`, bottom: `a = ${f(V.a)}`, back: s === 5, local: `a(1 − a) = ${f(sA)}`, grad: `∂L/∂u = ${f(dU)}`, gAt: 5, lAt: 5 },
            ].map((n) => (
              <g key={n.bottom.slice(0, 1)}>
                <circle cx={n.p.x} cy={n.p.y} r={R_N} fill={VIOLET} fillOpacity={n.now ? 0.34 : n.on ? 0.18 : 0.05} stroke={n.back ? PINK : VIOLET} strokeWidth={n.now || n.back ? 2.8 : 1.8} />
                <text x={n.p.x} y={n.p.y - 6} textAnchor="middle" fontSize={13} fill="currentColor" opacity={n.on ? 0.75 : 0}>
                  {n.top}
                </text>
                <text x={n.p.x} y={n.p.y + 15} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor" opacity={n.on ? 1 : 0}>
                  {n.bottom}
                </text>
                <text x={n.p.x} y={n.p.y + 6} textAnchor="middle" fontSize={15} fill="currentColor" opacity={n.on ? 0 : 0.6}>
                  {"Σ, σ"}
                </text>
                <g opacity={s >= n.gAt && s <= 10 ? 1 : 0}>
                  <rect x={n.p.x - 80} y={n.p.y + 56} width={160} height={46} rx={8} fill={PINK} fillOpacity={n.back ? 0.3 : 0.13} stroke={PINK} strokeWidth={n.back ? 2.2 : 1.4} />
                  <text x={n.p.x} y={n.p.y + 75} textAnchor="middle" fontSize={13} fill="currentColor">
                    {`× ${n.local}`}
                  </text>
                  <text x={n.p.x} y={n.p.y + 94} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                    {n.grad}
                  </text>
                </g>
              </g>
            ))}

            {/* ∂L/∂h, carried back along the edge */}
            <text x={455} y={216} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor" opacity={s >= 7 && s <= 10 ? 1 : 0}>
              <tspan fill={PINK}>∂L/∂h</tspan>
              {` = ${f(dH)}`}
            </text>

            {/* loss */}
            <rect x={LB.x} y={LB.y} width={LB.w} height={LB.h} rx={9} fill={s >= 12 ? GREEN : fwdL ? GREEN : "currentColor"} fillOpacity={fwdL ? (s === 3 || s === 12 ? 0.3 : 0.15) : 0.04} stroke={GREEN} strokeOpacity={fwdL ? 1 : 0.4} strokeWidth={s === 3 || s === 12 ? 2.5 : 1.5} />
            <text x={LB.x + LB.w / 2} y={LB.y + 19} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.75}>
              {"L = (a − y)²"}
            </text>
            <text x={LB.x + LB.w / 2} y={LB.y + 40} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor" opacity={fwdL ? 1 : 0}>
              {f(V.L)}
            </text>
            <g opacity={s >= 4 && s <= 10 ? 1 : 0}>
              <rect x={LB.x - 10} y={LB.y + 81} width={LB.w + 20} height={46} rx={8} fill={PINK} fillOpacity={s === 4 ? 0.3 : 0.13} stroke={PINK} strokeWidth={s === 4 ? 2.2 : 1.4} />
              <text x={LB.x + LB.w / 2} y={LB.y + 100} textAnchor="middle" fontSize={13} fill="currentColor">
                × 2(a − y)
              </text>
              <text x={LB.x + LB.w / 2} y={LB.y + 119} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                {`∂L/∂a = ${f(dA)}`}
              </text>
            </g>

            <text x={405} y={330} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor">
              {steps[s].eq}
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
