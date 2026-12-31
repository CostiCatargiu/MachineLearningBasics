"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { TOOLBOX } from "./inside/costs";
import type { ToolModel } from "./inside/costs";

const COLOR = { one: "#a3e635", two: "#a78bfa" };
const VIEWS = {
  same: { name: "Same backbone, same recipe", keep: (m: ToolModel) => m.group === "same", say: "Three models, one backbone (ResNet-50 with a feature pyramid) and the same 26 epochs of training. The two-stage model lies between the two one-stage models. The family does not decide here." },
  recipe: { name: "Same model, better recipe", keep: (m: ToolModel) => m.group === "same" || m.group === "v2", say: "Version 2 of Faster R-CNN and RetinaNet: longer training, stronger augmentation and changes to the layers. Both gain more than the 2.8 points that separate the three first versions." },
  all: { name: "All ten", keep: () => true, say: "Now backbones and picture sizes differ too. The cheapest one-stage and the cheapest two-stage model land close to each other, and so do the expensive ones." },
} as const;
type View = keyof typeof VIEWS;
const X_LOG = (g: number) => 62 + ((Math.log10(g) - Math.log10(0.4)) / (Math.log10(400) - Math.log10(0.4))) * 560;
const X_ZOOM = (g: number) => 62 + ((g - 100) / 200) * 560;

/** Published accuracy and work of ten detectors from one toolbox, so that the comparison is fair. */
export function SameToolboxDemo() {
  const [view, setView] = useState<View>("same");
  const [at, setAt] = useState("faster");
  const list = TOOLBOX.filter(VIEWS[view].keep);
  const now = list.find((m) => m.id === at) ?? list[0];
  const all = view === "all";
  const X = all ? X_LOG : X_ZOOM;
  const [lo, hi] = all ? [18, 50] : [34, 48];
  const Y = (ap: number) => 290 - ((ap - lo) / (hi - lo)) * 262;
  return (
    <DemoFrame title="Ten detectors from one toolbox" subtitle="Published values of torchvision: same code, same data (COCO val2017), same way of measuring. Click a point.">
      <div data-demo="same-toolbox" data-ready="true" data-count={list.length} data-model={now.name} className="space-y-4">
        <Choice<View> label="Compare" options={(Object.keys(VIEWS) as View[]).map((v) => [v, VIEWS[v].name])} value={view} onChange={setView} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="overflow-x-auto rounded-xl bg-inset p-2">
            <svg viewBox="0 0 640 340" className="h-auto w-full min-w-[32rem] sm:min-w-0" role="img" aria-label="Accuracy against work for each detector">
              {(all ? [20, 30, 40, 50] : [35, 40, 45]).map((v) => (
                <g key={v}>
                  <line x1={62} x2={630} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={0.18} />
                  <text x={52} y={Y(v) + 5} fontSize={15} textAnchor="end" fill="currentColor" opacity={0.75}>
                    {v}
                  </text>
                </g>
              ))}
              {(all ? [1, 10, 100] : [100, 150, 200, 250, 300]).map((v) => (
                <g key={v}>
                  <line x1={X(v)} x2={X(v)} y1={20} y2={292} stroke="currentColor" strokeOpacity={0.18} />
                  <text x={X(v)} y={312} fontSize={15} textAnchor={v === 300 ? "end" : "middle"} fill="currentColor" opacity={0.75}>
                    {v} G
                  </text>
                </g>
              ))}
              <text x={630} y={334} fontSize={14} textAnchor="end" fill="currentColor" opacity={0.75}>
                {all ? "multiplications per picture (each line: ten times more)" : "multiplications per picture"}
              </text>
              <text x={62} y={14} fontSize={14} fill="currentColor" opacity={0.75}>
                COCO AP, %
              </text>
              {view === "recipe" &&
                [["faster", "faster2"], ["retina", "retina2"]].map(([a, b]) => {
                  const p = TOOLBOX.find((m) => m.id === a)!;
                  const q = TOOLBOX.find((m) => m.id === b)!;
                  return <line key={a} x1={X(p.work)} y1={Y(p.ap)} x2={X(q.work)} y2={Y(q.ap)} stroke={COLOR[p.family]} strokeWidth={2} strokeDasharray="6 5" />;
                })}
              {list.map((m) => (
                <g key={m.id} role="button" tabIndex={0} aria-label={m.name} aria-pressed={m.id === now.id} className="cursor-pointer" onClick={() => setAt(m.id)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setAt(m.id))}>
                  <circle cx={X(m.work)} cy={Y(m.ap)} r={16} fill="transparent" />
                  {m.family === "two" ? <rect x={X(m.work) - 7} y={Y(m.ap) - 7} width={14} height={14} rx={2} fill={COLOR.two} /> : <circle cx={X(m.work)} cy={Y(m.ap)} r={7.5} fill={COLOR.one} />}
                  {!all && (
                    <text x={X(m.work) + (m.id === "faster" ? -12 : m.id === "faster2" ? -18 : 18)} textAnchor={m.id === "faster2" ? "end" : "start"} y={Y(m.ap) + (m.id === "faster" ? 32 : 5)} fontSize={15} fill="currentColor">
                      {m.short}
                    </text>
                  )}
                  {m.id === now.id && <circle cx={X(m.work)} cy={Y(m.ap)} r={14} fill="none" stroke="currentColor" strokeWidth={2.5} />}
                </g>
              ))}
            </svg>
            <p className="px-2 pt-1 text-sm text-foreground/75 sm:hidden">Swipe the picture sideways to see all of it.</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 px-2 pb-1 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: COLOR.one }} />
                One stage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: COLOR.two }} />
                Two stages
              </span>
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-lg font-semibold">{now.name}</p>
            <div className="grid grid-cols-2 gap-2">
              <Stat label="COCO AP">{now.ap.toFixed(1)} %</Stat>
              <Stat label="Work">{now.work < 10 ? now.work.toFixed(1) : Math.round(now.work)} G</Stat>
              <Stat label="Weights">{now.weights.toFixed(1)} M</Stat>
              <Stat label="Stages">{now.family === "two" ? "two" : "one"}</Stat>
            </div>
            <p className="text-sm text-foreground/85">{now.note}</p>
            <p className="rounded-lg border border-border bg-soft p-3 text-sm">{VIEWS[view].say}</p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
