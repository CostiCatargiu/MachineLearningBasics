"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The digit CNN of the lesson. Each layer: its operation, output size n, channels, and how to map an
// index range back to the layer before it.
type Layer = { op: string; n: number; c: number; kind: "input" | "conv" | "pool" | "dense"; k: number; cin: number };
const layers: Layer[] = [
  { op: "input image", n: 28, c: 1, kind: "input", k: 0, cin: 0 },
  { op: "conv 5 × 5, 8 filters", n: 24, c: 8, kind: "conv", k: 5, cin: 1 },
  { op: "max pool 2 × 2", n: 12, c: 8, kind: "pool", k: 2, cin: 8 },
  { op: "conv 5 × 5, 16 filters", n: 8, c: 16, kind: "conv", k: 5, cin: 8 },
  { op: "max pool 2 × 2", n: 4, c: 16, kind: "pool", k: 2, cin: 16 },
  { op: "flatten, dense", n: 10, c: 1, kind: "dense", k: 0, cin: 256 },
];
const params = layers.map((l) => (l.kind === "conv" ? l.k * l.k * l.cin * l.c + l.c : l.kind === "dense" ? l.cin * l.n + l.n : 0));
const totalParams = params.reduce((a, b) => a + b, 0);

// One value per layer, chosen so that each field contains the one before it.
const chosen = [13, 11, 5, 3, 1];
// The input pixels (first and last row or column) that one value of layer m depends on.
function field(m: number, i: number): [number, number] {
  let a = i;
  let b = i;
  for (let l = m; l >= 1; l--) {
    const L = layers[l];
    if (L.kind === "conv") b += L.k - 1;
    else if (L.kind === "pool") {
      a *= L.k;
      b = b * L.k + L.k - 1;
    } else return [0, layers[0].n - 1];
  }
  return [a, b];
}
const fields = layers.map((_, m) => (m === 5 ? field(5, 0) : field(m, chosen[m])));
const size = (m: number) => fields[m][1] - fields[m][0] + 1;
const shape = (l: Layer) => (l.kind === "dense" ? "10 scores" : `${l.n} × ${l.n} × ${l.c}`);
const fmt = (v: number) => v.toLocaleString("en-US");

const steps: AnimStep[] = layers.map((l, m) => {
  const sz = size(m);
  const label =
    m === 0 ? (
      <>The input is a 28 × 28 image with 1 channel, 784 numbers. One pixel sees only itself.</>
    ) : l.kind === "conv" ? (
      <>
        A 5 × 5 convolution with {l.c} filters gives {shape(l)} and has {l.k} · {l.k} · {l.cin} · {l.c} + {l.c} = {fmt(params[m])} parameters. One value now sees{" "}
        <b className="text-foreground">
          {sz} × {sz}
        </b>{" "}
        pixels.
      </>
    ) : l.kind === "pool" ? (
      <>
        2 × 2 max pooling halves the size to {shape(l)}, keeps the {l.c} channels and has no parameters. One value sees{" "}
        <b className="text-foreground">
          {sz} × {sz}
        </b>{" "}
        pixels.
      </>
    ) : (
      <>
        The 4 · 4 · 16 = {l.cin} numbers are flattened, and a dense layer with {fmt(params[m])} parameters gives 10 scores. Each score depends on the whole image. Total: {fmt(totalParams)} parameters.
      </>
    );
  return { label, ms: m === 5 ? 4200 : 3000 };
});

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const colorOf = (l: Layer) => (l.kind === "conv" ? VIOLET : l.kind === "pool" ? CYAN : l.kind === "dense" ? GREEN : AMBER);

const PX = 8;
const GX = 14;
const GY = 30;
const ROW = 38;
const TY = 46;

/** The receptive field of one value growing through the digit CNN of the lesson, with the shape and parameters of each layer. */
export function ReceptiveFieldAnimDiagram() {
  return (
    <AnimatedDiagram
      title="What one value can see, layer by layer"
      steps={steps}
      ariaLabel={`Animation of the digit CNN of this lesson. The input is 28 by 28 by 1. A 5 by 5 convolution with 8 filters gives 24 by 24 by 8, and one value sees a 5 by 5 patch of the image. Max pooling gives 12 by 12 by 8, and one value sees 6 by 6. A 5 by 5 convolution with 16 filters gives 8 by 8 by 16, and one value sees 14 by 14. Max pooling gives 4 by 4 by 16, and one value sees 16 by 16. Flattening and a dense layer give 10 scores that depend on the whole image. The network has ${fmt(totalParams)} parameters.`}
      caption="The square on the digit marks the pixels that one value of the current layer depends on: its receptive field."
    >
      {(s) => (
        <svg viewBox="0 0 900 292" className="mx-auto h-auto w-full min-w-[640px]">
          <text x={GX + (28 * PX) / 2} y={20} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
            Input, 28 × 28 pixels
          </text>
          <rect x={GX} y={GY} width={28 * PX} height={28 * PX} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.35} />
          {Array.from({ length: 27 }, (_, i) => (
            <g key={i} stroke="currentColor" strokeOpacity={(i + 1) % 4 === 0 ? 0.12 : 0.05}>
              <line x1={GX + (i + 1) * PX} y1={GY} x2={GX + (i + 1) * PX} y2={GY + 28 * PX} />
              <line x1={GX} y1={GY + (i + 1) * PX} x2={GX + 28 * PX} y2={GY + (i + 1) * PX} />
            </g>
          ))}
          <path
            d={`M${GX + 7 * PX} ${GY + 7 * PX} H${GX + 21 * PX} L${GX + 13 * PX} ${GY + 23 * PX}`}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.75}
            strokeWidth={2.6 * PX}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {fields.map(([a, b], m) => {
            const col = colorOf(layers[m]);
            const w = (b - a + 1) * PX;
            return (
              <rect
                key={m}
                x={GX + a * PX}
                y={GY + a * PX}
                width={w}
                height={w}
                rx={2}
                fill={col}
                fillOpacity={m === s ? 0.3 : 0}
                stroke={col}
                strokeWidth={m === s ? 3 : 1.5}
                strokeDasharray={m === s ? undefined : "4 3"}
                opacity={m === s ? 1 : m < s ? 0.55 : 0}
              />
            );
          })}

          <g fontSize={13} fill="currentColor" opacity={0.65}>
            <text x={300} y={TY - 20}>layer</text>
            <text x={548} y={TY - 20}>output</text>
            <text x={690} y={TY - 20} textAnchor="middle">one value sees</text>
            <text x={890} y={TY - 20} textAnchor="end">parameters</text>
          </g>
          {layers.map((l, m) => {
            const col = colorOf(l);
            const y = TY + m * ROW;
            const side = l.kind === "dense" ? 0 : l.n;
            const sz = size(m);
            return (
              <g key={m} opacity={m <= s ? 1 : 0.25}>
                <rect x={262} y={y - 4} width={636} height={ROW - 4} rx={8} fill={col} fillOpacity={m === s ? 0.18 : 0} />
                {l.kind === "dense" ? (
                  Array.from({ length: 10 }, (_, d) => <rect key={d} x={268 + d * 2.8} y={y + 4} width={2} height={20} fill={col} fillOpacity={0.8} />)
                ) : (
                  <rect x={268 + (28 - side) / 2} y={y + 14 - side / 2} width={side} height={side} fill={col} fillOpacity={0.3} stroke={col} strokeWidth={1.2} />
                )}
                <text x={300} y={y + 19} fontSize={14} fill="currentColor" fontWeight={m === s ? 700 : 400}>
                  {l.op}
                </text>
                <text x={548} y={y + 19} fontSize={14} fill="currentColor">
                  {shape(l)}
                </text>
                <text x={690} y={y + 19} fontSize={14} fill="currentColor" textAnchor="middle" fontWeight={m === s ? 700 : 400}>
                  {l.kind === "dense" ? "all 28 × 28" : `${sz} × ${sz}`}
                </text>
                <text x={890} y={y + 19} fontSize={14} fill="currentColor" textAnchor="end">
                  {m === 0 ? "" : fmt(params[m])}
                </text>
              </g>
            );
          })}
          <text x={890} y={TY + 6 * ROW + 6} fontSize={14} fontWeight={700} fill="currentColor" textAnchor="end" opacity={s === layers.length - 1 ? 1 : 0}>
            {`total ${fmt(totalParams)}`}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
