"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// 100 parts seen by two labellers. Both: 2 defects. Only A: 3. Only B: 3. Neither: 92.
const BOTH = 2;
const ONLY = 3;
const PO = (BOTH + (100 - BOTH - 2 * ONLY)) / 100;
const PA = (BOTH + ONLY) / 100;
const PE = PA * PA + (1 - PA) * (1 - PA);
const KAPPA = (PO - PE) / (1 - PE);

const steps: AnimStep[] = [
  { label: <>Ana checks 100 parts and calls 5 of them defects.</> },
  { label: <>Bogdan checks the same 100 parts and also calls 5 of them defects, but not the same 5.</> },
  { label: <>They give the same answer on 94 of 100 parts. That looks excellent: observed agreement <b>{PO.toFixed(2)}</b>.</> },
  { label: <>But both say &quot;good&quot; 95% of the time. Two people who <b>guess</b> with those rates already agree on {(PE * 100).toFixed(1)}% of the parts.</> },
  { label: <>Kappa asks how much of the room above chance they used: {(PO - PE).toFixed(3)} out of {(1 - PE).toFixed(3)}, so κ = <b>{KAPPA.toFixed(2)}</b>.</> },
  { label: <>Of the 8 parts that anyone called a defect, they agree on only 2. The labelling guide needs work, even with 94% agreement.</> },
];

const D = 24;
const at = (i: number) => [30 + (i % 10) * D, 34 + Math.floor(i / 10) * D];
// Disputed and agreed defects, spread over the grid.
const A = new Set([13, 46, 27, 68, 82]);
const B = new Set([13, 46, 35, 71, 94]);
const X = (v: number) => 330 + v * 390;

export function KappaAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="94% agreement can still be poor"
      steps={steps}
      ariaLabel="100 parts judged by two labellers. Each calls 5 parts defects, but only 2 are the same. They agree on 94 percent of the parts, while chance alone gives 90.5 percent, so Cohen's kappa is 0.37."
      caption="Observed agreement 0.94, chance agreement 0.95² + 0.05² = 0.905."
    >
      {(s) => (
        <svg viewBox="0 0 760 284" className="mx-auto h-auto w-full max-w-4xl">
          {Array.from({ length: 100 }, (_, i) => {
            const [x, y] = at(i);
            const a = A.has(i);
            const b = B.has(i) && s >= 1;
            const any = a || b;
            return (
              <g key={i} opacity={s === 5 && !any ? 0.15 : 1}>
                <circle cx={x} cy={y} r={7} fill="currentColor" fillOpacity={any ? 0 : 0.16} />
                <path d={`M${x} ${y - 9} A9 9 0 0 0 ${x} ${y + 9} Z`} fill={PINK} opacity={a ? 1 : 0} />
                <path d={`M${x} ${y - 9} A9 9 0 0 1 ${x} ${y + 9} Z`} fill={CYAN} opacity={b ? 1 : 0} />
                <circle cx={x} cy={y} r={9} fill="none" stroke="currentColor" strokeOpacity={0.5} opacity={any ? 1 : 0} />
                <circle cx={x} cy={y} r={12.5} fill="none" stroke={GREEN} strokeWidth={3} opacity={s >= 5 && a && b ? 1 : 0} />
              </g>
            );
          })}
          <g fontSize={14.5} fill="currentColor">
            <path d="M336 26 A9 9 0 0 0 336 44 Z" fill={PINK} />
            <text x={348} y={40}>
              Ana says &quot;defect&quot; (5)
            </text>
            <g opacity={s >= 1 ? 1 : 0.15}>
              <path d="M536 26 A9 9 0 0 1 536 44 Z" fill={CYAN} />
              <text x={553} y={40}>
                Bogdan says &quot;defect&quot; (5)
              </text>
            </g>
          </g>
          <g fill="currentColor">
            <text x={330} y={92} fontSize={15} fontWeight={700} opacity={s >= 2 ? 1 : 0.15}>
              Agreement, from 0 to 1
            </text>
            <rect x={330} y={104} width={390} height={30} rx={6} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.25} />
            <rect x={330} y={104} width={390 * PO} height={30} rx={6} fill={GREEN} fillOpacity={0.35} stroke={GREEN} opacity={s >= 2 ? 1 : 0} />
            <rect x={330} y={104} width={390 * PE} height={30} rx={6} fill={AMBER} fillOpacity={0.55} stroke={AMBER} opacity={s >= 3 ? 1 : 0} />
            <text x={344} y={124} fontSize={14} fontWeight={600} opacity={s === 2 ? 1 : 0}>
              observed: {PO.toFixed(2)}
            </text>
            <text x={344} y={124} fontSize={14} fontWeight={600} opacity={s >= 3 ? 1 : 0}>
              chance alone: {PE.toFixed(3)}
            </text>
            {/* zoom on the room above chance */}
            <g opacity={s >= 4 ? 1 : 0}>
              <path d={`M${X(PE)} 136 L330 176 M${X(1)} 136 L720 176`} stroke={VIOLET} strokeWidth={1.5} strokeDasharray="5 4" fill="none" />
              <rect x={330} y={178} width={390} height={34} rx={6} fill={VIOLET} fillOpacity={0.1} stroke={VIOLET} strokeWidth={2} />
              <rect x={330} y={178} width={390 * KAPPA} height={34} rx={6} fill={VIOLET} fillOpacity={0.5} />
              <text x={344} y={200} fontSize={15} fontWeight={700}>
                κ = {KAPPA.toFixed(2)}
              </text>
              <text x={330} y={236} fontSize={14} opacity={0.8}>
                the room above chance, enlarged
              </text>
            </g>
          </g>
        </svg>
      )}
    </AnimatedDiagram>
  );
}
