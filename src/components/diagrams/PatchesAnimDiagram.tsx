"use client";

import { useId } from "react";
import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "A picture of 48 × 48 pixels. A transformer needs a list of tokens, not a grid." },
  { label: <>Cut it into squares of 16 × 16 pixels: <b>9 patches</b>.</> },
  { label: "Lay the patches in a row, from left to right and from top to bottom." },
  { label: "Each patch has 16 · 16 · 3 = 768 numbers. One learned matrix turns them into an embedding, as in a word table." },
  { label: <>Put one extra token in front, the <b>class token</b>. It has no picture; it will collect the answer.</> },
  { label: "Add a learned position to each token. Without it, the model could not tell the roof from the grass." },
  { label: "Ordinary transformer blocks follow. Every patch can look at every other patch from the first block on." },
  { label: <>Only the class token goes to the last layer, which gives one score per class: <b>house</b>.</>, ms: 3000 },
];

function Scene() {
  return (
    <g>
      <rect width={48} height={48} fill="#7dd3fc" />
      <rect y={34} width={48} height={14} fill="#4ade80" />
      <circle cx={40} cy={8} r={5} fill="#fde047" />
      <rect x={14} y={20} width={20} height={20} fill="#fdba74" />
      <path d="M10 21 L24 7 L38 21 Z" fill="#ef4444" />
      <rect x={21} y={29} width={7} height={11} fill="#7c2d12" />
    </g>
  );
}

export function PatchesAnimDiagram() {
  const id = useId();
  return (
    <AnimatedDiagram title="How a vision transformer reads a picture" steps={steps} phoneScroll ariaLabel="A picture is cut into nine patches, which become tokens, go through transformer blocks and give the answer house">
      {(s) => (
        <svg viewBox="0 0 1000 330" className="mx-auto h-auto w-full" fontSize={14}>
          <defs>
            {Array.from({ length: 9 }, (_, i) => (
              <clipPath key={i} id={`${id}-${i}`}>
                <rect x={(i % 3) * 16} y={Math.floor(i / 3) * 16} width={16} height={16} />
              </clipPath>
            ))}
          </defs>
          {Array.from({ length: 9 }, (_, i) => {
            const c = i % 3;
            const r = Math.floor(i / 3);
            const gap = s >= 1 ? 5 : 0;
            // the grid at the left, then the row at the top
            const x = s < 2 ? 380 + c * (80 + gap) : 130 + i * 92;
            const y = s < 2 ? 34 + r * (80 + gap) : 20;
            const k = s < 2 ? 5 : 4;
            return (
              <g key={i} style={{ transform: `translate(${x}px, ${y}px) scale(${k})`, transformBox: "view-box", transformOrigin: "0 0" }}>
                <g transform={`translate(${-c * 16} ${-r * 16})`} clipPath={`url(#${id}-${i})`}>
                  <Scene />
                </g>
              </g>
            );
          })}
          <g opacity={s >= 3 ? 1 : 0}>
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i}>
                <path d={`M${162 + i * 92} 90 v18 m-5 -6 l5 6 l5 -6`} fill="none" stroke="currentColor" strokeWidth={1.8} opacity={0.7} />
                <rect x={134 + i * 92} y={114} width={56} height={30} rx={7} fill="#7c5cff" fillOpacity={0.3} stroke="#7c5cff" strokeWidth={2} />
                <text x={162 + i * 92} y={134} textAnchor="middle" fill="currentColor" fontWeight={700}>
                  {i + 1}
                </text>
              </g>
            ))}
            <text x={960} y={134} fill="currentColor" fontSize={13}>
              768
            </text>
          </g>
          <g opacity={s >= 4 ? 1 : 0}>
            <rect x={42} y={114} width={56} height={30} rx={7} fill="#fbbf24" fillOpacity={0.35} stroke="#fbbf24" strokeWidth={2.5} />
            <text x={70} y={134} textAnchor="middle" fill="currentColor" fontWeight={700}>
              class
            </text>
          </g>
          <g opacity={s >= 5 ? 1 : 0}>
            {Array.from({ length: 10 }, (_, i) => (
              <g key={i}>
                <text x={70 + i * 92} y={163} textAnchor="middle" fill="currentColor" fontWeight={700}>
                  +
                </text>
                <rect x={48 + i * 92} y={170} width={44} height={22} rx={6} fill="#f472b6" fillOpacity={0.3} stroke="#f472b6" strokeWidth={1.5} />
                <text x={70 + i * 92} y={186} textAnchor="middle" fill="currentColor" fontSize={13}>
                  pos {i}
                </text>
              </g>
            ))}
          </g>
          <g opacity={s >= 6 ? 1 : 0}>
            {[2, 1, 0].map((i) => (
              <rect key={i} x={40 + i * 8} y={222 - i * 6} width={900} height={38} rx={10} fill="#22d3ee" fillOpacity={0.18} stroke="#22d3ee" strokeWidth={2} />
            ))}
            <text x={490} y={246} textAnchor="middle" fill="currentColor" fontWeight={700}>
              transformer blocks: every token looks at every token
            </text>
          </g>
          <g opacity={s >= 7 ? 1 : 0}>
            <path d="M70 262 v22 m-6 -7 l6 7 l6 -7" fill="none" stroke="#fbbf24" strokeWidth={3} />
            <rect x={36} y={288} width={150} height={34} rx={9} fill="#fbbf24" fillOpacity={0.3} stroke="#fbbf24" strokeWidth={2} />
            <text x={111} y={310} textAnchor="middle" fill="currentColor" fontWeight={700}>
              house: 0.97
            </text>
          </g>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
