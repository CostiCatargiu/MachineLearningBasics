"use client";

import { useEffect, useMemo, useState } from "react";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { LAB_OP_ORDER, OPS, OP_ORDER, pipelineCode } from "../../demos/opencv/pipeline";
import type { Op, Step } from "../../demos/opencv/pipeline";
import type { Job } from "./compute";
import type { SourceInfo } from "./FiltersMode";
import type { SampleId } from "./samples";
import { RECIPES, buildSteps } from "./recipes";
import type { Recipe } from "./recipes";
import type { Result } from "./useLabWorker";
import { CodePanel, ParamControls, chip } from "./parts";
import { Tip } from "../Tip";

const ADD_ORDER: Op[] = [...OP_ORDER, ...LAB_OP_ORDER];

export function PipelineMode({
  source,
  result,
  run,
  onRecipeSource,
  preset,
}: {
  source: SourceInfo;
  result: Result | undefined;
  run: (channel: string, key: string, job: Job) => void;
  onRecipeSource: (id: SampleId) => void;
  /** Opens a recipe by id; a new n applies it again. */
  preset?: { n: number; recipe: string } | null;
}) {
  const [recipeId, setRecipeId] = useState<string | null>(RECIPES[0].id);
  const [steps, setSteps] = useState<Step[]>(() => buildSteps(RECIPES[0]));
  const [nextId, setNextId] = useState(RECIPES[0].steps.length + 1);
  const [selected, setSelected] = useState<number | null>(null);
  const [seenPreset, setSeenPreset] = useState<number | undefined>(undefined);
  const presetRecipe = preset ? RECIPES.find((r) => r.id === preset.recipe) : undefined;
  if (preset && presetRecipe && preset.n !== seenPreset) {
    setSeenPreset(preset.n);
    setRecipeId(presetRecipe.id);
    setSteps(buildSteps(presetRecipe));
    setNextId(presetRecipe.steps.length + 1);
    setSelected(null);
  }
  const recipe = RECIPES.find((r) => r.id === recipeId) ?? null;

  const key = JSON.stringify([source.key, steps]);
  const heavy = steps.some((s) => s.op === "bilateral" || (["erode", "dilate", "open", "close"].includes(s.op) && s.params.k * s.params.it > 9));
  useEffect(() => {
    const t = setTimeout(() => run("pipeline", key, { kind: "pipeline", src: source.src, steps }), heavy ? 100 : 0);
    return () => clearTimeout(t);
  }, [key, run, source.src, steps, heavy]);

  const done = result?.done?.kind === "pipeline" ? result.done : null;
  const ready = !!done && result?.key === key;
  // stages may belong to an older list of steps while the new result is computed
  const stages = done && done.stages.length === steps.length ? done.stages : null;

  const selIndex = selected === null ? steps.length - 1 : selected === -1 ? -1 : steps.findIndex((s) => s.id === selected);
  const shown = stages && selIndex >= 0 ? stages[selIndex].view : done?.source;
  const shownLabel =
    selIndex >= 0 && steps[selIndex] ? `After step ${selIndex + 1}: ${OPS[steps[selIndex].op].label}` : "The source image";
  const count = stages?.findLast((s) => s.count !== undefined)?.count;
  const rows = stages?.findLast((s) => s.rows)?.rows;
  const stem = source.file.replace(/\.\w+$/, "");
  const code = useMemo(
    () => pipelineCode(steps, source.file, { size: [source.w, source.h], save: `${stem}-result.png` }),
    [steps, source.file, source.w, source.h, stem],
  );

  const applyRecipe = (r: Recipe) => {
    setRecipeId(r.id);
    setSteps(buildSteps(r));
    setNextId(r.steps.length + 1);
    setSelected(null);
    onRecipeSource(r.source);
  };
  const edited = () => setRecipeId(null);
  const add = (op: Op) => {
    setSteps((s) => [...s, { id: nextId, op, params: { ...OPS[op].defaults } }]);
    setNextId((n) => n + 1);
    setSelected(null);
    edited();
  };
  const remove = (id: number) => {
    setSteps((s) => s.filter((x) => x.id !== id));
    if (selected === id) setSelected(null);
    edited();
  };
  const move = (i: number, d: -1 | 1) => {
    setSteps((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const next = s.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    edited();
  };
  const setParam = (id: number, k: string, v: number) => {
    setSteps((s) => s.map((x) => (x.id === id ? { ...x, params: { ...x.params, [k]: v } } : x)));
  };

  return (
    <div data-mode="pipeline" className="flex flex-col gap-5">
      {/* recipes */}
      <div>
        <h3 className="mb-2 text-sm font-semibold">Ready-made recipes</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {RECIPES.map((r) => (
            <Tip key={r.id} wrap className="flex min-w-0" text={`Replace the steps with this recipe: ${r.look}`}>
            <button
              type="button"
              data-recipe={r.id}
              aria-pressed={recipeId === r.id}
              onClick={() => applyRecipe(r)}
              className={`flex w-full min-w-0 flex-col gap-1 rounded-lg border p-2.5 text-left transition ${
                recipeId === r.id ? "border-accent bg-accent/10" : "border-border bg-inset hover:bg-soft-strong"
              }`}
            >
              <span className="text-sm font-semibold">{r.title}</span>
              <span className="text-xs text-foreground/70">{r.usedIn}</span>
            </button>
            </Tip>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        {/* steps */}
        <div className="flex min-w-0 flex-col gap-2" aria-label="Pipeline steps">
          <Tip text="Show the photo before any step, as the script reads it.">
          <button
            type="button"
            data-step="source"
            onClick={() => setSelected(-1)}
            className={`flex items-center gap-3 rounded-xl border p-2 text-left ${selIndex === -1 ? "border-accent bg-accent/10" : "border-border bg-inset"}`}
          >
            <span className="block w-20 shrink-0 overflow-hidden rounded-md border border-border bg-black">
              {done ? <ImgCanvas img={done.source} label="Source thumbnail" /> : <span className="block aspect-[4/3]" />}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block font-semibold">Source</span>
              <span className="block truncate font-mono text-xs text-foreground/65">cv2.imread(&quot;{source.file}&quot;)</span>
            </span>
          </button>
          </Tip>

          {steps.map((s, i) => {
            const info = OPS[s.op];
            const active = selIndex === i;
            return (
              <div key={s.id} data-step={s.op} className={`rounded-xl border p-2 ${active ? "border-accent bg-accent/10" : "border-border bg-inset"}`}>
                <div className="flex items-center gap-3">
                  <Tip text="Show the output of this step large, with its settings.">
                    <button
                      type="button"
                      onClick={() => setSelected(s.id)}
                      className="block w-20 shrink-0 overflow-hidden rounded-md border border-border bg-black"
                      aria-label={`Show step ${i + 1} large`}
                    >
                      {stages ? <ImgCanvas img={stages[i].view} label={`Output of step ${i + 1}`} /> : <span className="block aspect-[4/3]" />}
                    </button>
                  </Tip>
                  <Tip text={`${info.label}: ${info.note}. Click to see this step large and change its settings.`}>
                    <button type="button" onClick={() => setSelected(s.id)} className="min-w-0 flex-1 text-left text-sm">
                      <span className="block font-semibold">
                        {i + 1}. {info.label}
                      </span>
                      <span className="block text-xs text-foreground/65">{stages?.[i].info ?? info.note}</span>
                    </button>
                  </Tip>
                  <div className="flex shrink-0 flex-col gap-0.5 text-xs">
                    <Tip wrap text="Run this step one place earlier. The order changes the result.">
                      <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded px-1.5 hover:bg-soft-strong disabled:opacity-30" aria-label={`Move step ${i + 1} up`}>
                        ▲
                      </button>
                    </Tip>
                    <Tip wrap text="Run this step one place later. The order changes the result.">
                      <button
                        type="button"
                        onClick={() => move(i, 1)}
                        disabled={i === steps.length - 1}
                        className="rounded px-1.5 hover:bg-soft-strong disabled:opacity-30"
                        aria-label={`Move step ${i + 1} down`}
                      >
                        ▼
                      </button>
                    </Tip>
                  </div>
                  <Tip text="Delete this step from the pipeline. The steps after it now get the previous output.">
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      className="shrink-0 rounded px-1.5 text-lg leading-none text-foreground/65 hover:bg-soft-strong hover:text-foreground"
                      aria-label={`Remove step ${i + 1}`}
                    >
                      ×
                    </button>
                  </Tip>
                </div>
                {active && info.params.length > 0 && (
                  <div className="mt-2 px-1">
                    <ParamControls specs={info.params} params={s.params} onChange={(k, v) => setParam(s.id, k, v)} />
                  </div>
                )}
              </div>
            );
          })}

          <div className="rounded-xl border border-dashed border-border p-2">
            <p className="mb-1.5 text-xs text-foreground/65">Add a step at the end:</p>
            <div className="flex flex-wrap gap-1">
              {ADD_ORDER.map((op) => (
                <Tip key={op} text={`Add ${OPS[op].label} at the end: ${OPS[op].note}.`}>
                  <button type="button" data-add={op} onClick={() => add(op)} className={chip(false)}>
                    + {OPS[op].label}
                  </button>
                </Tip>
              ))}
            </div>
            {steps.length > 0 && (
              <Tip text="Empty the pipeline and start again from the photo.">
              <button
                type="button"
                onClick={() => {
                  setSteps([]);
                  setSelected(null);
                  edited();
                }}
                className="mt-2 text-xs text-foreground/70 underline underline-offset-2 hover:text-foreground"
              >
                Remove all steps
              </button>
              </Tip>
            )}
          </div>
          <p className="text-xs text-foreground/65">Click a step to see it large and to change its settings.</p>
        </div>

        {/* result */}
        <div className="flex min-w-0 flex-col gap-3">
          {recipe && (
            <div className="rounded-lg border border-border bg-inset p-3 text-sm">
              <p className="font-semibold">{recipe.title}</p>
              <p className="mt-1 text-foreground/80">
                <span className="text-foreground/65">Used in: </span>
                {recipe.usedIn}
              </p>
              <p className="mt-1 text-foreground/80">{recipe.look}</p>
            </div>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <p className="font-semibold">{shownLabel}</p>
            {count !== undefined && (
              <p data-count={count} className="rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-emerald-300">
                {count} object{count === 1 ? "" : "s"} found
              </p>
            )}
          </div>
          <div data-pipeline-output data-ready={ready ? "1" : "0"} data-ms={done ? done.ms.toFixed(1) : ""} className="relative overflow-hidden rounded-lg border border-border bg-black">
            {shown ? (
              <ImgCanvas img={shown} label={`${shownLabel}, from ${source.about}`} pixelated />
            ) : (
              <div className="grid aspect-[4/3] place-items-center text-sm text-white/70">Drawing the image…</div>
            )}
            {!ready && done && (
              <span className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs text-white" aria-live="polite">
                Working…
              </span>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-2 text-xs text-foreground/65">
            <span>
              {shown ? `${shown.w} × ${shown.h} pixels, ${shown.c === 1 ? "1 channel (gray)" : "3 channels (colour)"}.` : ""}
            </span>
            {done && <span className="font-mono">all steps in {Math.max(1, Math.round(done.ms))} ms</span>}
          </div>
          {rows && rows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs" data-measure-table>
                <caption className="sr-only">Measured objects</caption>
                <thead className="bg-soft text-foreground/75">
                  <tr>
                    <th className="px-2 py-1 font-medium">Object</th>
                    <th className="px-2 py-1 font-medium">Area (pixels)</th>
                    <th className="px-2 py-1 font-medium">Box width</th>
                    <th className="px-2 py-1 font-medium">Box height</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {rows.map((r) => (
                    <tr key={r.n} className="border-t border-border">
                      <td className="px-2 py-1">{r.n}</td>
                      <td className="px-2 py-1">{r.area}</td>
                      <td className="px-2 py-1">{r.w}</td>
                      <td className="px-2 py-1">{r.h}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <CodePanel
            code={code}
            title="The whole pipeline as a Python script (Google Colab, or pip install opencv-python matplotlib)"
            folded
            downloads={[
              ...(done ? [{ label: `Download ${source.file}`, img: done.source, name: source.file }] : []),
              ...(shown && selIndex >= 0 ? [{ label: "Download the result", img: shown, name: `${stem}-step${selIndex + 1}.png` }] : []),
            ]}
          />
          <p className="text-xs text-foreground/65">
            To run the script, download {source.file} into the same folder (or in Colab, upload it to the Files panel), or change the file name to one of your own photos.
          </p>
        </div>
      </div>
    </div>
  );
}
