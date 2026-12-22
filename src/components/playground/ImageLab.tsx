"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImgCanvas } from "../demos/opencv/ImgCanvas";
import type { Img } from "../demos/opencv/imgproc";
import { SAMPLES, loadPhoto } from "./imagelab/samples";
import type { SampleId } from "./imagelab/samples";
import { useLabWorker } from "./imagelab/useLabWorker";
import { FiltersMode } from "./imagelab/FiltersMode";
import type { FilterPreset, SourceInfo } from "./imagelab/FiltersMode";
import { PipelineMode } from "./imagelab/PipelineMode";
import { RECIPES } from "./imagelab/recipes";
import { Tip } from "./Tip";

type Mode = "filters" | "pipeline";

const SIZES: Record<SampleId, [number, number]> = {
  coins: [320, 240],
  document: [320, 240],
  street: [400, 300],
  portrait: [320, 360],
  fruit: [320, 200],
  stripes: [400, 300],
  night: [400, 300],
};

type Upload = { img: Img; name: string; n: number };

function makeSource(id: SampleId | "upload", upload: Upload | null): SourceInfo {
  if (id === "upload" && upload)
    return {
      key: `upload-${upload.n}`,
      src: { img: upload.img },
      file: "photo.png",
      about: `your photo (${upload.img.w} × ${upload.img.h} pixels)`,
      w: upload.img.w,
      h: upload.img.h,
    };
  const s = SAMPLES.find((x) => x.id === id) ?? SAMPLES[0];
  return { key: s.id, src: { sample: s.id }, file: s.file, about: s.about, w: SIZES[s.id][0], h: SIZES[s.id][1] };
}

/**
 * A starting point loaded by a mission: an operation on a sample photo (Filters) or a
 * recipe (Pipeline). n changes on every click, so the same idea can be loaded again.
 */
export type ImagePreset = { n: number; sample?: SampleId; filter?: Omit<FilterPreset, "n">; recipe?: string };

/**
 * The Image lab of the playground: classic image filters and OpenCV operations on sample photos or
 * your own photo, one at a time (Filters) or chained (Pipeline), with the matching Python code.
 */
export function ImageLab({ preset }: { preset?: ImagePreset | null } = {}) {
  const [mode, setMode] = useState<Mode>("filters");
  const [sample, setSample] = useState<SampleId | "upload">("street");
  const [upload, setUpload] = useState<Upload | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // the pipeline starts on the photo of its first recipe; picking a photo in the Filters mode resets it
  const [pipelineSample, setPipelineSample] = useState<SampleId | "upload" | null>(RECIPES[0].source);
  const [seenPreset, setSeenPreset] = useState<number | undefined>(undefined);
  if (preset && preset.n !== seenPreset) {
    setSeenPreset(preset.n);
    const recipe = preset.recipe ? RECIPES.find((r) => r.id === preset.recipe) : undefined;
    if (recipe) {
      setMode("pipeline");
      setPipelineSample(recipe.source);
    } else {
      setMode("filters");
      if (preset.sample) {
        setSample(preset.sample);
        setPipelineSample(null);
      }
    }
  }
  const filterPreset = preset?.filter ? { ...preset.filter, n: preset.n } : null;
  const recipePreset = preset?.recipe ? { n: preset.n, recipe: preset.recipe } : null;
  const fileRef = useRef<HTMLInputElement>(null);
  const { results, run } = useLabWorker();

  useEffect(() => {
    run("thumbs", "thumbs", { kind: "thumbs", width: 96 });
  }, [run]);
  const thumbs = results.thumbs?.done?.kind === "thumbs" ? results.thumbs.done.thumbs : null;

  const source = useMemo(() => makeSource(sample, upload), [sample, upload]);
  const pipeSourceId = pipelineSample ?? sample;
  const pipeSource = useMemo(() => makeSource(pipeSourceId, upload), [pipeSourceId, upload]);

  const pick = (id: SampleId | "upload") => {
    setSample(id);
    setPipelineSample(null);
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    loadPhoto(file, 640)
      .then((img) => {
        setUpload((u) => ({ img, name: file.name, n: (u?.n ?? 0) + 1 }));
        setUploadError(null);
        pick("upload");
      })
      .catch(() => setUploadError("Could not read that file. Try a JPEG or PNG photo."));
  };

  const current = mode === "pipeline" ? pipeSourceId : sample;

  return (
    <section data-demo="image-lab" aria-label="Image lab" className="not-prose min-w-0 rounded-2xl border border-border bg-panel/80 shadow-xl shadow-black/20">
      <div className="flex flex-col gap-2 border-b border-border px-3 py-2.5 sm:px-4">
        <h2 className="sr-only">Image lab</h2>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {/* mode tabs */}
          <div role="tablist" aria-label="Mode" className="flex gap-1">
            {(
              [
                ["filters", "Filters: one operation"],
                ["pipeline", "Pipeline: chain steps"],
              ] as const
            ).map(([m, label]) => (
              <Tip key={m} text={m === "filters" ? "Apply one operation to the photo and see the result next to the original." : "Chain several operations, one after the other, and see every step."}>
              <button
                type="button"
                role="tab"
                id={`imagelab-tab-${m}`}
                aria-selected={mode === m}
                aria-controls={`imagelab-panel-${m}`}
                data-mode-tab={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-2.5 py-1 text-sm font-medium transition ${
                  mode === m ? "bg-accent text-white" : "bg-soft text-foreground/80 hover:bg-soft-strong"
                }`}
              >
                {label}
              </button>
              </Tip>
            ))}
          </div>
          <p className="text-xs text-foreground/70">Computed in your browser. Your photo never leaves it.</p>
        </div>

        {/* image source bar */}
        <div role="group" aria-label="Image" className="flex gap-2 overflow-x-auto pb-1">
          {SAMPLES.map((s) => {
            const t = thumbs?.find((x) => x.id === s.id);
            return (
              <Tip key={s.id} text={s.about}>
              <button
                type="button"
                data-sample={s.id}
                aria-pressed={current === s.id}
                onClick={() => (mode === "pipeline" ? setPipelineSample(s.id) : pick(s.id))}
                className={`flex w-20 shrink-0 flex-col gap-1 rounded-lg border p-1 text-left text-xs transition ${
                  current === s.id ? "border-accent bg-accent/10" : "border-border bg-inset hover:bg-soft-strong"
                }`}
              >
                <span className="block aspect-[4/3] w-full overflow-hidden rounded bg-black">
                  {t ? <ImgCanvas img={t.img} label={`Sample: ${s.label}`} className="h-full object-cover" /> : null}
                </span>
                <span className="px-0.5">{s.label}</span>
              </button>
              </Tip>
            );
          })}
          {upload && (
            <Tip text="Use the photo you uploaded again. It stays in this browser.">
            <button
              type="button"
              data-sample="upload"
              aria-pressed={current === "upload"}
              onClick={() => (mode === "pipeline" ? setPipelineSample("upload") : pick("upload"))}
              className={`flex w-20 shrink-0 flex-col gap-1 rounded-lg border p-1 text-left text-xs transition ${
                current === "upload" ? "border-accent bg-accent/10" : "border-border bg-inset hover:bg-soft-strong"
              }`}
            >
              <span className="block aspect-[4/3] w-full overflow-hidden rounded bg-black">
                <ImgCanvas img={upload.img} label="Your photo" className="h-full object-cover" />
              </span>
              <span className="truncate px-0.5">Your photo</span>
            </button>
            </Tip>
          )}
          <Tip text="Pick a picture from your device. It is processed in the browser and never uploaded to a server.">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border p-1 text-center text-xs text-foreground/80 hover:bg-soft-strong"
          >
            <span aria-hidden="true" className="text-2xl leading-none">
              +
            </span>
            Upload your photo
          </button>
          </Tip>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            aria-label="Upload your photo"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        {uploadError ? (
          <p role="alert" className="text-xs text-pink-300">
            {uploadError}
          </p>
        ) : null}
      </div>

      <div className="p-3 sm:p-4">
        {mode === "filters" ? (
          <div role="tabpanel" id="imagelab-panel-filters" aria-labelledby="imagelab-tab-filters">
            <FiltersMode source={source} result={results.filter} run={run} preset={filterPreset} />
          </div>
        ) : (
          <div role="tabpanel" id="imagelab-panel-pipeline" aria-labelledby="imagelab-tab-pipeline">
            <PipelineMode source={pipeSource} result={results.pipeline} run={run} onRecipeSource={(id) => setPipelineSample(id)} preset={recipePreset} />
          </div>
        )}
      </div>
      <p className="border-t border-border px-3 py-2 text-xs text-foreground/70 sm:px-4">
        An uploaded photo is scaled down to at most 640 pixels on the long side and processed on your device.{" "}
        The browser version reimplements the OpenCV rules in TypeScript. Results can differ from OpenCV by a pixel or so at the borders and by 1 in a few values after rounding.
      </p>
    </section>
  );
}
