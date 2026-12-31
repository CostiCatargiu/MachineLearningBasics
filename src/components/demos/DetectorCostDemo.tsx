"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { ANCHORS, CPU, FIXED, MASK, PER_BOX, STEPS } from "./inside/costs";

const COLOR = { body: "#22d3ee", neck: "#60a5fa", first: "#fbbf24", second: "#a78bfa", mask: "#f472b6" };
const NAME = { body: "Backbone", neck: "Feature pyramid", first: "First answers for all places", second: "Second look at proposals", mask: "Masks" };
type Part = keyof typeof COLOR;

/** The work of real detectors at 800 × 800 pixels, part by part, for a chosen number of proposals. */
export function DetectorCostDemo() {
  const [step, setStep] = useState(7);
  const [masks, setMasks] = useState(0);
  const [unit, setUnit] = useState<"work" | "time">("work");
  const keep = STEPS[step];
  const rows: { id: string; name: string; parts: [Part, number][] }[] =
    unit === "work"
      ? [
          { id: "vgg", name: "Faster R-CNN, VGG-16 (2015)", parts: [["body", FIXED.vgg.body], ["first", FIXED.vgg.first], ["second", (keep * PER_BOX.vgg) / 1e3]] },
          { id: "fpn", name: "Faster R-CNN, ResNet-50 + FPN", parts: [["body", FIXED.fpn.body], ["neck", FIXED.fpn.neck], ["first", FIXED.fpn.first], ["second", (keep * PER_BOX.fpn) / 1e3], ["mask", (masks * MASK) / 1e3]] },
          { id: "retina", name: "RetinaNet, ResNet-50", parts: [["body", FIXED.retina.body], ["neck", FIXED.retina.neck], ["first", FIXED.retina.first]] },
          { id: "fcos", name: "FCOS, ResNet-50", parts: [["body", FIXED.fcos.body], ["neck", FIXED.fcos.neck], ["first", FIXED.fcos.first]] },
        ]
      : [
          { id: "fpn", name: "Faster R-CNN, ResNet-50 + FPN", parts: [["body", CPU.fpn.body], ["neck", CPU.fpn.neck], ["first", CPU.fpn.first], ["second", CPU.fpn.second[step]], ["mask", masks ? CPU.fpn.mask[masks === 10 ? 0 : 1] : 0]] },
          { id: "retina", name: "RetinaNet, ResNet-50", parts: [["body", CPU.retina.body], ["neck", CPU.retina.neck], ["first", CPU.retina.first]] },
          { id: "fcos", name: "FCOS, ResNet-50", parts: [["body", CPU.fcos.body], ["neck", CPU.fcos.neck], ["first", CPU.fcos.first]] },
        ];
  const sum = (p: [Part, number][]) => p.reduce((a, [, v]) => a + v, 0);
  const top = Math.max(...rows.map((r) => sum(r.parts)));
  const fpn = rows.find((r) => r.id === "fpn")!;
  const share = (100 * (fpn.parts.find(([p]) => p === "second")?.[1] ?? 0)) / sum(fpn.parts);
  const say = (v: number) => (unit === "work" ? `${v.toFixed(1)} G` : `${Math.round(v).toLocaleString("en-US")} ms`);

  return (
    <DemoFrame title="Where does the work go?" subtitle="Real detectors at 800 × 800 pixels, counted layer by layer. Only the violet and pink parts depend on the picture.">
      <div data-demo="detector-cost" data-ready="true" data-keep={keep} data-share={share.toFixed(1)} data-total={sum(fpn.parts).toFixed(1)} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Choice
            label="Show"
            options={[
              ["work", "Multiplications"],
              ["time", "Time on two CPU cores"],
            ]}
            value={unit}
            onChange={setUnit}
          />
          <Choice
            label="Masks for"
            options={[
              [0, "no object"],
              [10, "10 objects"],
              [100, "100 objects"],
            ]}
            value={masks}
            onChange={setMasks}
          />
        </div>
        <label className="block">
          <span className="mb-1 flex items-baseline justify-between text-sm">
            <span className="text-foreground/80">Proposals per picture</span>
            <span className="font-semibold tabular-nums">{keep.toLocaleString("en-US")}</span>
          </span>
          <input type="range" min={0} max={STEPS.length - 1} step={1} value={step} aria-valuetext={`${keep} proposals`} onChange={(e) => setStep(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
        </label>
        <div className="space-y-3 rounded-xl bg-inset p-4">
          {rows.map((r) => (
            <div key={r.id}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span>{r.name}</span>
                <span className="font-semibold tabular-nums">{say(sum(r.parts))}</span>
              </div>
              <div className="flex h-7 overflow-hidden rounded bg-soft">
                {r.parts.map(([p, v]) => (
                  <span key={p} title={`${NAME[p]}: ${say(v)}`} className="h-full transition-[width] duration-300" style={{ width: `${(100 * v) / top}%`, backgroundColor: COLOR[p] }} />
                ))}
              </div>
            </div>
          ))}
          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
            {(Object.keys(COLOR) as Part[]).map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: COLOR[p] }} />
                {NAME[p]}
              </span>
            ))}
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Stat label="Second look, share of the FPN model">{share.toFixed(share < 10 ? 1 : 0)} %</Stat>
          <Stat label="One proposal costs">{unit === "work" ? `${PER_BOX.fpn} M (VGG: ${PER_BOX.vgg} M)` : `${((CPU.fpn.second[STEPS.length - 1] - CPU.fpn.second[0]) / (STEPS[STEPS.length - 1] - STEPS[0])).toFixed(2)} ms`}</Stat>
          <Stat label="Places scored in the first step">{`${ANCHORS.fpn.toLocaleString("en-US")} boxes`}</Stat>
        </div>
        <p className="text-sm text-foreground/80">
          {unit === "work"
            ? "Counted in the torchvision models. With 1,000 proposals the sum is 134 G, the value torchvision publishes for this model. The VGG-16 bar follows the layers of the 2015 paper, at the same picture size."
            : "Measured by us in PyTorch on two processor cores: one picture at a time, the best of 14 rounds, without NMS. A graphics card changes the proportions, so read the shape, not the milliseconds."}
        </p>
      </div>
    </DemoFrame>
  );
}
