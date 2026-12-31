"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { iou } from "../playground/live/postprocess";
import { COCO_CLASSES, PhotoBar, SIDE, SaveButton, classColor, label, usePhotoLook } from "./inside/XrayKit";
import { allBoxes, cellOf } from "./inside/cells";

const PX = 2;
type Stage = "all" | "score" | "nms";

/** From 3,549 answers to the final boxes: score threshold and non-maximum suppression on a real output. */
export function YoloFunnelDemo() {
  const p = usePhotoLook(true, "street-bus");
  const [stage, setStage] = useState<Stage>("all");
  const [minScore, setMinScore] = useState(0.3);
  const [maxIou, setMaxIou] = useState(0.45);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boxes = useMemo(() => (p.look ? allBoxes(p.look.out) : null), [p.look]);
  const passed = useMemo(() => (boxes ?? []).filter((b) => b.score >= minScore).sort((a, b) => b.score - a.score), [boxes, minScore]);
  const kept = useMemo(() => {
    const keep: typeof passed = [];
    for (const b of passed) if (!keep.some((k) => k.cls === b.cls && iou(k, b) > maxIou)) keep.push(b);
    return keep;
  }, [passed, maxIou]);
  const perLevel = (list: { index: number }[]) => [0, 1, 2].map((l) => list.filter((b) => cellOf(b.index).level === l).length);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !p.photo) return;
    ctx.drawImage(p.photo.canvas, 0, 0, SIDE * PX, SIDE * PX);
    if (!boxes) return;
    const rect = (b: (typeof boxes)[number]) => ctx.strokeRect(b.x1 * PX, b.y1 * PX, (b.x2 - b.x1) * PX, (b.y2 - b.y1) * PX);
    if (stage === "all") {
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      boxes.forEach(rect);
    }
    if (stage !== "nms") {
      ctx.lineWidth = 2.5;
      for (const b of stage === "all" ? [] : passed) {
        ctx.strokeStyle = classColor(b.cls);
        rect(b);
      }
    } else {
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      passed.filter((b) => !kept.includes(b)).forEach(rect);
      ctx.setLineDash([]);
      ctx.lineWidth = 5;
      for (const b of kept) {
        ctx.strokeStyle = classColor(b.cls);
        rect(b);
      }
      for (const b of [...kept].reverse()) label(ctx, `${COCO_CLASSES[b.cls]} ${b.score.toFixed(2)}`, b.x1 * PX - 2, b.y1 * PX, classColor(b.cls), 22);
    }
  }, [p.photo, boxes, passed, kept, stage]);

  const list = stage === "all" ? (boxes ?? []) : stage === "score" ? passed : kept;
  const levels = perLevel(list);
  return (
    <DemoFrame title="From 3,549 answers to a few boxes" subtitle="The network always gives the same number of answers, for a busy street and for an empty wall. Two simple steps pick the useful ones.">
      <div data-demo="yolo-funnel" data-ready={!!boxes} data-passed={passed.length} data-kept={kept.length} className="space-y-4">
        <PhotoBar state={p} />
        <div className="flex flex-wrap items-center gap-2">
          <Choice<Stage> label="Show" options={[["all", "1. All answers"], ["score", "2. Score high enough"], ["nms", "3. One box per object"]]} value={stage} onChange={setStage} />
          {boxes && <SaveButton canvas={() => canvas.current} name={`yolo-${stage}`} />}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <canvas ref={canvas} width={(p.photo?.w ?? SIDE) * PX} height={(p.photo?.h ?? SIDE) * PX} role="img" aria-label="The photo with the boxes of this step" className="mx-auto block h-auto max-h-[34rem] w-auto max-w-full rounded-xl border border-border" />
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Stat label="All answers">{boxes ? "3,549" : "–"}</Stat>
              <Stat label="Score high enough">{boxes ? passed.length : "–"}</Stat>
              <Stat label="Final boxes">{boxes ? kept.length : "–"}</Stat>
            </div>
            <Slider
              label="Lowest score"
              value={minScore}
              min={0.05}
              max={0.9}
              step={0.05}
              onChange={(v) => {
                setMinScore(v);
                if (stage === "all") setStage("score");
              }}
            />
            <Slider
              label="Largest overlap of two boxes of one class (IoU)"
              value={maxIou}
              min={0.1}
              max={0.95}
              step={0.05}
              onChange={(v) => {
                setMaxIou(v);
                setStage("nms");
              }}
            />
            {boxes ? (
              <>
                <div className="text-sm">
                  <p className="mb-1 font-semibold">Where do these {list.length.toLocaleString("en-US")} boxes come from?</p>
                  {["P3, small objects", "P4, medium objects", "P5, large objects"].map((name, l) => (
                    <div key={name} className="grid grid-cols-[9.5rem_minmax(0,1fr)_3rem] items-center gap-3">
                      <span>{name}</span>
                      <span className="h-3 overflow-hidden rounded bg-soft-strong">
                        <span className="block h-full rounded bg-accent-2" style={{ width: `${(100 * levels[l]) / Math.max(1, list.length)}%` }} />
                      </span>
                      <span className="text-right font-mono">{levels[l].toLocaleString("en-US")}</span>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-foreground/80">
                  {stage === "all"
                    ? "Each white rectangle is one answer. Most of them have a score close to 0: the network says itself that they mean nothing."
                    : stage === "score"
                      ? "Several neighbouring cells find the same object, so each object has a bundle of boxes."
                      : "The best box of each bundle stays. The dashed ones overlap a better box of the same class too much and are removed."}
                </p>
              </>
            ) : (
              <p className="text-sm text-foreground/80">Press Start the network to see its answers.</p>
            )}
            {stage !== "nms" && boxes && (
              <Button primary onClick={() => setStage(stage === "all" ? "score" : "nms")}>
                Next step
              </Button>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
