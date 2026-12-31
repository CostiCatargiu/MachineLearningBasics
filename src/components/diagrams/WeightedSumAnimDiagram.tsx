"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, VIOLET } from "./palette";

// The four houses and the weights of the code cell in lesson 3.
const W = [1.5, 20];
const B = 30;
const HOUSES = [
  [50, 2],
  [80, 3],
  [120, 5],
  [65, 2],
];
const PARTS = HOUSES.map(([a, r]) => [W[0] * a, W[1] * r, B]);
const PRICE = PARTS.map((p) => p.reduce((s, v) => s + v, 0));
const COLORS = [CYAN, VIOLET, AMBER];
const NAMES = ["area", "rooms", "bias"];

const steps: AnimStep[] = [
  { label: "Four houses, each a row of X with two features: the area in m² and the number of rooms." },
  { label: <>House 1, area: 1.5 × 50 = <b>{PARTS[0][0]}</b>. Each square metre adds 1.5 thousand €.</> },
  { label: <>House 1, rooms: 20 × 2 = <b>{PARTS[0][1]}</b>. Each room adds 20 thousand €.</> },
  { label: <>House 1, bias: + 30, the same for every house. Prediction: 75 + 40 + 30 = <b>{PRICE[0]}</b> thousand €.</> },
  { label: <>House 2 uses the same two weights: 120 + 60 + 30 = <b>{PRICE[1]}</b>.</> },
  { label: <>House 3: 180 + 100 + 30 = <b>{PRICE[2]}</b>. Only the inputs change from row to row.</> },
  { label: <>House 4: 97.5 + 40 + 30 = <b>{PRICE[3]}</b>. The product X w + b does all four rows at once.</> },
];

const X0 = 262;
const K = 1.32;
const ROW = 58;

export function WeightedSumAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="One prediction is a sum of parts"
      steps={steps}
      ariaLabel="Stacked bars for four houses. Each bar adds 1.5 times the area, 20 times the rooms and the bias 30. The predictions are 145, 210, 310 and 167.5 thousand euros."
      caption="Each colour is one term of the weighted sum. The weights are the same for every house."
    >
      {(s) => (
        <svg viewBox="0 0 760 300" className="mx-auto h-auto w-full max-w-4xl">
          <g fontSize={14} fontWeight={600} fill="currentColor">
            <text x={20} y={26} opacity={0.75}>
              area
            </text>
            <text x={90} y={26} opacity={0.75}>
              rooms
            </text>
            <text x={X0} y={26} opacity={0.75}>
              prediction, in thousand €
            </text>
          </g>
          {HOUSES.map((h, i) => {
            const shown = i === 0 ? Math.min(3, s) : s >= i + 3 ? 3 : 0;
            const now = i === 0 ? s >= 1 && s <= 3 : s === i + 3;
            const y = 42 + i * ROW;
            const starts = [0, PARTS[i][0], PARTS[i][0] + PARTS[i][1]];
            return (
              <g key={i}>
                <rect x={8} y={y} width={744} height={ROW - 10} rx={10} fill="currentColor" fillOpacity={now ? 0.08 : 0.025} />
                <text x={20} y={y + 30} fontSize={17} fontWeight={600} fill={CYAN}>
                  {h[0]}
                </text>
                <text x={90} y={y + 30} fontSize={17} fontWeight={600} fill={VIOLET}>
                  {h[1]}
                </text>
                <text x={150} y={y + 30} fontSize={14} fill="currentColor" opacity={0.6}>
                  house {i + 1}
                </text>
                {PARTS[i].map((v, k) => (
                  <g key={k} opacity={shown > k ? 1 : 0}>
                    <rect x={X0 + starts[k] * K} y={y + 7} width={v * K - 2} height={ROW - 24} rx={5} fill={COLORS[k]} fillOpacity={0.32} stroke={COLORS[k]} />
                    <text x={X0 + (starts[k] + v / 2) * K} y={y + 29} textAnchor="middle" fontSize={14} fontWeight={600} fill="currentColor">
                      {v}
                    </text>
                  </g>
                ))}
                <text x={X0 + PRICE[i] * K + 10} y={y + 30} fontSize={17} fontWeight={700} fill="currentColor" opacity={shown === 3 ? 1 : 0}>
                  {PRICE[i]}
                </text>
              </g>
            );
          })}
          {NAMES.map((n, k) => (
            <g key={n} transform={`translate(${X0 + k * 150} 282)`}>
              <rect width={14} height={14} y={-11} rx={3} fill={COLORS[k]} fillOpacity={0.5} stroke={COLORS[k]} />
              <text x={21} fontSize={14} fill="currentColor">
                {["1.5 × area", "20 × rooms", "bias 30"][k]}
              </text>
            </g>
          ))}
        </svg>
      )}
    </AnimatedDiagram>
  );
}
