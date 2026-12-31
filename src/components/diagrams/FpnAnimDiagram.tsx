"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, PINK, VIOLET } from "./palette";

// Four levels, finest at the bottom. Map sizes for an 800 x 800 image.
const L = [
  { k: 2, stride: 4, map: 200, w: 186, y: 252 },
  { k: 3, stride: 8, map: 100, w: 150, y: 186 },
  { k: 4, stride: 16, map: 50, w: 100, y: 120 },
  { k: 5, stride: 32, map: 25, w: 60, y: 54 },
];

const steps: AnimStep[] = [
  { label: <>Bottom-up: the backbone computes C2 first, a fine map with <b>sharp edges</b> but little idea of what things are.</> },
  { label: <>Each deeper map is half the size and <b>understands more</b>, but a small object shrinks to almost nothing.</> },
  { label: <>Top-down: start from the deepest map. A 1 × 1 convolution turns C5 into P5.</> },
  { label: <>Upsample P5 by 2 and <b>add</b> C4. P4 now has the meaning of the deep map and the detail of its own level.</> },
  { label: <>The same again for P3: upsample P4 by 2, then add C3.</> },
  { label: <>And for P2. The deep meaning has reached the finest map.</> },
  { label: <>Each level then looks for objects of its own size: <b>small ones on P2, large ones on P5</b>.</> },
];

export function FpnAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="A feature pyramid: meaning flows down to the fine maps"
      steps={steps}
      ariaLabel="The backbone computes maps C2 to C5, each half the size of the one before. The feature pyramid starts from C5, upsamples by 2 and adds the next finer map, giving P4, P3 and P2. Small objects are then detected on P2 and large ones on P5."
      caption="Map sizes are for an 800 × 800 image. The more violet a map, the more it knows about what is in the image."
    >
      {(s) => (
        <svg viewBox="0 0 760 300" className="mx-auto h-auto w-full max-w-4xl">
          <defs>
            <marker id="fpn-anim-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
            </marker>
          </defs>
          <g fontSize={14.5} fontWeight={700} fill="currentColor">
            <text x={198} y={20} textAnchor="middle">
              Backbone, bottom-up
            </text>
            <text x={470} y={20} textAnchor="middle" opacity={s >= 2 ? 1 : 0.2}>
              Pyramid, top-down
            </text>
            <text x={680} y={20} textAnchor="middle" opacity={s === 6 ? 1 : 0.2}>
              Finds
            </text>
          </g>
          {L.map((l, i) => {
            const cOn = i === 0 || s >= 1;
            const pAt = 5 - i; // P5 at step 2, P2 at step 5
            const pOn = s >= pAt;
            const slab = (cx: number, on: boolean, name: string, deep: number, now: boolean) => (
              <g opacity={on ? 1 : 0.12}>
                <path
                  d={`M${cx - l.w / 2 - 12} ${l.y + 15} L${cx + l.w / 2 - 12} ${l.y + 15} L${cx + l.w / 2 + 12} ${l.y - 15} L${cx - l.w / 2 + 12} ${l.y - 15} Z`}
                  fill={VIOLET}
                  fillOpacity={deep}
                  stroke={now ? AMBER : VIOLET}
                  strokeWidth={now ? 3.5 : 1.8}
                />
                <text x={cx} y={l.y + 6} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor">
                  {name}
                </text>
              </g>
            );
            return (
              <g key={l.k}>
                <text x={12} y={l.y - 1} fontSize={13} fill="currentColor" opacity={cOn ? 0.75 : 0.15}>
                  stride {l.stride}
                </text>
                <text x={12} y={l.y + 15} fontSize={12.5} fill="currentColor" opacity={cOn ? 0.55 : 0.12}>
                  {l.map} × {l.map}
                </text>
                {slab(198, cOn, `C${l.k}`, 0.08 + i * 0.15, s === 0 && i === 0)}
                {slab(470, pOn, `P${l.k}`, 0.53, s === pAt)}
                {i > 0 && <line x1={198} x2={198} y1={L[i - 1].y - 19} y2={l.y + 19} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#fpn-anim-arrow)" opacity={s >= 1 ? 0.8 : 0.1} />}
                <line x1={198 + l.w / 2 + 18} x2={470 - l.w / 2 - 20} y1={l.y} y2={l.y} stroke={CYAN} strokeWidth={2.5} strokeDasharray="6 4" opacity={pOn ? 1 : 0.1} />
                {i < 3 && (
                  <g opacity={pOn ? 1 : 0.1}>
                    <line x1={470} x2={470} y1={L[i + 1].y + 19} y2={l.y - 19} stroke="currentColor" strokeWidth={1.8} markerEnd="url(#fpn-anim-arrow)" />
                    <text x={481} y={(L[i + 1].y + l.y) / 2 + 5} fontSize={13} fontWeight={600} fill="currentColor">
                      ×2, then add
                    </text>
                  </g>
                )}
                <g opacity={s === 6 ? 1 : 0.1}>
                  <line x1={470 + l.w / 2 + 20} x2={626} y1={l.y} y2={l.y} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.5} markerEnd="url(#fpn-anim-arrow)" />
                  <rect x={680 - (8 + i * 9)} y={l.y - (5 + i * 5.5)} width={(8 + i * 9) * 2} height={(5 + i * 5.5) * 2} rx={3} fill={PINK} fillOpacity={0.3} stroke={PINK} strokeWidth={2} />
                </g>
              </g>
            );
          })}
        </svg>
      )}
    </AnimatedDiagram>
  );
}
