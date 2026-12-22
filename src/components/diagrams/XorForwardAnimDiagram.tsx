"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The hand-picked XOR network of the lesson: W1 all ones, b1 = (0, -1), W2 = (10, -20), b2 = -5.
const inputs = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
];
const relu = (z: number) => Math.max(0, z);
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const rows = inputs.map(([x1, x2]) => {
  const s = x1 + x2;
  const h1 = relu(s);
  const h2 = relu(s - 1);
  const z = 10 * h1 - 20 * h2 - 5;
  const y = sigmoid(z);
  return { x1, x2, s, h1, h2, z, y, cls: y > 0.5 ? 1 : 0 };
});
const minus = (v: number) => (v < 0 ? `−${-v}` : `${v}`);
const p3 = (v: number) => v.toFixed(3);

const steps: AnimStep[] = rows.flatMap((r, e) => [
  { label: <>Example {e + 1}: the inputs are x₁ = {r.x1} and x₂ = {r.x2}.</>, ms: 1400 },
  {
    label: (
      <>
        Both hidden neurons add x₁ + x₂ = {r.s}. h₁ = ReLU({r.s}) = <b className="text-foreground">{r.h1}</b> and h₂ = ReLU({r.s} − 1) ={" "}
        <b className="text-foreground">{r.h2}</b>.
      </>
    ),
    ms: 2300,
  },
  {
    label: (
      <>
        The output adds 10 · {r.h1} − 20 · {r.h2} − 5 = {minus(r.z)}, and σ({minus(r.z)}) = <b className="text-foreground">{p3(r.y)}</b>, so the class is {r.cls}
        {e === 3 ? ". The four classes 0, 1, 1, 0 are the XOR table." : "."}
      </>
    ),
    ms: e === 3 ? 3200 : 2400,
  },
]);

const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";
const GREEN = "#34d399";
const R = 24;
const RO = 30;
const IN = [
  { x: 60, y: 95 },
  { x: 60, y: 215 },
];
const HID = [
  { x: 220, y: 95 },
  { x: 220, y: 215 },
];
const OUT = { x: 380, y: 155 };
const cols = [
  { x: 488, head: "x" },
  { x: 548, head: "h₁" },
  { x: 590, head: "h₂" },
  { x: 636, head: "z" },
  { x: 690, head: "ŷ" },
];

/** The XOR network of the lesson computing its four examples, layer by layer, and filling the truth table. */
export function XorForwardAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The XOR network, one layer at a time"
      size="md"
      steps={steps}
      ariaLabel="Animation of the forward pass of the XOR network: two inputs, two ReLU hidden neurons h1 = ReLU(x1 + x2) and h2 = ReLU(x1 + x2 − 1), and a sigmoid output σ(10 h1 − 20 h2 − 5). For the inputs (0, 0), (0, 1), (1, 0) and (1, 1) the hidden values are (0, 0), (1, 0), (1, 0) and (2, 1), the outputs are 0.007, 0.993, 0.993 and 0.007, and the classes are 0, 1, 1, 0."
    >
      {(s) => {
        const e = Math.floor(s / 3);
        const stage = s % 3;
        const r = rows[e];
        const xs = [r.x1, r.x2];
        const hs = [r.h1, r.h2];
        const hidOn = stage >= 1;
        const outOn = stage >= 2;
        return (
          <svg viewBox="0 0 720 290" className="mx-auto h-auto w-full min-w-[520px]">
            <g fontSize={15} fontWeight={600} fill="currentColor" textAnchor="middle">
              <text x={IN[0].x} y={28}>Inputs</text>
              <text x={HID[0].x} y={28}>Hidden, ReLU</text>
              <text x={OUT.x} y={28}>Output, σ</text>
            </g>

            {IN.map((a, i) =>
              HID.map((b, j) => {
                const on = hidOn && xs[i] > 0;
                return (
                  <line key={`ih${i}${j}`} x1={a.x + R} y1={a.y} x2={b.x - R} y2={b.y} stroke={on ? VIOLET : "currentColor"} strokeOpacity={on ? 0.9 : 0.25} strokeWidth={on ? 2.5 : 1.5} />
                );
              }),
            )}
            {HID.map((a, j) => {
              const on = outOn && hs[j] > 0;
              return <line key={`ho${j}`} x1={a.x + R} y1={a.y} x2={OUT.x - RO} y2={OUT.y} stroke={on ? GREEN : "currentColor"} strokeOpacity={on ? 0.95 : 0.25} strokeWidth={on ? 2.5 : 1.5} />;
            })}
            <g fontSize={13} fill="currentColor" opacity={0.7} textAnchor="middle">
              <text x={140} y={280}>all weights 1</text>
              <text x={306} y={113}>10</text>
              <text x={306} y={210}>−20</text>
            </g>

            {IN.map((p, i) => (
              <g key={`in${i}`}>
                <circle cx={p.x} cy={p.y} r={R} fill={AMBER} fillOpacity={0.08 + 0.3 * xs[i]} stroke={AMBER} strokeWidth={2} />
                <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor">
                  {xs[i]}
                </text>
                <text x={p.x - R - 8} y={p.y + 5} textAnchor="end" fontSize={15} fill="currentColor" opacity={0.75}>
                  {i === 0 ? "x₁" : "x₂"}
                </text>
              </g>
            ))}

            {HID.map((p, j) => (
              <g key={`h${j}`}>
                <circle cx={p.x} cy={p.y} r={R} fill={VIOLET} fillOpacity={hidOn ? 0.08 + 0.3 * Math.min(1, hs[j]) : 0.05} stroke={VIOLET} strokeWidth={2} />
                <text x={p.x} y={p.y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor" opacity={hidOn ? 1 : 0}>
                  {hs[j]}
                </text>
                <text x={p.x} y={j === 0 ? p.y - R - 12 : p.y + R + 22} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.85}>
                  {hidOn ? `h${j === 0 ? "₁" : "₂"} = ReLU(${r.s}${j === 0 ? "" : " − 1"}) = ${hs[j]}` : `h${j === 0 ? "₁ = ReLU(x₁ + x₂)" : "₂ = ReLU(x₁ + x₂ − 1)"}`}
                </text>
              </g>
            ))}

            <circle cx={OUT.x} cy={OUT.y} r={RO} fill={GREEN} fillOpacity={outOn ? 0.08 + 0.35 * r.y : 0.05} stroke={GREEN} strokeWidth={2} />
            <text x={OUT.x} y={OUT.y + 5} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor" opacity={outOn ? 1 : 0}>
              {p3(r.y)}
            </text>
            <g fontSize={14} fill="currentColor" textAnchor="middle">
              <text x={OUT.x} y={OUT.y + RO + 22} opacity={0.85}>
                {outOn ? `σ(${minus(r.z)}) = ${p3(r.y)}` : "σ(10h₁ − 20h₂ − 5)"}
              </text>
              <text x={OUT.x} y={OUT.y + RO + 44} fontWeight={700} opacity={outOn ? 1 : 0}>
                {`class ${r.cls}`}
              </text>
            </g>

            <line x1={445} y1={18} x2={445} y2={272} stroke="currentColor" strokeOpacity={0.15} />
            <g fontSize={14} fill="currentColor" textAnchor="middle">
              {cols.map((c) => (
                <text key={c.head} x={c.x} y={56} fontWeight={600}>
                  {c.head}
                </text>
              ))}
              <line x1={460} y1={66} x2={716} y2={66} stroke="currentColor" strokeOpacity={0.3} />
              {rows.map((row, i) => {
                const hDone = i < e || (i === e && hidOn);
                const oDone = i < e || (i === e && outOn);
                return (
                  <g key={i}>
                    <rect x={460} y={72 + i * 38} width={256} height={34} rx={6} fill={VIOLET} fillOpacity={i === e ? 0.16 : 0} />
                    <text x={cols[0].x} y={94 + i * 38}>{`(${row.x1}, ${row.x2})`}</text>
                    <text x={cols[1].x} y={94 + i * 38} opacity={hDone ? 1 : 0}>{row.h1}</text>
                    <text x={cols[2].x} y={94 + i * 38} opacity={hDone ? 1 : 0}>{row.h2}</text>
                    <text x={cols[3].x} y={94 + i * 38} opacity={oDone ? 1 : 0}>{minus(row.z)}</text>
                    <text x={cols[4].x} y={94 + i * 38} opacity={oDone ? 1 : 0} fontWeight={row.cls ? 700 : 400}>
                      {p3(row.y)}
                    </text>
                  </g>
                );
              })}
              <text x={588} y={250} fontWeight={600} opacity={s === steps.length - 1 ? 1 : 0}>
                classes 0, 1, 1, 0 = XOR
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
