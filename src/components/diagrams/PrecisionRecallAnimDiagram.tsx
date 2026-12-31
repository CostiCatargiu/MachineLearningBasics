"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// The X-ray example of lesson 15: 100 patients, 20 of them sick.
const TP = 16;
const FP = 9;
const FN = 4;
const TN = 71;

const steps: AnimStep[] = [
  { label: "100 X-rays, one dot each. The 20 in the top band are sick, the 80 below are healthy." },
  { label: "The model flags 25 of them as pneumonia: everything inside the violet frame." },
  { label: <><b>Precision</b> looks only inside the violet frame. Of 25 flagged, 16 are sick: 16 / 25 = <b>0.64</b>.</> },
  { label: <><b>Recall</b> looks only at the top band. Of 20 sick patients, 16 were flagged: 16 / 20 = <b>0.80</b>.</> },
  { label: <><b>Specificity</b> looks only at the bottom band. Of 80 healthy patients, 71 were left alone: 71 / 80 = <b>0.89</b>.</> },
  { label: <>Precision and recall share the same 16 correct finds. They only <b>divide by a different group</b>.</> },
];

const R = 7.5;
const D = 21;
const LX = 34;
const RX = 138;
const SICK = 44;
const HEALTHY = 142;
type Kind = "tp" | "fp" | "fn" | "tn";
const dots: { x: number; y: number; k: Kind }[] = [
  ...Array.from({ length: TP }, (_, i) => ({ x: LX + (i % 4) * D, y: SICK + Math.floor(i / 4) * D, k: "tp" as const })),
  ...Array.from({ length: FN }, (_, i) => ({ x: RX + i * D, y: SICK, k: "fn" as const })),
  ...Array.from({ length: FP }, (_, i) => ({ x: LX + (i % 4) * D, y: HEALTHY + Math.floor(i / 4) * D, k: "fp" as const })),
  ...Array.from({ length: TN }, (_, i) => ({ x: RX + (i % 12) * D, y: HEALTHY + Math.floor(i / 12) * D, k: "tn" as const })),
];

const FOCUS: Record<number, Kind[]> = { 2: ["tp", "fp"], 3: ["tp", "fn"], 4: ["fp", "tn"], 5: ["tp", "fp", "fn"] };
const GOOD: Record<number, Kind> = { 2: "tp", 3: "tp", 4: "tn", 5: "tp" };

function Fraction({ x, y, on, name, top, bottom, value, color }: { x: number; y: number; on: boolean; name: string; top: string; bottom: string; value: string; color: string }) {
  return (
    <g opacity={on ? 1 : 0.13} fill="currentColor">
      <rect x={x} y={y} width={312} height={70} rx={12} fill={color} fillOpacity={0.12} stroke={color} strokeWidth={1.5} />
      <text x={x + 14} y={y + 41} fontSize={16} fontWeight={700}>
        {name}
      </text>
      <text x={x + 174} y={y + 28} textAnchor="middle" fontSize={14}>
        {top}
      </text>
      <line x1={x + 118} x2={x + 230} y1={y + 36} y2={y + 36} stroke="currentColor" />
      <text x={x + 174} y={y + 54} textAnchor="middle" fontSize={14}>
        {bottom}
      </text>
      <text x={x + 298} y={y + 42} textAnchor="end" fontSize={19} fontWeight={700}>
        {value}
      </text>
    </g>
  );
}

export function PrecisionRecallAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Precision and recall: same hits, different groups"
      steps={steps}
      ariaLabel="100 patients as dots. 25 are flagged and 20 are sick; 16 are both. Precision is 16 of the 25 flagged, 0.64. Recall is 16 of the 20 sick, 0.80. Specificity is 71 of the 80 healthy, 0.89."
      caption="Filled dots are the part that counts on top of the fraction. Every lit dot counts below it."
    >
      {(s) => {
        const focus = FOCUS[s];
        return (
          <svg viewBox="0 0 760 312" className="mx-auto h-auto w-full max-w-4xl">
            <g fontSize={14} fontWeight={600} fill="currentColor">
              <text x={RX + 108} y={SICK + 38} opacity={0.8}>
                20 sick
              </text>
              <text x={LX - 10} y={302} opacity={0.8}>
                80 healthy
              </text>
              <text x={LX - 10} y={20} fill={VIOLET} opacity={s >= 1 ? 1 : 0}>
                25 flagged
              </text>
            </g>
            <rect x={LX - 16} y={SICK - 15} width={372} height={D * 4 + 7} rx={10} fill={CYAN} fillOpacity={s === 3 ? 0.14 : 0.04} stroke={CYAN} strokeWidth={s === 3 ? 3 : 1.2} strokeOpacity={s === 3 || s === 5 ? 1 : 0.4} />
            <rect x={LX - 16} y={HEALTHY - 15} width={372} height={D * 6 + 9} rx={10} fill={GREEN} fillOpacity={s === 4 ? 0.14 : 0.03} stroke={GREEN} strokeWidth={s === 4 ? 3 : 1.2} strokeOpacity={s === 4 ? 1 : 0.35} />
            <rect x={LX - 20} y={SICK - 20} width={103} height={243} rx={12} fill={VIOLET} fillOpacity={s === 2 ? 0.2 : 0.07} stroke={VIOLET} strokeWidth={s === 2 || s === 1 ? 3.5 : 2} opacity={s >= 1 ? 1 : 0} />
            {dots.map((d, i) => {
              const sick = d.k === "tp" || d.k === "fn";
              const lit = !focus || focus.includes(d.k);
              const good = focus ? GOOD[s] === d.k : true;
              const c = sick ? PINK : AMBER;
              return <circle key={i} cx={d.x} cy={d.y} r={R} fill={c} fillOpacity={good ? 0.9 : 0.12} stroke={c} strokeWidth={2} opacity={lit ? 1 : 0.13} />;
            })}
            <Fraction x={436} y={32} on={s === 2 || s === 5} name="Precision" top="16 sick" bottom="25 flagged" value="0.64" color={VIOLET} />
            <Fraction x={436} y={118} on={s === 3 || s === 5} name="Recall" top="16 flagged" bottom="20 sick" value="0.80" color={CYAN} />
            <Fraction x={436} y={204} on={s === 4} name="Specificity" top="71 left alone" bottom="80 healthy" value="0.89" color={GREEN} />
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
