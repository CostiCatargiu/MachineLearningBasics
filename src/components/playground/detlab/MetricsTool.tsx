"use client";

import { useMemo } from "react";
import { Slider } from "../../demos/ui";
import type { Scene } from "./scenes";
import type { NmsSettings } from "./NmsTool";
import { makeCandidates, metrics } from "./detect";
import type { Metrics } from "./detect";
import { Guide, Verdict, f3 } from "./ui";
import { Tip } from "../Tip";

const COLORS = { upright: "#f472b6", oriented: "#22d3ee" };

export function MetricsTool({ scene, settings, onSettings }: { scene: Scene; settings: NmsSettings; onSettings: (s: NmsSettings) => void }) {
  const { scoreThr, iouThr } = settings;
  const setScoreThr = (v: number) => onSettings({ ...settings, scoreThr: v });
  const setIouThr = (v: number) => onSettings({ ...settings, iouThr: v });
  const cands = useMemo(() => makeCandidates(scene), [scene]);
  const up = useMemo(() => metrics(scene, cands, "upright", scoreThr, iouThr), [scene, cands, scoreThr, iouThr]);
  const ob = useMemo(() => metrics(scene, cands, "oriented", scoreThr, iouThr), [scene, cands, scoreThr, iouThr]);

  const better = ob.ap50 > up.ap50 + 0.005 ? "oriented" : up.ap50 > ob.ap50 + 0.005 ? "upright" : "same";

  return (
    <div className="flex flex-col gap-3" data-tool="metrics">
      <Guide
        question="How do you put a single grade on a detector? Precision, recall and AP50, for upright and oriented boxes side by side."
        lessons={["detection-metrics", "oriented-object-detection"]}
        steps={[
          {
            text: (
              <>
                <b>Precision</b>: of the boxes kept, how many are right. <b>Recall</b>: of the real objects, how many were found. Both go from 0 to 1.
              </>
            ),
          },
          {
            text: (
              <>
                Move the <b>score threshold</b>. Higher: fewer, surer boxes, so precision rises and recall falls. The dots on the curve follow it.
              </>
            ),
          },
          {
            text: (
              <>
                <b>AP50</b> is the area under the curve: one number for all thresholds, the usual grade in papers. Compare the two box types.
              </>
            ),
          },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <figure className="min-w-0 rounded-lg border border-border bg-inset p-3">
          <figcaption className="mb-1 text-xs text-foreground/70">Precision against recall, going down the list of boxes from the highest score (dot: your score threshold)</figcaption>
          <PrCurve curves={[up, ob]} scoreThr={scoreThr} />
          <div className="mt-1 flex flex-wrap gap-4 text-xs text-foreground/75">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5" style={{ background: COLORS.upright }} aria-hidden="true" /> upright boxes
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5" style={{ background: COLORS.oriented }} aria-hidden="true" /> oriented boxes
            </span>
          </div>
        </figure>
        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <Tip wrap className="block" text="Only boxes at least this confident are counted. Higher raises precision and lowers recall; the dots on the curve move with it.">
            <Slider label="Score threshold: keep boxes at least this confident" value={scoreThr} min={0.05} max={0.95} step={0.05} onChange={setScoreThr} />
          </Tip>
          <Verdict tone={better === "oriented" ? "warn" : "info"} title={`AP50: upright ${f3(up.ap50)}, oriented ${f3(ob.ap50)}.`}>
            {better === "oriented"
              ? `Oriented boxes score higher on this scene: upright NMS deleted real neighbours, so those objects can never be found, whatever the threshold.`
              : better === "upright"
                ? "Upright boxes score higher here: the objects are mostly upright, so rotating the boxes gains nothing."
                : "Both box types score the same here: the objects are far apart or upright."}
          </Verdict>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs" data-metrics-table>
              <caption className="sr-only">Metrics for upright and oriented boxes</caption>
              <thead className="bg-soft text-foreground/75">
                <tr>
                  <th className="px-2 py-1 font-medium">At your threshold</th>
                  <th className="px-2 py-1 font-medium">Upright</th>
                  <th className="px-2 py-1 font-medium">Oriented</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {(
                  [
                    ["Correct boxes", (x: Metrics) => String(x.tp)],
                    ["Wrong boxes", (x: Metrics) => String(x.fp)],
                    ["Missed objects", (x: Metrics) => String(x.missed)],
                    ["Precision", (x: Metrics) => f3(x.precision)],
                    ["Recall", (x: Metrics) => f3(x.recall)],
                    ["F1 (balance of both)", (x: Metrics) => f3(x.f1)],
                    ["AP50 (all thresholds)", (x: Metrics) => f3(x.ap50)],
                  ] as const
                ).map(([l, f]) => (
                  <tr key={l} className="border-t border-border">
                    <td className="px-2 py-1 font-sans">{l}</td>
                    <td className="px-2 py-1" data-up={l}>
                      {f(up)}
                    </td>
                    <td className="px-2 py-1" data-ob={l}>
                      {f(ob)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details className="group rounded-lg border border-border">
            <Tip text="Open the NMS IoU slider and the exact rule used to compute AP50.">
              <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium hover:bg-soft">
                <span className="mr-1 inline-block transition group-open:rotate-90">›</span> More settings and how AP50 is computed
              </summary>
            </Tip>
            <div className="flex flex-col gap-3 border-t border-border p-3">
              <Tip wrap className="block" text="Two boxes of the same class that overlap more than this count as one; NMS keeps the better one. Lower deletes more boxes, real neighbours too.">
                <Slider label="IoU threshold for NMS" value={iouThr} min={0.1} max={0.9} step={0.05} onChange={setIouThr} />
              </Tip>
              <p className="text-xs text-foreground/65">
                A box counts as correct at IoU 0.5 or more with a real object. AP50 is the all-point AP (the PASCAL VOC method since 2010): the area under the precision envelope. It uses every box kept by
                NMS, whatever the score threshold; precision, recall and F1 use only the boxes at or above it. This scene has {scene.objects.length} objects. The thresholds are shared with the NMS lab.
              </p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}

const W = 320;
const H = 200;
const PAD = { l: 34, r: 10, t: 8, b: 26 };
const sx = (r: number) => PAD.l + r * (W - PAD.l - PAD.r);
const sy = (p: number) => H - PAD.b - p * (H - PAD.t - PAD.b);

function PrCurve({ curves, scoreThr }: { curves: Metrics[]; scoreThr: number }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full text-foreground" role="img" aria-label="Precision against recall for upright and oriented boxes">
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={sx(0)} x2={sx(1)} y1={sy(v)} y2={sy(v)} stroke="currentColor" strokeOpacity={0.12} />
          <line x1={sx(v)} x2={sx(v)} y1={sy(0)} y2={sy(1)} stroke="currentColor" strokeOpacity={0.12} />
          <text x={PAD.l - 4} y={sy(v) + 3} fontSize={9} textAnchor="end" fill="currentColor" opacity={0.7}>
            {v}
          </text>
          <text x={sx(v)} y={H - PAD.b + 12} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>
            {v}
          </text>
        </g>
      ))}
      <text x={sx(0.5)} y={H - 3} fontSize={10} textAnchor="middle" fill="currentColor" opacity={0.8}>
        recall
      </text>
      <text x={9} y={sy(0.5)} fontSize={10} textAnchor="middle" fill="currentColor" opacity={0.8} transform={`rotate(-90 9 ${sy(0.5)})`}>
        precision
      </text>
      {curves.map((c) => {
        const color = COLORS[c.type];
        // a step curve: precision after each ranked detection, starting from recall 0
        let d = `M${sx(0)} ${sy(c.curve[0]?.p ?? 1)}`;
        for (const q of c.curve) d += ` H${sx(q.r).toFixed(1)} V${sy(q.p).toFixed(1)}`;
        const at = [...c.curve].reverse().find((q) => q.score >= scoreThr);
        return (
          <g key={c.type} data-curve={c.type}>
            <path d={d} fill="none" stroke={color} strokeWidth={c.type === "oriented" ? 2 : 2.5} strokeDasharray={c.type === "oriented" ? "5 3" : undefined} />
            {at && <circle cx={sx(at.r)} cy={sy(at.p)} r={4} fill={color} stroke="currentColor" strokeWidth={1} />}
          </g>
        );
      })}
    </svg>
  );
}
