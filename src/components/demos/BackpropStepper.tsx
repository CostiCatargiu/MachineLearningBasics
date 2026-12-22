"use client";

import { useEffect, useState } from "react";
import { DemoFrame, Button } from "./ui";
import { Tex } from "../content/Tex";

const ETA = 0.5;

const DEFAULTS = { x1: "1.0", x2: "-2.0", w1: "0.5", w2: "-0.3", b: "0.1", y: "1" };
type InputName = keyof typeof DEFAULTS;

const INPUT_LABELS: Record<InputName, string> = { x1: "x₁", x2: "x₂", w1: "w₁", w2: "w₂", b: "b", y: "y (target)" };

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

function compute(x1: number, x2: number, w1: number, w2: number, b: number, y: number) {
  const m1 = w1 * x1;
  const m2 = w2 * x2;
  const z = m1 + m2 + b;
  const a = sigmoid(z);
  const L = (a - y) ** 2;
  const dA = 2 * (a - y);
  const dZ = dA * a * (1 - a);
  const dM1 = dZ;
  const dM2 = dZ;
  const dB = dZ;
  const dW1 = dM1 * x1;
  const dW2 = dM2 * x2;
  const nw1 = w1 - ETA * dW1;
  const nw2 = w2 - ETA * dW2;
  const nb = b - ETA * dB;
  const na = sigmoid(nw1 * x1 + nw2 * x2 + nb);
  const nL = (na - y) ** 2;
  return { x1, x2, w1, w2, b, y, m1, m2, z, a, L, dA, dZ, dM1, dM2, dB, dW1, dW2, nw1, nw2, nb, na, nL };
}
type Vals = ReturnType<typeof compute>;

// Values that round to -0.000 are shown as 0.000.
const clean = (v: number) => (Object.is(Math.round(v * 1000), -0) ? 0 : v);
/** 3 decimals, with a real minus sign, for text. */
const f = (v: number) => clean(v).toFixed(3).replace("-", "−");
/** 3 decimals for LaTeX. */
const t = (v: number) => clean(v).toFixed(3);
/** Same, with negative numbers in brackets for substituting into a formula. */
const p = (v: number) => (t(v).startsWith("-") ? `(${t(v)})` : t(v));

type NodeId = "x1" | "w1" | "w2" | "x2" | "b" | "y" | "m1" | "m2" | "z" | "a" | "L";
type Edge = [NodeId, NodeId];

const NODES: Record<NodeId, { x: number; y: number; leaf: boolean; name: string; op?: string }> = {
  x1: { x: 60, y: 40, leaf: true, name: "x₁" },
  w1: { x: 60, y: 118, leaf: true, name: "w₁" },
  w2: { x: 60, y: 212, leaf: true, name: "w₂" },
  x2: { x: 60, y: 290, leaf: true, name: "x₂" },
  b: { x: 225, y: 165, leaf: true, name: "b" },
  m1: { x: 225, y: 79, leaf: false, name: "m₁", op: "w₁·x₁" },
  m2: { x: 225, y: 251, leaf: false, name: "m₂", op: "w₂·x₂" },
  z: { x: 395, y: 165, leaf: false, name: "z", op: "m₁ + m₂ + b" },
  a: { x: 555, y: 165, leaf: false, name: "a", op: "σ(z)" },
  y: { x: 555, y: 275, leaf: true, name: "y" },
  L: { x: 715, y: 165, leaf: false, name: "L", op: "(a − y)²" },
};

const EDGES: Edge[] = [
  ["x1", "m1"],
  ["w1", "m1"],
  ["w2", "m2"],
  ["x2", "m2"],
  ["m1", "z"],
  ["m2", "z"],
  ["b", "z"],
  ["z", "a"],
  ["a", "L"],
  ["y", "L"],
];

const LEAF_W = 104;
const OP_W = 116;
const BOX_H = 46;
const halfW = (id: NodeId) => (NODES[id].leaf ? LEAF_W : OP_W) / 2;

type Step = {
  phase: "start" | "forward" | "backward" | "update";
  /** Nodes whose value appears (forward) or whose gradient appears (backward). */
  nodes: NodeId[];
  /** Edges to highlight. */
  edges: Edge[];
  title: string;
  text: (v: Vals) => string;
  tex?: (v: Vals) => string;
};

const STEPS: Step[] = [
  {
    phase: "start",
    nodes: [],
    edges: [],
    title: "The graph",
    text: () =>
      "One neuron, written as a chain of small operations. The boxes on the left hold the inputs, the weights and the bias. Press Next step to push the numbers forward.",
  },
  {
    phase: "forward",
    nodes: ["m1"],
    edges: [
      ["x1", "m1"],
      ["w1", "m1"],
    ],
    title: "Forward: multiply x₁ by its weight",
    text: () => "The first multiply node combines the input x₁ with the weight w₁.",
    tex: (v) => `m_1 = w_1 x_1 = ${p(v.w1)} \\cdot ${p(v.x1)} = ${t(v.m1)}`,
  },
  {
    phase: "forward",
    nodes: ["m2"],
    edges: [
      ["w2", "m2"],
      ["x2", "m2"],
    ],
    title: "Forward: multiply x₂ by its weight",
    text: () => "The second multiply node does the same for x₂ and w₂.",
    tex: (v) => `m_2 = w_2 x_2 = ${p(v.w2)} \\cdot ${p(v.x2)} = ${t(v.m2)}`,
  },
  {
    phase: "forward",
    nodes: ["z"],
    edges: [
      ["m1", "z"],
      ["m2", "z"],
      ["b", "z"],
    ],
    title: "Forward: add everything up",
    text: () => "The plus node adds the two products and the bias.",
    tex: (v) => `z = m_1 + m_2 + b = ${p(v.m1)} + ${p(v.m2)} + ${p(v.b)} = ${t(v.z)}`,
  },
  {
    phase: "forward",
    nodes: ["a"],
    edges: [["z", "a"]],
    title: "Forward: squash with the sigmoid",
    text: () => "The sigmoid turns z into a number between 0 and 1. This is the neuron's prediction.",
    tex: (v) => `a = \\sigma(z) = \\frac{1}{1 + e^{-z}} = \\frac{1}{1 + e^{${t(-v.z)}}} = ${t(v.a)}`,
  },
  {
    phase: "forward",
    nodes: ["L"],
    edges: [
      ["a", "L"],
      ["y", "L"],
    ],
    title: "Forward: measure the error",
    text: () => "The loss compares the prediction a with the target y. The forward pass is done.",
    tex: (v) => `L = (a - y)^2 = (${t(v.a)} - ${p(v.y)})^2 = ${t(v.L)}`,
  },
  {
    phase: "backward",
    nodes: ["a"],
    edges: [["a", "L"]],
    title: "Backward: how does L react to a?",
    text: (v) =>
      `Now we walk back from the loss. The local derivative of (a − y)² with respect to a is 2(a − y). ${
        v.dA < 0
          ? "It is negative: a is below the target, so raising a would lower the loss."
          : v.dA > 0
            ? "It is positive: a is above the target, so lowering a would lower the loss."
            : "It is zero: a already equals the target."
      }`,
    tex: (v) => `\\frac{\\partial L}{\\partial a} = 2(a - y) = 2(${t(v.a)} - ${p(v.y)}) = ${t(v.dA)}`,
  },
  {
    phase: "backward",
    nodes: ["z"],
    edges: [["z", "a"]],
    title: "Backward: through the sigmoid",
    text: () =>
      "Chain rule: take the gradient that arrived at a and multiply it by the local derivative of the sigmoid, σ′(z) = a(1 − a).",
    tex: (v) =>
      `\\frac{\\partial L}{\\partial z} = \\frac{\\partial L}{\\partial a} \\cdot a(1 - a) = ${p(v.dA)} \\cdot ${t(v.a)} \\cdot (1 - ${t(v.a)}) = ${t(v.dZ)}`,
  },
  {
    phase: "backward",
    nodes: ["m1", "m2", "b"],
    edges: [
      ["m1", "z"],
      ["m2", "z"],
      ["b", "z"],
    ],
    title: "Backward: through the plus node",
    text: () =>
      "The derivative of a sum with respect to each of its terms is 1. So the plus node copies the gradient, unchanged, to m₁, m₂ and b.",
    tex: (v) =>
      `\\frac{\\partial L}{\\partial m_1} = \\frac{\\partial L}{\\partial m_2} = \\frac{\\partial L}{\\partial b} = \\frac{\\partial L}{\\partial z} \\cdot 1 = ${t(v.dZ)}`,
  },
  {
    phase: "backward",
    nodes: ["w1"],
    edges: [["w1", "m1"]],
    title: "Backward: through the first multiply node",
    text: () =>
      "The derivative of w₁·x₁ with respect to w₁ is x₁. So the gradient for w₁ is the gradient at m₁ times the other input, x₁.",
    tex: (v) =>
      `\\frac{\\partial L}{\\partial w_1} = \\frac{\\partial L}{\\partial m_1} \\cdot x_1 = ${p(v.dM1)} \\cdot ${p(v.x1)} = ${t(v.dW1)}`,
  },
  {
    phase: "backward",
    nodes: ["w2"],
    edges: [["w2", "m2"]],
    title: "Backward: through the second multiply node",
    text: () => "Same rule: the gradient for w₂ is the gradient at m₂ times x₂. The backward pass is done.",
    tex: (v) =>
      `\\frac{\\partial L}{\\partial w_2} = \\frac{\\partial L}{\\partial m_2} \\cdot x_2 = ${p(v.dM2)} \\cdot ${p(v.x2)} = ${t(v.dW2)}`,
  },
  {
    phase: "update",
    nodes: ["w1", "w2", "b"],
    edges: [],
    title: "Update the weights",
    text: () =>
      `Each weight takes a small step against its gradient, with learning rate η = ${ETA}. The same rule gives the new w₂ and b.`,
    tex: (v) =>
      `w_1 \\leftarrow w_1 - \\eta \\frac{\\partial L}{\\partial w_1} = ${t(v.w1)} - ${ETA} \\cdot ${p(v.dW1)} = ${t(v.nw1)}`,
  },
];

const LAST = STEPS.length - 1;
const FORWARD_ORDER: NodeId[] = ["m1", "m2", "z", "a", "L"];
const BACKWARD_ORDER: NodeId[][] = [["a"], ["z"], ["m1", "m2", "b"], ["w1"], ["w2"]];
const FIRST_BACKWARD = STEPS.findIndex((s) => s.phase === "backward");

const gradValue = (v: Vals, id: NodeId): number | null => {
  const map: Partial<Record<NodeId, number>> = { a: v.dA, z: v.dZ, m1: v.dM1, m2: v.dM2, b: v.dB, w1: v.dW1, w2: v.dW2 };
  return map[id] ?? null;
};

export function BackpropStepper() {
  const [inputs, setInputs] = useState<Record<InputName, string>>(DEFAULTS);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const num = (k: InputName) => {
    const n = parseFloat(inputs[k]);
    return Number.isFinite(n) ? n : 0;
  };
  const v = compute(num("x1"), num("x2"), num("w1"), num("w2"), num("b"), num("y"));
  const s = STEPS[step];

  const running = playing && step < LAST;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setStep((k) => Math.min(LAST, k + 1)), 1200);
    return () => clearTimeout(id);
  }, [running, step]);

  // Which values and gradients are visible at this step.
  const forwardDone = (id: NodeId) => NODES[id].leaf || step >= FORWARD_ORDER.indexOf(id) + 1;
  const backwardDone = (id: NodeId) => {
    const idx = BACKWARD_ORDER.findIndex((g) => g.includes(id));
    return idx >= 0 && step >= idx + FIRST_BACKWARD;
  };
  const isActive = (id: NodeId) => s.nodes.includes(id);
  const edgeActive = (e: Edge) => s.edges.some(([a, b]) => a === e[0] && b === e[1]);

  const phaseLabel =
    s.phase === "start"
      ? "Start"
      : s.phase === "forward"
        ? "Forward pass"
        : s.phase === "backward"
          ? "Backward pass"
          : "Weight update";

  const applyNewWeights = () => {
    setInputs({ ...inputs, w1: t(v.nw1), w2: t(v.nw2), b: t(v.nb) });
    setStep(0);
    setPlaying(false);
  };

  const newValue = (id: NodeId) => (id === "w1" ? v.nw1 : id === "w2" ? v.nw2 : v.nb);

  return (
    <DemoFrame
      title="Backpropagation, one node at a time"
      subtitle="A neuron with two inputs and a squared loss, drawn as a graph. The forward pass computes the values from left to right. The backward pass sends the gradients ∂L/∂(node) from right to left with the chain rule."
    >
      <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {(Object.keys(DEFAULTS) as InputName[]).map((k) => (
          <label key={k} className="block text-sm">
            <span
              className={`mb-0.5 block ${k === "w1" || k === "w2" || k === "b" ? "text-amber-300" : "text-foreground/70"}`}
            >
              {INPUT_LABELS[k]}
            </span>
            <input
              type="number"
              step={0.1}
              value={inputs[k]}
              onChange={(e) => setInputs({ ...inputs, [k]: e.target.value })}
              className="w-full rounded-md border border-border bg-inset px-2 py-1 font-mono text-sm text-foreground"
            />
          </label>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg">
        <svg viewBox="0 0 790 330" className="w-full min-w-[620px] rounded-lg bg-inset text-foreground">
          <defs>
            <marker id="bp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="currentColor" fillOpacity={0.45} />
            </marker>
            <marker id="bp-arrow-fwd" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#22d3ee" />
            </marker>
            <marker id="bp-arrow-back" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" fill="#f472b6" />
            </marker>
          </defs>

          {EDGES.map((e) => {
            const [from, to] = e;
            const x1 = NODES[from].x + halfW(from);
            const y1 = NODES[from].y;
            const x2 = NODES[to].x - halfW(to) - 2;
            const y2 = NODES[to].y;
            const active = edgeActive(e);
            const fwd = active && s.phase === "forward";
            const back = active && s.phase === "backward";
            // Offset along the normal, to draw the backward arrow next to the forward one.
            const len = Math.hypot(x2 - x1, y2 - y1);
            const nx = (-(y2 - y1) / len) * 8;
            const ny = ((x2 - x1) / len) * 8;
            return (
              <g key={`${from}-${to}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={fwd ? "#22d3ee" : "currentColor"}
                  strokeOpacity={fwd ? 1 : 0.35}
                  strokeWidth={fwd ? 2.5 : 1.5}
                  markerEnd={fwd ? "url(#bp-arrow-fwd)" : "url(#bp-arrow)"}
                />
                {back && (
                  <line
                    x1={x2 + nx}
                    y1={y2 + ny}
                    x2={x1 + nx + 2}
                    y2={y1 + ny}
                    stroke="#f472b6"
                    strokeWidth={2.5}
                    strokeDasharray="6 4"
                    markerEnd="url(#bp-arrow-back)"
                  />
                )}
              </g>
            );
          })}

          {(Object.keys(NODES) as NodeId[]).map((id) => {
            const n = NODES[id];
            const w = n.leaf ? LEAF_W : OP_W;
            const active = isActive(id);
            const learnable = id === "w1" || id === "w2" || id === "b";
            const stroke = active
              ? s.phase === "forward"
                ? "#22d3ee"
                : s.phase === "backward"
                  ? "#f472b6"
                  : "#fbbf24"
              : learnable
                ? "#fbbf24"
                : "currentColor";
            const shown = forwardDone(id);
            const g = gradValue(v, id);
            const showGrad = g !== null && backwardDone(id);
            const updated = s.phase === "update" && learnable;
            return (
              <g key={id}>
                <rect
                  x={n.x - w / 2}
                  y={n.y - BOX_H / 2}
                  width={w}
                  height={BOX_H}
                  rx={12}
                  className="fill-panel"
                  stroke={stroke}
                  strokeOpacity={active || learnable ? 1 : 0.4}
                  strokeWidth={active ? 3 : 1.5}
                />
                <text x={n.x} y={n.y - 6} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.65}>
                  {updated ? `${n.name}: ${f(v[id])} →` : n.op ? `${n.name} = ${n.op}` : n.name}
                </text>
                <text
                  x={n.x}
                  y={n.y + 14}
                  textAnchor="middle"
                  fontSize={15}
                  fontWeight={600}
                  fontFamily="var(--font-mono), monospace"
                  fill={updated ? undefined : "currentColor"}
                  className={updated ? "fill-amber-300" : undefined}
                  fillOpacity={shown ? 1 : 0.3}
                >
                  {updated ? f(newValue(id)) : shown ? f(v[id]) : "?"}
                </text>
                {showGrad && (
                  <text
                    x={n.x}
                    y={n.y + BOX_H / 2 + 15}
                    textAnchor="middle"
                    fontSize={12.5}
                    fontFamily="var(--font-mono), monospace"
                    className="fill-pink-300"
                    fontWeight={active ? 700 : 400}
                  >
                    {`∂L/∂${n.name} = ${f(g)}`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || running}>
          ◀ Previous step
        </Button>
        <Button primary onClick={() => setStep(Math.min(LAST, step + 1))} disabled={step === LAST || running}>
          Next step ▶
        </Button>
        <Button
          onClick={() => {
            if (running) setPlaying(false);
            else {
              if (step === LAST) setStep(0);
              setPlaying(true);
            }
          }}
        >
          {running ? "❚❚ Pause" : "▶ Play"}
        </Button>
        <Button
          onClick={() => {
            setPlaying(false);
            setStep(0);
          }}
        >
          Reset
        </Button>
        <span className="ml-auto font-mono text-sm text-foreground/60">
          {phaseLabel} · step {step} of {LAST}
        </span>
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-soft-strong">
        <div
          className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-all"
          style={{ width: `${(step / LAST) * 100}%` }}
        />
      </div>

      <div key={step} className="pop-in mt-4 rounded-lg border border-border bg-soft p-4" data-step={step}>
        <div
          className={`mb-1 text-sm font-semibold ${
            s.phase === "backward"
              ? "text-pink-300"
              : s.phase === "forward"
                ? "text-cyan-300"
                : s.phase === "update"
                  ? "text-amber-300"
                  : ""
          }`}
        >
          {s.title}
        </div>
        <p className="text-sm text-foreground/80">{s.text(v)}</p>
        {s.tex && (
          <div className="mt-2 overflow-x-auto text-foreground">
            <Tex block>{s.tex(v)}</Tex>
          </div>
        )}
        {s.phase === "update" && (
          <div className="mt-2 grid gap-4 md:grid-cols-2">
            <table className="w-full font-mono text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground/60">
                  <th className="pb-1 font-normal">weight</th>
                  <th className="pb-1 font-normal">old</th>
                  <th className="pb-1 font-normal">gradient</th>
                  <th className="pb-1 font-normal">new</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["w₁", v.w1, v.dW1, v.nw1],
                    ["w₂", v.w2, v.dW2, v.nw2],
                    ["b", v.b, v.dB, v.nb],
                  ] as const
                ).map(([name, old, g, nw]) => (
                  <tr key={name}>
                    <td className="text-amber-300">{name}</td>
                    <td>{f(old)}</td>
                    <td className="text-pink-300">{f(g)}</td>
                    <td className="text-amber-300">{f(nw)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-sm">
              <div className="font-mono">
                loss before: {f(v.L)}
                <br />
                loss after: <span className={v.nL < v.L ? "text-emerald-300" : "text-red-300"}>{f(v.nL)}</span>
              </div>
              <p className="mt-1 text-foreground/70">
                {v.nL < v.L
                  ? `The loss went down by ${f(Number(t(v.L)) - Number(t(v.nL)))}. One step of gradient descent made the prediction better.`
                  : v.L < 1e-6
                    ? "The loss is already zero, so there is nothing left to improve."
                    : "The loss did not go down: this step was too big. A smaller learning rate would help."}
              </p>
              <div className="mt-2">
                <Button onClick={applyNewWeights}>Use the new weights and start again</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}
