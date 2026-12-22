"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Lesson 14: the digit CNN of the lesson, layer by layer. Shapes from n_out = n − k + 1 (no padding) and n / 2
// for pooling; parameters from k · k · C_in · C_out + C_out. Every number below is computed.
type Layer = { name: string; h: number; c: number; params: number; mults: number; rule: string };
const conv = (n: number, k: number) => n - k + 1;
const h1 = conv(28, 5);
const h2 = h1 / 2;
const h3 = conv(h2, 5);
const h4 = h3 / 2;
const flat = h4 * h4 * 16;
const layers: Layer[] = [
  { name: "input", h: 28, c: 1, params: 0, mults: 0, rule: "A grayscale digit: 28 × 28 pixels, 1 channel." },
  { name: "conv 5 × 5, 8", h: h1, c: 8, params: 5 * 5 * 1 * 8 + 8, mults: h1 * h1 * 8 * 25, rule: `28 − 5 + 1 = ${h1}. 8 filters give 8 channels. Parameters 5 · 5 · 1 · 8 + 8 = 208.` },
  { name: "max pool 2 × 2", h: h2, c: 8, params: 0, mults: 0, rule: `${h1} / 2 = ${h2}. Pooling keeps the 8 channels and has no parameters.` },
  { name: "conv 5 × 5, 16", h: h3, c: 16, params: 5 * 5 * 8 * 16 + 16, mults: h3 * h3 * 16 * 200, rule: `${h2} − 5 + 1 = ${h3}. Each filter spans 8 channels: 5 · 5 · 8 · 16 + 16 = 3,216.` },
  { name: "max pool 2 × 2", h: h4, c: 16, params: 0, mults: 0, rule: `${h3} / 2 = ${h4}. Still 16 channels.` },
  { name: "flatten + dense", h: 1, c: 10, params: flat * 10 + 10, mults: flat * 10, rule: `${h4} · ${h4} · 16 = ${flat} numbers in one row, then 10 scores: ${flat} · 10 + 10 = 2,570.` },
];
const values = (l: Layer) => l.h * l.h * l.c;
const MAXV = Math.max(...layers.map(values));
const MAXP = Math.max(...layers.map((l) => l.params));
const total = layers.reduce((s, l) => s + l.params, 0);
const n = (x: number) => x.toLocaleString("en-US");
const shape = (l: Layer, i: number) => (i === layers.length - 1 ? "10 scores" : `${l.h} × ${l.h} × ${l.c}`);

const steps: AnimStep[] = [
  ...layers.map((l, i) => ({
    label: (
      <>
        <b className="text-foreground">{i === 0 ? "Input." : `Layer ${i}, ${l.name}.`}</b> {l.rule} <b className="text-foreground">{n(values(l))}</b> numbers come out.
      </>
    ),
    ms: 3400,
  })),
  {
    label: (
      <>
        Most numbers sit in the first layers (4,608 after the first convolution), but most parameters sit in the second convolution and the dense layer. Total:{" "}
        <b className="text-foreground">{n(total)}</b> parameters.
      </>
    ),
    ms: 5000,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const COLW = 122;
const cx = (i: number) => 20 + i * COLW + 55;
const BASE = 262;
const BARH = 76;
const round = (x: number) => Math.round(x * 100) / 100;

/** The digit CNN layer by layer: shape, numbers stored and parameters after every layer. */
export function CnnShapeStepsAnimDiagram() {
  return (
    <AnimatedDiagram
      title="The digit CNN, one layer at a time"
      steps={steps}
      ariaLabel={`Animation through the digit CNN. The input is 28 by 28 by 1, 784 numbers. A 5 by 5 convolution with 8 filters gives 24 by 24 by 8, 4,608 numbers, with 208 parameters. Max pooling gives 12 by 12 by 8, 1,152 numbers. A 5 by 5 convolution with 16 filters gives 8 by 8 by 16, 1,024 numbers, with 3,216 parameters. Max pooling gives 4 by 4 by 16, 256 numbers. Flatten and a dense layer give 10 scores with 2,570 parameters. ${n(total)} parameters in total.`}
      caption="Violet bars: how many numbers each layer outputs. Amber bars: how many parameters the layer learns. Pooling and flattening learn nothing."
    >
      {(s) => (
        <svg viewBox="0 0 760 300" className="mx-auto h-auto w-full min-w-[600px] max-w-4xl">
          {layers.map((l, i) => {
            const on = s === layers.length || i === s;
            const seen = i <= s;
            const side = i === layers.length - 1 ? 8 : round(10 + l.h * 2);
            const depth = Math.min(4, Math.max(1, Math.round(l.c / 4)));
            const top = 70 - side / 2;
            const vh = round((values(l) / MAXV) * BARH);
            const ph = round((l.params / MAXP) * BARH);
            return (
              <g key={i} opacity={seen ? 1 : 0.25}>
                <rect x={cx(i) - 55} y={6} width={110} height={142} rx={10} fill={VIOLET} fillOpacity={on && s < layers.length ? 0.12 : 0.03} stroke="currentColor" strokeOpacity={on && s < layers.length ? 0.5 : 0.15} />
                {Array.from({ length: depth }, (_, d) => (
                  <rect
                    key={d}
                    x={round(cx(i) - side / 2 + (depth - 1 - d) * 5 - (depth - 1) * 2.5)}
                    y={round(top - (depth - 1 - d) * 5 + (depth - 1) * 2.5)}
                    width={side}
                    height={i === layers.length - 1 ? side * 5 : side}
                    fill={i === 0 ? "currentColor" : i % 2 ? VIOLET : CYAN}
                    fillOpacity={i === 0 ? 0.15 : 0.25}
                    stroke={i === 0 ? "currentColor" : i % 2 ? VIOLET : CYAN}
                    strokeOpacity={0.8}
                  />
                ))}
                <text x={cx(i)} y={126} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
                  {shape(l, i)}
                </text>
                <text x={cx(i)} y={142} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
                  {l.name}
                </text>

                <rect x={cx(i) - 34} y={BASE - vh} width={30} height={Math.max(vh, 1)} rx={3} fill={VIOLET} fillOpacity={0.7} />
                <rect x={cx(i) + 4} y={BASE - ph} width={30} height={Math.max(ph, 1)} rx={3} fill={AMBER} fillOpacity={l.params ? 0.8 : 0.3} />
                <text x={cx(i) - 19} y={BASE - vh - 6} textAnchor="middle" fontSize={12} fill="currentColor">
                  {n(values(l))}
                </text>
                <text x={cx(i) + 19} y={BASE - ph - 6} textAnchor="middle" fontSize={12} fill="currentColor">
                  {n(l.params)}
                </text>
              </g>
            );
          })}
          <line x1={14} x2={746} y1={BASE} y2={BASE} stroke="currentColor" strokeOpacity={0.4} />
          <rect x={20} y={278} width={12} height={12} rx={2} fill={VIOLET} fillOpacity={0.7} />
          <text x={38} y={289} fontSize={12} fill="currentColor">
            numbers out
          </text>
          <rect x={140} y={278} width={12} height={12} rx={2} fill={AMBER} fillOpacity={0.8} />
          <text x={158} y={289} fontSize={12} fill="currentColor">
            parameters
          </text>
          <text x={746} y={289} textAnchor="end" fontSize={13} fontWeight={600} fill="currentColor" opacity={s === layers.length ? 1 : 0}>
            {`total ${n(total)} parameters`}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
