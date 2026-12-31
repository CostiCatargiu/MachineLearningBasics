"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "Ten tokens arrive as a table: 10 rows of 768 numbers. This is GPT-2 small." },
  { label: <>Three matrices of 768 × 768 make the queries, keys and values. Each result is cut into <b>12 heads</b> of 64 numbers.</> },
  { label: "Every head compares each token with every token: 12 tables of 10 × 10 weights. The upper half is empty, because of the causal mask." },
  { label: "The heads mix the values and are joined again: 12 · 64 = 768. A fourth matrix of 768 × 768 combines them." },
  { label: <>The result is <b>added</b> to the table that came in. Attention has 4 · 768² ≈ 2.36 million weights.</> },
  { label: "The MLP works on each row alone. It widens it to 3,072 numbers, applies a curved function and goes back to 768: 2 · 768 · 3,072 ≈ 4.72 million weights." },
  { label: "Added again: 10 rows of 768 numbers, the same shape as at the start. So blocks can be stacked." },
  { label: <>One block has about 7.1 million weights. Twelve of them, plus 39.4 million for the embeddings, make about <b>124 million</b>.</>, ms: 3500 },
];

const V = "#7c5cff";
const C = "#22d3ee";
const P = "#f472b6";
const A = "#fbbf24";
const G = "#34d399";

function Sheet({ x, y, w, h, color, label, sub, on, rows = 10 }: { x: number; y: number; w: number; h: number; color: string; label: string; sub: string; on: boolean; rows?: number }) {
  return (
    <g opacity={on ? 1 : 0.22}>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={2} />
      {Array.from({ length: rows - 1 }, (_, i) => (
        <line key={i} x1={x} x2={x + w} y1={y + ((i + 1) * h) / rows} y2={y + ((i + 1) * h) / rows} stroke={color} strokeOpacity={0.45} />
      ))}
      <text x={x + w / 2} y={y - 24} textAnchor="middle" fill="currentColor" fontWeight={700}>
        {label}
      </text>
      <text x={x + w / 2} y={y - 7} textAnchor="middle" fill="currentColor" opacity={0.75}>
        {sub}
      </text>
    </g>
  );
}

export function BlockShapesAnimDiagram() {
  return (
    <AnimatedDiagram title="One transformer block, by the shapes of its tables" steps={steps} phoneScroll ariaLabel="A table of 10 by 768 numbers goes through attention with 12 heads and through an MLP and comes out with the same shape">
      {(s) => {
        const arrow = (x: number, on: boolean) => <path d={`M${x} 170 h22 m-7 -6 l7 6 l-7 6`} fill="none" stroke="currentColor" strokeWidth={2} opacity={on ? 0.8 : 0.2} />;
        return (
          <svg viewBox="0 0 1000 300" className="mx-auto h-auto w-full" fontSize={14}>
            <Sheet x={20} y={110} w={96} h={120} color={A} label="tokens in" sub="10 × 768" on={s < 5 || s > 6} />
            {arrow(126, s >= 1)}
            <g opacity={s >= 1 && s <= 4 ? 1 : 0.22}>
              {[["Q", V], ["K", C], ["V", P]].map(([t, c], i) => (
                <g key={t}>
                  <rect x={160} y={84 + i * 58} width={96} height={46} rx={5} fill={c} fillOpacity={0.22} stroke={c} strokeWidth={2} />
                  {Array.from({ length: 11 }, (_, k) => (
                    <line key={k} x1={168 + k * 8} x2={168 + k * 8} y1={84 + i * 58} y2={130 + i * 58} stroke={c} strokeOpacity={0.5} />
                  ))}
                  <text x={208} y={113 + i * 58} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={17}>
                    {t}
                  </text>
                </g>
              ))}
              <text x={208} y={278} textAnchor="middle" fill="currentColor">
                12 heads × 64
              </text>
            </g>
            {arrow(266, s >= 2)}
            <g opacity={s >= 2 && s <= 4 ? 1 : 0.22}>
              <text x={352} y={66} textAnchor="middle" fill="currentColor" fontWeight={700}>
                weights
              </text>
              {[3, 2, 1, 0].map((k) => (
                <rect key={k} x={300 + k * 8} y={98 + k * -6} width={100} height={100} rx={4} fill={G} fillOpacity={k ? 0.12 : 0.1} stroke={G} strokeOpacity={k ? 0.5 : 1} strokeWidth={1.5} />
              ))}
              {Array.from({ length: 10 }, (_, r) => Array.from({ length: r + 1 }, (_, c) => <rect key={`${r}-${c}`} x={300 + c * 10} y={98 + r * 10} width={9} height={9} fill={G} fillOpacity={0.35 + ((r * 7 + c * 5) % 6) / 12} />))}
              <text x={352} y={222} textAnchor="middle" fill="currentColor">
                12 × (10 × 10)
              </text>
            </g>
            {arrow(440, s >= 3)}
            <Sheet x={476} y={110} w={96} h={120} color={V} label="joined" sub="10 × 768" on={s >= 3 && s <= 4} />
            <g opacity={s >= 4 ? 1 : 0.22}>
              <circle cx={602} cy={170} r={15} fill={A} fillOpacity={0.25} stroke={A} strokeWidth={2} />
              <path d="M594 170 h16 M602 162 v16" stroke="currentColor" strokeWidth={2.5} />
              <path d="M68 240 V286 H602 V190" fill="none" stroke={A} strokeWidth={2.5} strokeDasharray="7 5" />
            </g>
            <g opacity={s === 5 ? 1 : 0.22}>
              <path d="M640 130 L690 84 V256 L640 210 Z" fill={C} fillOpacity={0.22} stroke={C} strokeWidth={2} />
              <path d="M700 84 L750 130 V210 L700 256 Z" fill={C} fillOpacity={0.22} stroke={C} strokeWidth={2} />
              <text x={695} y={52} textAnchor="middle" fill="currentColor" fontWeight={700}>
                MLP
              </text>
              <text x={695} y={71} textAnchor="middle" fill="currentColor" opacity={0.8}>
                768 → 3,072 → 768
              </text>
            </g>
            <g opacity={s >= 6 ? 1 : 0.22}>
              <circle cx={786} cy={170} r={15} fill={A} fillOpacity={0.25} stroke={A} strokeWidth={2} />
              <path d="M778 170 h16 M786 162 v16" stroke="currentColor" strokeWidth={2.5} />
              <path d="M618 170 H626 V286 H786 V190" fill="none" stroke={A} strokeWidth={2.5} strokeDasharray="7 5" />
            </g>
            {arrow(810, s >= 6)}
            <Sheet x={846} y={110} w={96} h={120} color={A} label="tokens out" sub="10 × 768" on={s >= 6} />
            {s === 7 && (
              <text x={894} y={262} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={16}>
                × 12 blocks
              </text>
            )}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
