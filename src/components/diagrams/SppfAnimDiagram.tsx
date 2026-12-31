"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "The deepest map of the backbone: 20 × 20 cells for a 640-pixel picture. Take one cell. It found hardly any wheel itself: 0.1." },
  { label: "First pooling: the cell takes the largest value in the 5 × 5 cells around it. Is there a wheel nearby?" },
  { label: "The second pooling works on the result of the first. Now the largest value comes from 9 × 9 cells." },
  { label: "After the third pooling it comes from 13 × 13 cells: a large part of the picture." },
  { label: "All four versions are joined: the cell itself, near, wider, widest. A 1 × 1 convolution learns how to mix them." },
  { label: "The poolings have no weights. Three times 5 × 5 gives the same result as separate windows of 5, 9 and 13, but faster. That is the F in SPPF." },
];
const N = 20;
const K = 14.5;
const CX = 9;
const CY = 9;
const COLORS = ["#fbbf24", "#f472b6", "#7c5cff", "#22d3ee"];
/** Column, row and strength of the "wheel" values. */
const WHEELS = [[7, 10, 0.5], [12, 6, 0.7], [4, 4, 0.9], [15, 15, 0.6]];

export function SppfAnimDiagram() {
  return (
    <AnimatedDiagram title="SPPF: look near, wider and widest" steps={steps} phoneScroll ariaLabel="One cell of a 20 by 20 map collects the largest value from 5, 9 and 13 cells around it, and the four versions are joined.">
      {(s) => {
        const seen = Math.min(3, s);
        return (
          <svg viewBox="0 0 1000 330" className="mx-auto h-auto w-full" fontSize={15}>
            <g transform="translate(24 18)">
              <rect width={N * K} height={N * K} fill="currentColor" fillOpacity={0.05} stroke="currentColor" strokeOpacity={0.5} />
              {[3, 2, 1].map((r) =>
                seen >= r ? <rect key={r} x={(CX - 2 * r) * K} y={(CY - 2 * r) * K} width={(4 * r + 1) * K} height={(4 * r + 1) * K} fill={COLORS[r]} fillOpacity={0.24} stroke={COLORS[r]} strokeWidth={3} /> : null,
              )}
              {WHEELS.map(([x, y, v]) => (
                <g key={v} fill="currentColor">
                  <circle cx={(x + 0.5) * K} cy={(y + 0.5) * K} r={5.5} />
                  <text x={(x + 0.5) * K + 9} y={(y + 0.5) * K + 5} fontSize={14} fontWeight={700}>
                    {v}
                  </text>
                </g>
              ))}
              {Array.from({ length: N - 1 }, (_, i) => (
                <path key={i} d={`M${(i + 1) * K} 0 V${N * K} M0 ${(i + 1) * K} H${N * K}`} stroke="currentColor" strokeOpacity={0.12} />
              ))}
              <rect x={CX * K} y={CY * K} width={K} height={K} fill={COLORS[0]} stroke="currentColor" strokeWidth={1.5} />
            </g>
            <text x={336} y={52} fill="currentColor">
              ● how strongly a cell found a wheel; elsewhere 0.1
            </text>
            {["1 cell", "5 × 5 cells", "9 × 9 cells", "13 × 13 cells"].map((t, i) => (
              <g key={t} opacity={seen >= i ? 1 : 0.15} transform={`translate(${336 + i * 140} 86)`}>
                <rect width={124} height={86} rx={10} fill={COLORS[i]} fillOpacity={0.16} stroke={COLORS[i]} strokeWidth={s === i ? 4 : 2} />
                <text x={62} y={30} textAnchor="middle" fill="currentColor" fontWeight={700}>
                  {i === 0 ? "the map" : `max pool ${i}`}
                </text>
                <text x={62} y={52} textAnchor="middle" fill="currentColor">
                  {t}
                </text>
                <text x={62} y={73} textAnchor="middle" fill="currentColor" fontSize={14}>
                  {["value 0.1", "largest: 0.5", "largest: 0.7", "largest: 0.9"][i]}
                </text>
                {i > 0 && <path d="M-14 43 h12 m-7 -6 l7 6 l-7 6" fill="none" stroke="currentColor" strokeWidth={2} />}
              </g>
            ))}
            <g opacity={s >= 4 ? 1 : 0.12}>
              {[0, 1, 2, 3].map((i) => (
                <path key={i} d={`M${398 + i * 140} 174 V204`} stroke={COLORS[i]} strokeWidth={3} />
              ))}
              {[0, 1, 2, 3].map((i) => (
                <rect key={i} x={336 + i * 136} y={206} width={136} height={34} fill={COLORS[i]} fillOpacity={0.35} stroke={COLORS[i]} />
              ))}
              <text x={608} y={229} textAnchor="middle" fill="currentColor" fontWeight={700}>
                joined: 4 times as many maps
              </text>
              <path d="M608 242 v20 m-7 -7 l7 7 l7 -7" fill="none" stroke="currentColor" strokeWidth={2} />
              <rect x={508} y={266} width={200} height={42} rx={10} fill="#7c5cff" fillOpacity={0.2} stroke="#7c5cff" strokeWidth={s === 4 ? 4 : 2} />
              <text x={608} y={293} textAnchor="middle" fill="currentColor" fontWeight={700}>
                Conv 1 × 1 mixes them
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
