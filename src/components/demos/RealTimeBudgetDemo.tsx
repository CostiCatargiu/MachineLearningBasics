"use client";

import { useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";

const RATES = [15, 30, 60];
// Example values, not measurements: a one-to-many head leaves about 5 boxes per object before NMS,
// and one IoU comparison costs about 0.4 microseconds.
const BOXES_PER_OBJECT = 5;
const US_PER_IOU = 0.4;

const STAGE_COLORS = { capture: "#a78bfa", model: "#22d3ee", nms: "#f472b6", logic: "#fbbf24" };

const PRESETS = [
  { label: "Small one-stage model on a GPU", capture: 3, model: 8, logic: 4 },
  { label: "Two-stage model on a GPU", capture: 3, model: 60, logic: 4 },
  { label: "Small model on an embedded board", capture: 5, model: 25, logic: 6 },
];

/** Which of the frames of one second get processed when frames that arrive while the detector is busy are dropped. */
function simulate(fps: number, frameMs: number, total: number, pipeline: boolean, maxStage: number) {
  const step = pipeline ? maxStage : total;
  const done: boolean[] = [];
  let free = 0;
  for (let i = 0; i < fps; i++) {
    const t = i * frameMs;
    if (t + 1e-9 >= free) {
      done.push(true);
      free = t + step;
    } else done.push(false);
  }
  return done;
}

export function RealTimeBudgetDemo() {
  const [fps, setFps] = useState(30);
  const [capture, setCapture] = useState(3);
  const [model, setModel] = useState(8);
  const [logic, setLogic] = useState(4);
  const [objects, setObjects] = useState(20);
  const [oneToOne, setOneToOne] = useState(false);
  const [pipeline, setPipeline] = useState(false);

  const budget = 1000 / fps;
  const boxes = oneToOne ? 0 : objects * BOXES_PER_OBJECT;
  const pairs = (boxes * (boxes - 1)) / 2;
  const nms = (pairs * US_PER_IOU) / 1000;
  const stages = [
    { id: "capture", label: "Capture and resize", ms: capture },
    { id: "model", label: "Model", ms: model },
    { id: "nms", label: oneToOne ? "NMS (not needed)" : "NMS", ms: nms },
    { id: "logic", label: "Tracking and logic", ms: logic },
  ] as const;
  const total = capture + model + nms + logic;
  const maxStage = Math.max(...stages.map((s) => s.ms));
  const limit = pipeline ? maxStage : total;
  const fits = limit <= budget + 1e-9;
  const done = simulate(fps, budget, total, pipeline, maxStage);
  const processed = done.filter(Boolean).length;
  const scale = Math.max(budget, total) * 1.08;

  return (
    <DemoFrame
      title="Does it fit in one frame?"
      subtitle="Choose the camera rate, then set how long each stage takes. The default times are example values, not measurements: time your own pipeline on your own hardware."
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-foreground/70">Camera:</span>
        {RATES.map((r) => (
          <Button key={r} primary={fps === r} onClick={() => setFps(r)}>
            {r} FPS
          </Button>
        ))}
        <span className="ml-1 font-mono text-sm" data-budget>
          budget = 1000 / {fps} = {budget.toFixed(1)} ms per frame
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.label}
            primary={p.capture === capture && p.model === model && p.logic === logic}
            onClick={() => {
              setCapture(p.capture);
              setModel(p.model);
              setLogic(p.logic);
            }}
          >
            Example: {p.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <div>
            <div className="relative h-12 overflow-hidden rounded-lg border border-border bg-foreground/5" role="img" aria-label={`Stacked stage times: ${total.toFixed(1)} ms in total against a budget of ${budget.toFixed(1)} ms`}>
              {(() => {
                let off = 0;
                return stages.map((s) => {
                  const left = (off / scale) * 100;
                  off += s.ms;
                  const width = (s.ms / scale) * 100;
                  return (
                    <div
                      key={s.id}
                      className="absolute inset-y-0 flex items-center justify-center overflow-hidden border-r border-background/60 text-[11px] font-semibold text-foreground transition-all"
                      style={{ left: `${left}%`, width: `${width}%`, background: `${STAGE_COLORS[s.id]}b0` }}
                      title={`${s.label}: ${s.ms.toFixed(1)} ms`}
                    >
                      {width > 9 ? `${s.ms.toFixed(1)}` : ""}
                    </div>
                  );
                });
              })()}
              <div className="absolute inset-y-0 border-l-2 border-dashed border-emerald-400" style={{ left: `${(budget / scale) * 100}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-xs text-foreground/60">
              <span>0 ms</span>
              <span>dashed line: one frame, {budget.toFixed(1)} ms</span>
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {stages.map((s) => (
                <li key={s.id} className="flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: STAGE_COLORS[s.id] }} />
                  {s.label}: <span className="font-mono">{s.ms.toFixed(1)} ms</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className={`rounded-xl border p-4 ${fits ? "border-emerald-400/50 bg-emerald-400/10" : "border-rose-400/50 bg-rose-400/10"}`}
            aria-live="polite"
            data-verdict={fits ? "fits" : "drops"}
          >
            <p className="text-lg font-semibold">{fits ? "Fits: every frame is processed" : "Drops frames"}</p>
            <p className="mt-1 text-sm text-foreground/85">
              Latency, from capture to decision: <b className="font-mono">{total.toFixed(1)} ms</b>.{" "}
              {pipeline
                ? `With the stages running in parallel on different frames, a new result comes out every ${maxStage.toFixed(1)} ms, the slowest stage.`
                : `One frame at a time, a new result comes out every ${total.toFixed(1)} ms.`}{" "}
              {fits
                ? `That is within the ${budget.toFixed(1)} ms between frames.`
                : `Of the ${fps} frames of each second, ${processed} are processed and ${fps - processed} are skipped.`}
            </p>
            <div className="mt-3 flex flex-wrap gap-[3px]" aria-label={`${processed} of ${fps} frames processed in one second`} role="img" data-frames>
              {done.map((d, i) => (
                <span key={i} className={`h-4 w-2.5 rounded-sm ${d ? "bg-emerald-400" : "border border-foreground/30"}`} />
              ))}
            </div>
            <p className="mt-1 text-xs text-foreground/60">One second of video: filled frames are processed, hollow ones are skipped.</p>
          </div>
        </div>

        <div className="space-y-4">
          <Slider label="Capture and resize (ms)" value={capture} min={0} max={20} step={0.5} onChange={setCapture} format={(v) => v.toFixed(1)} />
          <Slider label="Model forward pass (ms)" value={model} min={1} max={120} step={1} onChange={setModel} format={(v) => v.toFixed(0)} />
          <Slider label="Tracking and logic (ms)" value={logic} min={0} max={20} step={0.5} onChange={setLogic} format={(v) => v.toFixed(1)} />
          <Slider label="Objects in the scene" value={objects} min={0} max={100} step={1} onChange={(v) => setObjects(Math.round(v))} format={(v) => String(Math.round(v))} />
          <div className="flex flex-wrap gap-2">
            <Button primary={!oneToOne} onClick={() => setOneToOne(false)}>
              One-to-many head + NMS
            </Button>
            <Button primary={oneToOne} onClick={() => setOneToOne(true)}>
              One-to-one head, no NMS
            </Button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={pipeline} onChange={(e) => setPipeline(e.target.checked)} />
            Run the stages in parallel (a pipeline)
          </label>
          <p className="text-xs leading-relaxed text-foreground/70" data-nms>
            {oneToOne
              ? "A one-to-one head outputs one box per object, so a score threshold replaces NMS and its time does not depend on the scene."
              : `NMS, example model: ${objects} objects × ${BOXES_PER_OBJECT} boxes = ${boxes} boxes, at most ${boxes} × ${Math.max(boxes - 1, 0)} / 2 = ${pairs.toLocaleString("en-US")} IoUs × ${US_PER_IOU} µs = ${nms.toFixed(2)} ms. Double the objects and this grows about four times.`}
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
