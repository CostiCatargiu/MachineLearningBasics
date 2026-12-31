"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

type Box = { x: number; y: number; w: number; h: number };
type Gt = Box & { id: string; img: number };
type Pred = Box & { img: number; score: number; tagRight?: boolean };

const iou = (a: Box, b: Box) => {
  const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = ix * iy;
  return inter / (a.w * a.h + b.w * b.h - inter);
};

// The worked example of lesson 20: image 1 holds cars A and B, image 2 holds C, D and E.
const GT: Gt[] = [
  { id: "A", img: 0, x: 30, y: 60, w: 110, h: 70 },
  { id: "B", img: 0, x: 190, y: 80, w: 100, h: 60 },
  { id: "C", img: 1, x: 20, y: 60, w: 110, h: 70 },
  { id: "D", img: 1, x: 150, y: 40, w: 70, h: 50 },
  { id: "E", img: 1, x: 220, y: 100, w: 80, h: 55 },
];

// A copy of a ground-truth box, shifted along one axis so that its IoU with the original is r.
const shifted = (g: Gt, r: number, axis: "x" | "y", sign: 1 | -1, score: number): Pred => {
  const d = (sign * ((axis === "x" ? g.w : g.h) * (1 - r))) / (1 + r);
  return { img: g.img, x: axis === "x" ? g.x + d : g.x, y: axis === "y" ? g.y + d : g.y, w: g.w, h: g.h, score };
};

const PREDS: Pred[] = [
  { ...shifted(GT[0], 0.86, "x", 1, 0.95), tagRight: true },
  shifted(GT[2], 0.84, "y", 1, 0.9),
  shifted(GT[0], 0.69, "y", -1, 0.8),
  shifted(GT[3], 0.63, "x", 1, 0.7),
  { img: 0, x: 160, y: 10, w: 50, h: 34, score: 0.6 },
  shifted(GT[1], 0.38, "x", -1, 0.5),
  shifted(GT[4], 0.57, "y", 1, 0.4),
  { img: 1, x: 240, y: 8, w: 50, h: 28, score: 0.3 },
];
const THR = 0.5;

// The COCO-style matching rule, run once: each prediction takes the best still-free box of its image.
type Judged = { tp: boolean; gt: number; best: number; bestGt: number; taken: boolean };
const judged: Judged[] = [];
const matchedAt: number[] = GT.map(() => -1);
PREDS.forEach((p, k) => {
  let best = 0;
  let bestGt = -1;
  let free = 0;
  let freeGt = -1;
  GT.forEach((g, gi) => {
    if (g.img !== p.img) return;
    const v = iou(p, g);
    if (v > best) [best, bestGt] = [v, gi];
    if (matchedAt[gi] < 0 && v > free) [free, freeGt] = [v, gi];
  });
  const tp = freeGt >= 0 && free >= THR;
  if (tp) matchedAt[freeGt] = k;
  judged.push({ tp, gt: tp ? freeGt : -1, best, bestGt, taken: bestGt >= 0 && matchedAt[bestGt] >= 0 && matchedAt[bestGt] < k });
});
const nTp = judged.filter((j) => j.tp).length;
const missed = GT.filter((_, gi) => matchedAt[gi] < 0);

const f2 = (v: number) => v.toFixed(2);
const why = (j: Judged) => {
  if (j.tp) return `${GT[j.gt].id} is free and IoU ${f2(j.best)} ≥ ${THR}, so it is a true positive. ${GT[j.gt].id} is now matched.`;
  if (j.bestGt < 0) return "no car under it at all: a false positive.";
  if (j.taken) return `IoU ${f2(j.best)} with ${GT[j.bestGt].id}, but ${GT[j.bestGt].id} was already matched by rank ${matchedAt[j.bestGt] + 1}. A duplicate: false positive.`;
  return `IoU ${f2(j.best)} with ${GT[j.bestGt].id} is below ${THR}: a false positive.`;
};

const steps: AnimStep[] = [
  { label: `Two test images with ${GT.length} labelled cars (dashed). The ${PREDS.length} predicted car boxes are judged in score order, highest first.`, ms: 2600 },
  ...PREDS.map((p, k) => ({ label: `Rank ${k + 1}, score ${f2(p.score)}, image ${p.img + 1}: ${why(judged[k])}`, ms: 2600 })),
  {
    label: `Done: ${nTp} true positives, ${PREDS.length - nTp} false positives. Car ${missed.map((g) => g.id).join(", ")} was never matched: ${missed.length} false negative.`,
    ms: 3400,
  },
];

const VIOLET = "#7c5cff";
const GREEN = "#34d399";
const PINK = "#f472b6";
const PW = 320;
const PH = 180;
const PX = [10, 350];
const PY = 34;

/** Predictions of the worked example appear in score order and are matched to the ground-truth cars. */
export function MatchingAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Matching predictions to cars, in score order"
      steps={steps}
      ariaLabel={`Animation: two images with ${GT.length} labelled cars. ${PREDS.length} predicted boxes appear one at a time, from the highest score down. Each is a true positive if it overlaps a car that is still free with IoU at least ${THR}, otherwise a false positive. The result is ${nTp} true positives, ${PREDS.length - nTp} false positives and ${missed.length} missed car.`}
      caption="Green: a true positive and the car it claimed. Pink: a false positive, or a car that no prediction claimed."
    >
      {(s) => {
        const cur = s - 1;
        const done = s > PREDS.length;
        return (
          <svg viewBox="0 0 680 296" className="mx-auto h-auto w-full max-w-4xl">
            {[0, 1].map((img) => (
              <g key={`p${img}`}>
                <text x={PX[img]} y={PY - 10} fontSize={15} fontWeight={600} fill="currentColor">{`Image ${img + 1}`}</text>
                <rect x={PX[img]} y={PY} width={PW} height={PH} rx={6} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
              </g>
            ))}

            {GT.map((g, gi) => {
              const claimedBy = matchedAt[gi];
              const isClaimed = claimedBy >= 0 && claimedBy <= cur;
              const isMissed = done && claimedBy < 0;
              const color = isClaimed ? GREEN : isMissed ? PINK : "currentColor";
              return (
                <g key={g.id}>
                  <rect x={PX[g.img] + g.x} y={PY + g.y} width={g.w} height={g.h} fill={color} fillOpacity={isClaimed || isMissed ? 0.18 : 0} stroke={color} strokeOpacity={isClaimed || isMissed ? 1 : 0.6} strokeWidth={2} strokeDasharray="6 4" />
                  <text x={PX[g.img] + g.x + g.w / 2} y={PY + g.y + g.h - 10} textAnchor="middle" fontSize={16} fontWeight={700} fill="currentColor" opacity={0.75}>
                    {g.id}
                  </text>
                </g>
              );
            })}

            {PREDS.map((p, k) => {
              const shown = k <= cur || done;
              const now = k === cur;
              const color = now ? VIOLET : judged[k].tp ? GREEN : PINK;
              const tx = PX[p.img] + p.x + (p.tagRight ? p.w - 24 : 0);
              return (
                <g key={`d${k}`} opacity={shown ? 1 : 0}>
                  <rect x={PX[p.img] + p.x} y={PY + p.y} width={p.w} height={p.h} fill="none" stroke={color} strokeWidth={now ? 3.5 : 2.5} />
                  <rect x={tx} y={PY + p.y} width={24} height={16} fill={color} fillOpacity={0.35} stroke={color} />
                  <text x={tx + 12} y={PY + p.y + 13} textAnchor="middle" fontSize={12} fontWeight={700} fill="currentColor">
                    {k + 1}
                  </text>
                </g>
              );
            })}

            {PREDS.map((p, k) => {
              const x = 8 + k * 84;
              const judgedYet = k <= cur || done;
              const now = k === cur;
              const color = judged[k].tp ? GREEN : PINK;
              return (
                <g key={`c${k}`}>
                  <rect x={x} y={232} width={80} height={52} rx={6} fill={now ? VIOLET : judgedYet ? color : "currentColor"} fillOpacity={now ? 0.25 : judgedYet ? 0.16 : 0.04} stroke={now ? VIOLET : "currentColor"} strokeOpacity={now ? 1 : 0.25} strokeWidth={now ? 2 : 1} />
                  <text x={x + 40} y={252} textAnchor="middle" fontSize={14} fill="currentColor">{`#${k + 1}  ${f2(p.score)}`}</text>
                  <text x={x + 40} y={274} textAnchor="middle" fontSize={14} fontWeight={700} fill="currentColor" opacity={judgedYet ? 1 : 0}>
                    {judged[k].tp ? "TP" : "FP"}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
