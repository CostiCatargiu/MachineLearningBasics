"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// Example stage times (made up, typical orders of magnitude): capture and resize 4 ms, model 20 ms,
// NMS 3 ms, tracking and decision 2 ms. 30 FPS gives 33.3 ms, 60 FPS gives 16.7 ms.
type Stage = { key: string; name: string; ms: number; color: string };
const CAP = { key: "cap", name: "capture", color: "#a78bfa" };
const MODEL = { key: "model", name: "model", color: "#22d3ee" };
const NMS = { key: "nms", name: "NMS", color: "#f472b6" };
const TRACK = { key: "track", name: "track", color: "#fbbf24" };
const GREEN = "#34d399";
const RED = "#f87171";

type Scene = { fps: number; stages: Stage[]; shown: number };
const big = [{ ...CAP, ms: 4 }, { ...MODEL, ms: 20 }, { ...NMS, ms: 3 }, { ...TRACK, ms: 2 }];
const small = [{ ...CAP, ms: 4 }, { ...MODEL, ms: 8 }, { ...NMS, ms: 3 }, { ...TRACK, ms: 2 }];
const noNms = [{ ...CAP, ms: 4 }, { ...MODEL, ms: 8 }, { ...NMS, ms: 0 }, { ...TRACK, ms: 2 }];

const SCENES: Scene[] = [
  { fps: 30, stages: big, shown: 0 },
  { fps: 30, stages: big, shown: 1 },
  { fps: 30, stages: big, shown: 2 },
  { fps: 30, stages: big, shown: 3 },
  { fps: 30, stages: big, shown: 4 },
  { fps: 60, stages: big, shown: 4 },
  { fps: 60, stages: small, shown: 4 },
  { fps: 60, stages: noNms, shown: 4 },
];

const steps: AnimStep[] = [
  { label: "A 30 FPS camera sends a frame every 1000 / 30 = 33.3 ms. That box is the whole budget for one frame.", ms: 2800 },
  { label: "Capture, decode and resize the frame: 4 ms (example value). 29.3 ms left.", ms: 2200 },
  { label: "The model's forward pass: 20 ms. 24 ms used, 9.3 ms left.", ms: 2200 },
  { label: "NMS removes duplicate boxes: 3 ms. 27 ms used.", ms: 2200 },
  { label: "Tracking and the decision: 2 ms. Total 29 ms, 4.3 ms to spare: it fits at 30 FPS.", ms: 3000 },
  { label: "The same pipeline with a 60 FPS camera: the budget shrinks to 16.7 ms. 29 ms is 12.3 ms over; one frame at a time it handles 1000 / 29 = 34.5 frames per second, not 60.", ms: 3800 },
  { label: "A smaller model, 8 ms instead of 20: 4 + 8 + 3 + 2 = 17 ms. Still 0.3 ms over the budget.", ms: 3200 },
  { label: "An NMS-free head removes the 3 ms of NMS: 4 + 8 + 2 = 14 ms, 2.7 ms to spare. Now it fits at 60 FPS.", ms: 3600 },
];

const X0 = 20;
const S = 12; // SVG units per millisecond
const BAR_Y = 92;
const BAR_H = 40;

/** A frame budget filled stage by stage: fits at 30 FPS, overruns at 60 FPS, fits again with a smaller NMS-free model. */
export function FrameBudgetAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Filling one frame's time budget"
      size="md"
      steps={steps}
      ariaLabel="Animation with example stage times. At 30 FPS the budget is 33.3 ms: capture 4 ms, model 20 ms, NMS 3 ms and tracking 2 ms add up to 29 ms and fit. At 60 FPS the budget is 16.7 ms and 29 ms does not fit. A smaller model of 8 ms gives 17 ms, still 0.3 ms over. Removing NMS gives 14 ms, which fits."
      caption="Example stage times. Latency is the sum of every stage, not only the model's time from the paper."
    >
      {(s) => {
        const sc = SCENES[s];
        const budget = 1000 / sc.fps;
        const total = sc.stages.slice(0, sc.shown).reduce((a, g) => a + g.ms, 0);
        const done = sc.shown === 4;
        const fits = total <= budget;
        let off = 0;
        const parts = sc.stages.map((g, i) => {
          const p = { ...g, off, on: i < sc.shown };
          off += g.ms;
          return p;
        });
        const verdictColor = done ? (fits ? GREEN : RED) : "currentColor";
        return (
          <svg viewBox="0 0 450 222" className="mx-auto h-auto w-full max-w-[34rem]">
            <text x={X0} y={26} fill="currentColor" fontSize={16} fontWeight={700}>
              {`${sc.fps} FPS camera: budget 1000 / ${sc.fps} = ${budget.toFixed(1)} ms`}
            </text>
            {/* the budget box */}
            <rect
              x={X0}
              y={BAR_Y - 10}
              width={S}
              height={BAR_H + 20}
              rx={0}
              fill={GREEN}
              fillOpacity={0.1}
              stroke={GREEN}
              strokeWidth={0}
              style={{ transform: `scaleX(${r(budget)})` }}
            />
            <line x1={X0} y1={BAR_Y - 22} x2={X0} y2={BAR_Y + BAR_H + 16} stroke={GREEN} strokeWidth={2.5} style={{ transform: `translate(${r(budget * S)}px, 0px)` }} />
            <text x={X0 - 6} y={BAR_Y - 14} textAnchor="end" fill={GREEN} fontSize={13} fontWeight={700} style={{ transform: `translate(${r(budget * S)}px, 0px)` }}>
              {`${budget.toFixed(1)} ms`}
            </text>
            {/* the stages */}
            {parts.map((g) => (
              <g key={g.key} opacity={g.on && g.ms > 0 ? 1 : 0}>
                <rect
                  x={X0}
                  y={BAR_Y}
                  width={S}
                  height={BAR_H}
                  fill={g.color}
                  fillOpacity={0.55}
                  style={{ transform: `translate(${r(g.off * S)}px, 0px) scaleX(${g.ms})` }}
                />
                <text x={X0 + 4} y={BAR_Y + 25} fill="currentColor" fontSize={13} fontWeight={700} style={{ transform: `translate(${r(g.off * S)}px, 0px)` }}>
                  {g.ms >= 8 ? `${g.name} ${g.ms}` : `${g.ms}`}
                </text>
              </g>
            ))}
            {/* scale */}
            {[0, 10, 20, 30].map((t) => (
              <text key={t} x={X0 + t * S} y={BAR_Y + BAR_H + 34} textAnchor="middle" fill="currentColor" fontSize={12} opacity={0.6}>
                {`${t} ms`}
              </text>
            ))}
            <text x={X0} y={206} fill={verdictColor} fontSize={15} fontWeight={700}>
              {sc.shown === 0
                ? "No stage has run yet."
                : done
                  ? `${total} ms ${fits ? "≤" : ">"} ${budget.toFixed(1)} ms: ${fits ? `fits, ${(budget - total).toFixed(1)} ms spare` : `${(total - budget).toFixed(1)} ms over, frames dropped`}`
                  : `So far ${total} ms of ${budget.toFixed(1)} ms`}
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}

function r(v: number) {
  return Math.round(v * 100) / 100;
}
