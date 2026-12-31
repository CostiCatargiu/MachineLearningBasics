"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { rotatedIoU, ultralyticsCanonical, type RBox } from "@/lib/rotated";

const D = Math.PI / 180;
const RAW = [-60, -46, -44, 0, 45, 90, 134, 136, 150];
const box = (deg: number): RBox => ({ cx: 0, cy: 0, w: 40, h: 10, angle: deg * D });
const CANON = RAW.map((a) => Math.round(ultralyticsCanonical(box(a)).angle / D));
const JUMP = RAW.map((a, i) => i > 0 && Math.abs(CANON[i] - CANON[i - 1]) > 90);
const IOU = RAW.map((a, i) => (i > 0 ? rotatedIoU(box(RAW[i - 1]), box(a)) : 1));

// number lines from -90 to 180 degrees
const L0 = 300;
const L1 = 690;
const px = (deg: number) => Math.round(((deg + 90) / 270) * (L1 - L0) * 10) / 10;
const RAW_Y = 92;
const CAN_Y = 212;
const TICKS = [-90, -45, 0, 45, 90, 135, 180];
const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";
const RED = "#f87171";

const steps: AnimStep[] = RAW.map((a, i) => {
  const c = CANON[i];
  let label;
  if (i === 0) label = <>A 40 × 10 box at −60°. That is outside [−45°, 135°), so the canonical form adds 180°: {c}°, the same box.</>;
  else if (JUMP[i])
    label = (
      <>
        The box turns only {a - RAW[i - 1]}° (IoU {IOU[i].toFixed(4)} with the last step), but the canonical angle jumps from {CANON[i - 1]}° to {c}°.
      </>
    );
  else if (c === a) label = <>At {a}° the raw angle is inside [−45°, 135°), so the canonical angle is the same: {c}°.</>;
  else label = <>At {a}° the canonical angle is {c}°: {a}° minus 180°, the same box.</>;
  return { label, ms: JUMP[i] ? 3200 : 2000 };
});

export function AngleWrapAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="The canonical angle jumps at the seam"
      steps={steps}
      ariaLabel="A 40 by 10 box turns from minus 60 to 150 degrees. Its raw angle moves smoothly along a number line; its canonical angle in the range minus 45 to 135 degrees jumps by 178 degrees at minus 45 and at 135 degrees, although the box hardly changes."
    >
      {(s) => {
        const a = RAW[s];
        const c = CANON[s];
        const jump = JUMP[s];
        const pc = CANON[Math.max(0, s - 1)];
        const x1 = L0 + px(pc);
        const x2 = L0 + px(c);
        const mid = (x1 + x2) / 2;
        return (
          <svg viewBox="0 0 720 290" className="mx-auto h-auto w-full max-w-4xl" fill="none">
            {/* the box */}
            <line x1={20} y1={150} x2={250} y2={150} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="4 4" />
            <text x={222} y={142} fontSize={13} fill="currentColor" opacity={0.6}>
              +x
            </text>
            <g style={{ transform: `rotate(${a}deg)`, transformOrigin: "center" }}>
              <rect x={45} y={130} width={160} height={40} rx={3} fill={CYAN} fillOpacity={0.2} stroke={CYAN} strokeWidth={3} />
              <line x1={45} y1={150} x2={205} y2={150} stroke={VIOLET} strokeWidth={2.5} />
            </g>
            <circle cx={125} cy={150} r={4} fill="currentColor" />
            <text x={20} y={278} fontSize={15} fill="currentColor">
              raw angle {a}°, w = 40, h = 10
            </text>

            {/* raw line */}
            <text x={L0} y={40} fontSize={15} fontWeight={600} fill="currentColor">
              Raw angle: moves smoothly
            </text>
            <line x1={L0} y1={RAW_Y} x2={L1} y2={RAW_Y} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
            {/* canonical line */}
            <text x={L0} y={160} fontSize={15} fontWeight={600} fill="currentColor">
              Canonical angle, range [−45°, 135°)
            </text>
            <line x1={L0} y1={CAN_Y} x2={L1} y2={CAN_Y} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
            <rect x={L0 + px(-45)} y={CAN_Y - 5} width={px(135) - px(-45)} height={10} rx={5} fill={VIOLET} fillOpacity={0.25} />
            {TICKS.map((t) => (
              <g key={t}>
                {[RAW_Y, CAN_Y].map((y) => (
                  <line key={y} x1={L0 + px(t)} y1={y - 6} x2={L0 + px(t)} y2={y + 6} stroke="currentColor" strokeOpacity={0.5} />
                ))}
                {[RAW_Y, CAN_Y].map((y) => (
                  <text key={`t${y}`} x={L0 + px(t)} y={y + 24} fontSize={12} textAnchor="middle" fill="currentColor" opacity={0.7}>
                    {t}°
                  </text>
                ))}
              </g>
            ))}

            <g style={{ transform: `translate(${px(a)}px, 0px)` }}>
              <circle cx={L0} cy={RAW_Y} r={8} fill={CYAN} />
              <text x={L0} y={RAW_Y - 16} fontSize={14} fontWeight={600} textAnchor="middle" fill="currentColor">
                {a}°
              </text>
            </g>
            <g style={{ transform: `translate(${px(c)}px, 0px)` }}>
              <circle cx={L0} cy={CAN_Y} r={8} fill={jump ? RED : VIOLET} />
              <text x={L0} y={CAN_Y - 16} fontSize={14} fontWeight={600} textAnchor="middle" fill="currentColor">
                {c}°
              </text>
            </g>

            <g opacity={jump ? 1 : 0}>
              <path d={`M ${x1} ${CAN_Y + 34} Q ${mid} ${CAN_Y + 74} ${x2} ${CAN_Y + 34}`} stroke={RED} strokeWidth={2.5} strokeDasharray="6 4" />
              <circle cx={x1} cy={CAN_Y + 34} r={4} fill={RED} />
              <text x={mid} y={CAN_Y + 74} fontSize={14} fontWeight={600} textAnchor="middle" fill={RED}>
                jump of {Math.abs(c - pc)}°
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
