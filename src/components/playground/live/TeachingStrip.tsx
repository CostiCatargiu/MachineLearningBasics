"use client";

import { asset } from "@/lib/site";
import Link from "next/link";
import type { ReactNode, RefObject } from "react";
import { lessonNumber } from "@/content/lessons";
import { gridsFor } from "./postprocess";

/** The loaded model: its name and weights, and the input side and number of predictions read from it. */
export type StripModel = { name: string; weights: number; input: number; positions: number };

export type StripNumbers = {
  /** Size of the picture before and after the resize to the input size. */
  w: number;
  h: number;
  rw: number;
  rh: number;
  modelMs: number;
  above: number;
  kept: number;
  scoreThr: number;
  iouThr: number;
};

const LESSONS: [string, string, string][] = [
  ["object-detection", "non-maximum-suppression", "Object detection: IoU and NMS"],
  ["one-stage-detectors", "yolo-a-grid-that-predicts-boxes", "One-stage detectors"],
  ["yolo-family", "three-ways-to-describe-a-box", "The YOLO family"],
  ["detection-metrics", "why-detection-needs-its-own-metric", "Detection metrics"],
];

const fmt = (n: number) => n.toLocaleString("en-US");

/** "What happens to your image": the five steps from the photo to the boxes, with the numbers of the last run. */
export function TeachingStrip({ model, nums, previewRef }: { model: StripModel; nums: StripNumbers | null; previewRef: RefObject<HTMLCanvasElement | null> }) {
  const { input, positions } = model;
  const cells = gridsFor(input)
    .map((g) => `${g} × ${g}`)
    .join(", ");
  const weights = `about ${model.weights < 1 ? model.weights.toFixed(1) : Math.round(model.weights)} million weights`;
  const steps: { title: string; body: string; extra?: ReactNode }[] = [
    {
      title: `Resize to ${input} and pad with grey`,
      body: nums
        ? `${fmt(nums.w)} × ${fmt(nums.h)} becomes ${nums.rw} × ${nums.rh}, keeping its shape. Grey (114) fills the rest of the ${input} × ${input} square.`
        : `The longer side becomes ${input} pixels, keeping the shape. Grey (114) fills the rest of the square.`,
      extra: <canvas ref={previewRef} width={input} height={input} className="mt-2 h-16 w-16 rounded border border-border bg-inset" aria-label="The picture the model sees" role="img" />,
    },
    {
      title: "Run the model",
      body: nums ? `${model.name}, ${weights}, took ${Math.round(nums.modelMs)} ms on your device.` : `${model.name} has ${weights} and runs on your device.`,
    },
    {
      title: `${fmt(positions)} predictions`,
      body: `One per cell of 3 grids (${cells}), for big, medium and small objects. Each has a box, an objectness and 80 class scores.`,
    },
    {
      title: "Keep the confident ones",
      body: nums ? `Score = objectness × best class score. ${fmt(nums.above)} of ${fmt(positions)} reach ${nums.scoreThr.toFixed(2)}.` : "Score = objectness × best class score. Most positions see only background and are dropped.",
    },
    {
      title: "Remove duplicates (NMS)",
      body: nums
        ? `Several cells see the same object. NMS keeps the best box of a class and drops boxes that overlap it above IoU ${nums.iouThr.toFixed(2)}: ${fmt(nums.above)} boxes become ${fmt(nums.kept)}.`
        : "Several cells see the same object. NMS keeps the best box of a class and drops the boxes that overlap it too much.",
    },
  ];

  return (
    <section aria-label="What happens to your image" className="rounded-xl border border-border bg-soft p-3 sm:p-4" data-live-strip>
      <h3 className="text-sm font-semibold">What happens to your image</h3>
      <ol className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.title} className="min-w-0 rounded-lg border border-border bg-panel/70 p-2.5 text-xs leading-snug">
            <span className="flex items-center gap-2 font-semibold text-foreground">
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/20 text-[11px] text-accent-2" aria-hidden>
                {i + 1}
              </span>
              {s.title}
            </span>
            <span className="mt-1 block text-foreground/75">{s.body}</span>
            {s.extra}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-foreground/75">
        YOLOX (Megvii, 2021) is an anchor-free YOLO: each cell predicts its box directly, with no anchor shapes to tune, and a decoupled head keeps the class scores and the box in separate
        branches. The three models offered here (nano, tiny and s) are released under the{" "}
        <a href={asset("/models/yolox/LICENSE")} className="text-accent-2 underline-offset-2 hover:underline">
          Apache 2.0 licence
        </a>
        .
      </p>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {LESSONS.map(([slug, anchor, label]) => (
          <Link key={slug} href={`/lessons/${slug}#${anchor}`} className="text-accent-2 underline-offset-2 hover:underline">
            Lesson {lessonNumber(slug)}, {label}
          </Link>
        ))}
      </p>
    </section>
  );
}
