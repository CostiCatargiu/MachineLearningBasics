"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const H = 28;
const CIN = 192;
const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

type Box = { title: string; out: string; reduce?: boolean };
const branches: { color: string; out: number; boxes: Box[] }[] = [
  { color: VIOLET, out: 64, boxes: [{ title: "1 × 1 conv", out: "64 channels" }] },
  { color: CYAN, out: 128, boxes: [{ title: "1 × 1 conv", out: "96 channels", reduce: true }, { title: "3 × 3 conv", out: "128 channels" }] },
  { color: PINK, out: 32, boxes: [{ title: "1 × 1 conv", out: "16 channels", reduce: true }, { title: "5 × 5 conv", out: "32 channels" }] },
  { color: AMBER, out: 32, boxes: [{ title: "3 × 3 max pool", out: "192 channels" }, { title: "1 × 1 conv", out: "32 channels" }] },
];
const COUT = branches.reduce((a, b) => a + b.out, 0);
const direct = H * H * 25 * CIN * 32;
const reduce = H * H * CIN * 16;
const after = H * H * 25 * 16 * 32;
const fmt = (v: number) => v.toLocaleString("en-US");

const steps: AnimStep[] = [
  { label: <>The input is a feature map of {H} × {H} with {CIN} channels. The module sends it into four branches side by side.</>, ms: 2400 },
  { label: <>Branch 1: a 1 × 1 convolution with 64 filters. It mixes the channels at each pixel and sees no neighbours.</> },
  { label: <>Branch 2: a 1 × 1 convolution first shrinks the {CIN} channels to 96, then a 3 × 3 convolution gives 128 channels.</> },
  { label: <>Branch 3: a 1 × 1 convolution shrinks to 16 channels, then a 5 × 5 convolution gives 32. This branch sees the largest patterns.</> },
  { label: <>Branch 4: 3 × 3 max pooling with stride 1 keeps the size, then a 1 × 1 convolution gives 32 channels.</> },
  { label: <>All branches keep the {H} × {H} size, so their outputs are stacked: 64 + 128 + 32 + 32 = {COUT} channels.</>, ms: 2600 },
  { label: <>Why the 1 × 1 reductions? A 5 × 5 convolution straight on the {CIN} channels would need {H}·{H}·25·{CIN}·32 = {fmt(direct)} multiplications.</>, ms: 3200 },
  {
    label: (
      <>
        With the reduction to 16 channels: {fmt(reduce)} + {fmt(after)} = {fmt(reduce + after)} multiplications, about {(direct / (reduce + after)).toFixed(1)} times fewer.
      </>
    ),
    ms: 3800,
  },
];

const ROW_Y = [26, 98, 170, 242];
const BH = 56;
const COL_X = [176, 322];
const BW = 126;
const CAT_X = 474;
const OUT_X = 600;

/** An Inception module: four parallel branches (1 × 1, 3 × 3, 5 × 5, pooling) whose outputs are stacked, and the saving from 1 × 1 reductions. */
export function InceptionAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Inside an Inception module"
      steps={steps}
      ariaLabel={`Animation of an Inception module on a ${H} by ${H} by ${CIN} input. Four branches run in parallel: a 1 by 1 convolution with 64 filters; a 1 by 1 reduction to 96 then a 3 by 3 convolution with 128; a 1 by 1 reduction to 16 then a 5 by 5 convolution with 32; 3 by 3 max pooling then a 1 by 1 convolution with 32. The outputs are stacked into ${COUT} channels. The 5 by 5 branch needs ${fmt(direct)} multiplications without the reduction and ${fmt(reduce + after)} with it.`}
      caption="The channel numbers are an example. The 1 × 1 convolutions in front of the larger kernels shrink the number of channels, and with it the cost."
    >
      {(s) => (
        <svg viewBox="0 0 740 340" className="mx-auto h-auto w-full min-w-[560px] max-w-4xl">
          <rect x={14} y={128} width={120} height={64} rx={8} fill={GREEN} fillOpacity={0.2} stroke={GREEN} strokeWidth={1.5} />
          <text x={74} y={154} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
            input
          </text>
          <text x={74} y={174} textAnchor="middle" fontSize={13} fill="currentColor">
            {`${H} × ${H} × ${CIN}`}
          </text>

          {branches.map((b, i) => {
            const on = s === i + 1 || s >= 5;
            const seen = s >= i + 1;
            const y = ROW_Y[i] + BH / 2;
            const highlight = (s === 6 || s === 7) && i === 2;
            return (
              <g key={i} opacity={seen ? 1 : 0.25}>
                <path d={`M134 160 C 152 160, 156 ${y}, ${COL_X[0]} ${y}`} fill="none" stroke={b.color} strokeWidth={on ? 2.5 : 1.5} />
                {b.boxes.map((bx, j) => (
                  <g key={j}>
                    <rect
                      x={COL_X[j]}
                      y={ROW_Y[i]}
                      width={BW}
                      height={BH}
                      rx={8}
                      fill={b.color}
                      fillOpacity={on || highlight ? 0.28 : 0.1}
                      stroke={b.color}
                      strokeWidth={highlight && bx.reduce ? 3 : 1.5}
                      strokeDasharray={bx.reduce ? "5 3" : undefined}
                    />
                    <text x={COL_X[j] + BW / 2} y={ROW_Y[i] + 23} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor">
                      {bx.title}
                    </text>
                    <text x={COL_X[j] + BW / 2} y={ROW_Y[i] + 42} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
                      {bx.out}
                    </text>
                  </g>
                ))}
                {b.boxes.length === 2 && <path d={`M${COL_X[0] + BW} ${y} H${COL_X[1]}`} stroke={b.color} strokeWidth={on ? 2.5 : 1.5} />}
                <path d={`M${COL_X[b.boxes.length - 1] + BW} ${y} H${CAT_X}`} stroke={b.color} strokeWidth={on ? 2.5 : 1.5} />
              </g>
            );
          })}

          <rect x={CAT_X} y={ROW_Y[0]} width={64} height={ROW_Y[3] + BH - ROW_Y[0]} rx={8} fill="currentColor" fillOpacity={s >= 5 ? 0.1 : 0.03} stroke="currentColor" strokeOpacity={0.5} />
          {["stack", "the", "channels"].map((w, i) => (
            <text key={w} x={CAT_X + 32} y={150 + i * 17} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">
              {w}
            </text>
          ))}
          <path d={`M${CAT_X + 64} 160 H${OUT_X}`} stroke="currentColor" strokeOpacity={0.5} />

          {(() => {
            let y0 = ROW_Y[0];
            const total = ROW_Y[3] + BH - ROW_Y[0];
            return branches.map((b, i) => {
              const h = (b.out / COUT) * total;
              const seg = (
                <g key={i} opacity={s >= 5 ? 1 : 0}>
                  <rect x={OUT_X} y={y0} width={40} height={h} fill={b.color} fillOpacity={0.45} stroke={b.color} />
                  <text x={OUT_X + 48} y={y0 + h / 2 + 4} fontSize={12} fill="currentColor">
                    {b.out}
                  </text>
                </g>
              );
              y0 += h;
              return seg;
            });
          })()}
          <text x={OUT_X + 30} y={ROW_Y[3] + BH + 20} textAnchor="middle" fontSize={13} fontWeight={600} fill="currentColor" opacity={s >= 5 ? 1 : 0}>
            {`${H} × ${H} × ${COUT}`}
          </text>

          <text x={370} y={330} textAnchor="middle" fontSize={13} fill="currentColor" opacity={s >= 6 ? 0.9 : 0}>
            {s >= 7 ? `5 × 5 branch: ${fmt(reduce + after)} multiplications with the reduction` : `5 × 5 branch: ${fmt(direct)} multiplications without the reduction`}
          </text>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
