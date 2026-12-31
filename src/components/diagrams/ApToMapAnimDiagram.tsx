"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { AMBER, CYAN, GREEN, PINK, VIOLET } from "./palette";

// The worked example of lesson 20: the IoU of each ranked box with the car it could claim (null: no free car there).
// Rank 3 is a duplicate on car A, already claimed by rank 1 at every threshold rank 1 passes.
const IOUS = [0.86, 0.84, null, 0.63, null, 0.38, 0.57, null];
const CARS = 5;
/** Average precision with the area under the non-increasing precision envelope. */
function ap(t: number) {
  let tp = 0;
  const pts = IOUS.map((v, i) => {
    if (v !== null && v >= t) tp++;
    return { r: tp / CARS, p: tp / (i + 1) };
  });
  let area = 0;
  let prev = 0;
  pts.forEach((q, i) => {
    if (q.r > prev) {
      area += (q.r - prev) * Math.max(...pts.slice(i).map((x) => x.p));
      prev = q.r;
    }
  });
  return area;
}
const T = Array.from({ length: 10 }, (_, i) => (50 + 5 * i) / 100);
const AP = T.map(ap);
const COCO = AP.reduce((a, b) => a + b, 0) / 10;
const f3 = (v: number) => v.toFixed(3);

const CLASSES = [
  { name: "car", ap: 0.66, c: CYAN },
  { name: "person", ap: 0.8, c: GREEN },
  { name: "bicycle", ap: 0.45, c: PINK },
];
const MAP = CLASSES.reduce((a, c) => a + c.ap, 0) / 3;

const steps: AnimStep[] = [
  { label: <>One AP per class, all at IoU 0.5: 0.66 for cars, 0.80 for people, 0.45 for bicycles.</> },
  { label: <><b>mAP</b> is their plain mean, {f3(MAP)}. Every class counts the same, however rare it is.</> },
  { label: <>Now one class, the car of the worked example, with stricter boxes. At IoU 0.50 its AP is {f3(AP[0])}. This is <b>AP50</b>.</> },
  { label: <>At 0.60 the box with IoU 0.57 stops counting, and AP falls to {f3(AP[2])}.</> },
  { label: <>From 0.65 to 0.80 only the two tightest boxes count. AP is {f3(AP[5])}, and the value at 0.75 is <b>AP75</b>.</> },
  { label: <>At 0.85 one box is left, and from 0.90 on none is tight enough.</> },
  { label: <>COCO&apos;s <b>AP</b> is the mean of the ten bars: {f3(COCO)}. It rewards boxes that are found <b>and</b> tight.</> },
];
const UPTO = [0, 0, 1, 3, 7, 10, 10];

const X = (i: number) => 64 + i * 64;
const Y = (v: number) => 236 - v * 190;

export function ApToMapAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Two averages: over classes, then over IoU thresholds"
      steps={steps}
      ariaLabel="First, the AP of three classes, 0.66, 0.80 and 0.45, averages to an mAP of 0.637. Then the AP of the car class at ten IoU thresholds falls from 0.664 at 0.50 to 0.4 at 0.75 and 0 at 0.90, and its mean, the COCO AP, is 0.368."
      caption="The car bars are computed from the eight ranked boxes of step 1."
    >
      {(s) => {
        const first = s <= 1;
        return (
          <svg viewBox="0 0 760 296" className="mx-auto h-auto w-full max-w-4xl">
            <line x1={48} x2={724} y1={236} y2={236} stroke="currentColor" strokeOpacity={0.5} />
            {[0, 0.5, 1].map((v) => (
              <g key={v}>
                <line x1={48} x2={724} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={0.1} />
                <text x={40} y={Y(v) + 5} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.6}>
                  {v}
                </text>
              </g>
            ))}
            <text x={48} y={26} fontSize={15} fontWeight={700} fill="currentColor">
              {first ? "AP per class, at IoU 0.5" : "AP of one class, at ten IoU thresholds"}
            </text>
            <g opacity={first ? 1 : 0}>
              {CLASSES.map((c, i) => (
                <g key={c.name}>
                  <rect x={130 + i * 190} y={Y(c.ap)} width={110} height={236 - Y(c.ap)} rx={6} fill={c.c} fillOpacity={0.32} stroke={c.c} strokeWidth={2} />
                  <text x={185 + i * 190} y={Y(c.ap) - 9} textAnchor="middle" fontSize={17} fontWeight={700} fill="currentColor">
                    {c.ap.toFixed(2)}
                  </text>
                  <text x={185 + i * 190} y={258} textAnchor="middle" fontSize={15} fill="currentColor">
                    {c.name}
                  </text>
                </g>
              ))}
              <g opacity={s === 1 ? 1 : 0}>
                <line x1={48} x2={724} y1={Y(MAP)} y2={Y(MAP)} stroke={VIOLET} strokeWidth={3} strokeDasharray="8 5" />
                <text x={716} y={Y(MAP) - 9} textAnchor="end" fontSize={16} fontWeight={700} fill={VIOLET}>
                  mAP {f3(MAP)}
                </text>
              </g>
            </g>
            <g opacity={first ? 0 : 1}>
              {AP.map((v, i) => {
                const named = i === 0 ? "AP50" : i === 5 ? "AP75" : "";
                return (
                  <g key={i} opacity={i < UPTO[s] ? 1 : 0.08}>
                    <rect x={X(i)} y={Y(v)} width={50} height={236 - Y(v)} rx={5} fill={named ? AMBER : CYAN} fillOpacity={0.35} stroke={named ? AMBER : CYAN} strokeWidth={2} />
                    <text x={X(i) + 25} y={Y(v) - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor">
                      {v.toFixed(2)}
                    </text>
                    <text x={X(i) + 25} y={256} textAnchor="middle" fontSize={14} fill="currentColor">
                      {T[i].toFixed(2)}
                    </text>
                    <text x={X(i) + 25} y={Y(v) - 26} textAnchor="middle" fontSize={14} fontWeight={700} fill={AMBER}>
                      {named}
                    </text>
                  </g>
                );
              })}
              <text x={386} y={282} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
                IoU a box needs to count as correct
              </text>
              <g opacity={s === 6 ? 1 : 0}>
                <line x1={48} x2={724} y1={Y(COCO)} y2={Y(COCO)} stroke={VIOLET} strokeWidth={3} strokeDasharray="8 5" />
                <text x={716} y={Y(COCO) - 9} textAnchor="end" fontSize={16} fontWeight={700} fill={VIOLET}>
                  COCO AP {f3(COCO)}
                </text>
              </g>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
