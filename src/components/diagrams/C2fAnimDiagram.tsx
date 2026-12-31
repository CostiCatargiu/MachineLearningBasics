"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "The first C2f block of YOLOv8n. It gets 32 maps of 160 × 160 cells and must give back 32 better ones." },
  { label: <>A convolution with a 1 × 1 window mixes the 32 maps. <b>1,088 weights.</b></> },
  { label: "Split: 16 maps go to the left, 16 to the right. The left half is done already." },
  { label: <>The right half goes through a residual block: two 3 × 3 convolutions and a short cut. <b>4,672 weights.</b></> },
  { label: "Join: both halves and the new result, 16 + 16 + 16 = 48 maps. Nothing is thrown away." },
  { label: <>A last 1 × 1 convolution mixes the 48 maps down to 32. <b>1,600 weights.</b></> },
  { label: "In total 7,360 weights. Two plain 3 × 3 convolutions on all 32 maps would need 18,560." },
  { label: "On the way back, the gradient can take the short roads around the residual block. Early layers keep learning, even in a deep network." },
];
const V = "#7c5cff";
const C = "#22d3ee";
const A = "#fbbf24";
const P = "#f472b6";

/** A stack of maps: n thin sheets. */
function Maps({ x, y, n, color, o, label }: { x: number; y: number; n: number; color: string; o: number; label: string }) {
  const sheets = Math.max(3, Math.round(n / 4));
  return (
    <g opacity={o}>
      {Array.from({ length: sheets }, (_, i) => (
        <rect key={i} x={x + i * 5} y={y + i * 3} width={52} height={52} rx={4} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.4} />
      ))}
      <text x={x + 26 + sheets * 2.5} y={y + 74 + sheets * 3} textAnchor="middle" fill="currentColor">
        {label}
      </text>
    </g>
  );
}

export function C2fAnimDiagram() {
  return (
    <AnimatedDiagram title="Inside a C2f block of YOLOv8n" steps={steps} phoneScroll ariaLabel="32 maps are mixed, split into two halves of 16, one half goes through a residual block, everything is joined to 48 maps and mixed down to 32.">
      {(s) => {
        const o = (from: number) => (s >= from ? 1 : 0.12);
        const arrow = (d: string, from: number) => <path d={d} fill="none" stroke="currentColor" strokeWidth={2} opacity={s >= from ? 0.8 : 0.12} />;
        const back = s === 7;
        return (
          <svg viewBox="0 0 1000 340" className="mx-auto h-auto w-full" fontSize={15}>
            <Maps x={14} y={118} n={32} color={C} o={1} label="32 maps" />
            {arrow("M112 158 h30 m-8 -6 l8 6 l-8 6", 1)}
            <g opacity={o(1)}>
              <rect x={150} y={126} width={92} height={64} rx={10} fill={V} fillOpacity={0.2} stroke={V} strokeWidth={s === 1 ? 4 : 2} />
              <text x={196} y={154} textAnchor="middle" fill="currentColor" fontWeight={700}>
                Conv 1 × 1
              </text>
              <text x={196} y={175} textAnchor="middle" fill="currentColor" fontSize={14}>
                1,088
              </text>
            </g>
            {arrow("M246 148 C276 148 276 76 304 76 m-8 -6 l8 6 l-8 6", 2)}
            {arrow("M246 168 C276 168 276 228 304 228 m-8 -6 l8 6 l-8 6", 2)}
            <Maps x={312} y={44} n={16} color={C} o={o(2)} label="16 stay as they are" />
            <Maps x={312} y={196} n={16} color={A} o={o(2)} label="16 are worked on" />
            {arrow("M396 230 h40 m-8 -6 l8 6 l-8 6", 3)}
            <g opacity={o(3)}>
              <rect x={444} y={176} width={226} height={104} rx={12} fill={P} fillOpacity={0.1} stroke={P} strokeWidth={s === 3 ? 4 : 2} />
              <rect x={460} y={208} width={78} height={42} rx={8} fill={V} fillOpacity={0.25} stroke={V} />
              <text x={499} y={234} textAnchor="middle" fill="currentColor" fontSize={14}>
                3 × 3
              </text>
              <rect x={556} y={208} width={62} height={42} rx={8} fill={V} fillOpacity={0.25} stroke={V} />
              <text x={587} y={234} textAnchor="middle" fill="currentColor" fontSize={14}>
                3 × 3
              </text>
              <circle cx={644} cy={229} r={13} fill="none" stroke="currentColor" strokeWidth={1.8} />
              <text x={644} y={235} textAnchor="middle" fill="currentColor" fontSize={18}>
                +
              </text>
              <path d="M446 229 H458 M538 229 H554 M618 229 H630 M452 229 V194 H644 V215" fill="none" stroke="currentColor" strokeWidth={1.6} />
              <text x={557} y={272} textAnchor="middle" fill="currentColor" fontSize={14}>
                residual block: 4,672
              </text>
            </g>
            {arrow("M396 82 C560 82 640 100 706 138 m-11 -1 l11 1 l-4 -10", 4)}
            {arrow("M396 214 C420 160 600 150 704 154 m-9 -7 l9 7 l-9 6", 4)}
            {arrow("M674 220 C690 210 692 190 706 174 m-11 3 l11 -3 l-1 11", 4)}
            <Maps x={714} y={106} n={48} color={C} o={o(4)} label="48 maps" />
            {arrow("M826 158 h22 m-8 -6 l8 6 l-8 6", 5)}
            <g opacity={o(5)}>
              <rect x={856} y={126} width={92} height={64} rx={10} fill={V} fillOpacity={0.2} stroke={V} strokeWidth={s === 5 ? 4 : 2} />
              <text x={902} y={154} textAnchor="middle" fill="currentColor" fontWeight={700}>
                Conv 1 × 1
              </text>
              <text x={902} y={175} textAnchor="middle" fill="currentColor" fontSize={14}>
                1,600
              </text>
              <text x={902} y={214} textAnchor="middle" fill="currentColor">
                32 maps out
              </text>
            </g>
            {back && (
              <g fill="none" stroke={P} strokeWidth={5} strokeDasharray="10 7">
                <path d="M856 142 H800 C640 60 480 58 396 66 M330 66 C290 70 280 140 244 142 H112" />
                <path d="M118 135 l-12 7 l12 7" strokeDasharray="none" />
              </g>
            )}
            {s >= 6 && (
              <text x={500} y={326} textAnchor="middle" fill="currentColor" fontWeight={700} fontSize={18}>
                {back ? "The gradient’s short road" : "1,088 + 4,672 + 1,600 = 7,360 weights"}
              </text>
            )}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
