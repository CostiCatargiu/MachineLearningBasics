// The work of the Image lab, the same code in the Web Worker and (as a fallback) in the page:
// drawing the sample photos, one filter on an image, or a whole pipeline of steps.
import type { Img } from "../../demos/opencv/imgproc";
import { resize } from "../../demos/opencv/imgproc";
import { runStep } from "../../demos/opencv/pipeline";
import type { Params, StageResult, Step } from "../../demos/opencv/pipeline";
import { OP_BY_ID, noisyInput, runFilter } from "./filters";
import type { NoiseKind } from "./filters";
import { SAMPLES, sampleImage } from "./samples";
import type { SampleId } from "./samples";

/** A built-in sample (drawn where the job runs) or a photo of the user. */
export type Source = { sample: SampleId } | { img: Img };

export type FilterJob = { kind: "filter"; src: Source; op: string; params: Params; noise: NoiseKind; amount: number };
export type PipelineJob = { kind: "pipeline"; src: Source; steps: Step[] };
export type ThumbsJob = { kind: "thumbs"; width: number };
export type Job = FilterJob | PipelineJob | ThumbsJob;

export type FilterDone = { kind: "filter"; source: Img; input: Img; out: Img; info?: string; mark?: number; ms: number };
export type PipelineDone = { kind: "pipeline"; source: Img; stages: StageResult[]; ms: number };
export type ThumbsDone = { kind: "thumbs"; thumbs: { id: SampleId; img: Img }[]; ms: number };
export type Done = FilterDone | PipelineDone | ThumbsDone;

const resolve = (src: Source) => ("img" in src ? src.img : sampleImage(src.sample));

export function compute(job: Job): Done {
  const t = performance.now();
  if (job.kind === "thumbs") {
    const thumbs = SAMPLES.map((s) => {
      const img = sampleImage(s.id);
      return { id: s.id, img: resize(img, job.width / img.w, "area") };
    });
    return { kind: "thumbs", thumbs, ms: performance.now() - t };
  }
  const source = resolve(job.src);
  const t0 = performance.now();
  if (job.kind === "filter") {
    const input = noisyInput(source, job.noise, job.amount);
    const r = runFilter(OP_BY_ID[job.op], input, job.params);
    return { kind: "filter", source, input, out: r.out, info: r.info, mark: r.mark, ms: performance.now() - t0 };
  }
  const stages: StageResult[] = [];
  let cur = source;
  for (const s of job.steps) {
    const r = runStep(s, cur, source);
    stages.push(r);
    cur = r.next;
  }
  return { kind: "pipeline", source, stages, ms: performance.now() - t0 };
}
