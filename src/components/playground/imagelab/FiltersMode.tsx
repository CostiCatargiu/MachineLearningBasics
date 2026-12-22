"use client";

import { useEffect, useMemo, useState } from "react";
import { Slider } from "../../demos/ui";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import { KernelView } from "../../demos/vision/KernelView";
import type { Params } from "../../demos/opencv/pipeline";
import { CUSTOM_PRESETS, FILTER_OPS, GROUPS, OP_BY_ID, filterScript, isHeavy } from "./filters";
import type { NoiseKind } from "./filters";
import type { Job, Source } from "./compute";
import type { Result } from "./useLabWorker";
import { CodePanel, Histogram, LessonLink, ParamControls, SplitView, chip } from "./parts";
import { Tip } from "../Tip";

export type SourceInfo = { key: string; src: Source; file: string; about: string; w: number; h: number };

/** Opens an operation with given settings; a new n applies it again. */
export type FilterPreset = { n: number; op: string; params?: Params; noise?: NoiseKind; amount?: number };

type View = "side" | "split";

const fmtCell = (v: number) => String(Math.round(v * 1000) / 1000);
const DEFAULT_CUSTOM = ["0", "-1", "0", "-1", "5", "-1", "0", "-1", "0"];

export function FiltersMode({
  source,
  result,
  run,
  preset,
}: {
  source: SourceInfo;
  result: Result | undefined;
  run: (channel: string, key: string, job: Job) => void;
  preset?: FilterPreset | null;
}) {
  const [opId, setOpId] = useState("gaussian");
  const [paramsById, setParamsById] = useState<Record<string, Params>>({});
  const [customText, setCustomText] = useState<string[]>(DEFAULT_CUSTOM);
  const [noise, setNoise] = useState<NoiseKind>("none");
  const [amount, setAmount] = useState(20);
  const [view, setView] = useState<View>("side");
  const [find, setFind] = useState("");
  const [seenPreset, setSeenPreset] = useState<number | undefined>(undefined);
  if (preset && preset.n !== seenPreset && OP_BY_ID[preset.op]) {
    setSeenPreset(preset.n);
    setOpId(preset.op);
    setParamsById((m) => ({ ...m, [preset.op]: { ...OP_BY_ID[preset.op].defaults, ...preset.params } }));
    setNoise(preset.noise ?? "none");
    if (preset.amount !== undefined) setAmount(preset.amount);
    setFind("");
  }
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const found = (o: (typeof FILTER_OPS)[number]) => words.every((w) => `${o.label} ${o.about} ${o.group}`.toLowerCase().includes(w));

  const op = OP_BY_ID[opId];
  const params = useMemo(() => {
    const p: Params = { ...op.defaults, ...paramsById[opId] };
    if (opId === "custom") customText.forEach((t, i) => (p[`k${i}`] = parseFloat(t) || 0));
    return p;
  }, [op, opId, paramsById, customText]);

  const noiseOn = op.group !== "noise" && noise !== "none";
  const key = JSON.stringify([source.key, opId, params, noiseOn ? noise : "none", noiseOn ? amount : 0]);
  const heavy = isHeavy(op, params);

  useEffect(() => {
    const t = setTimeout(
      () =>
        run("filter", key, {
          kind: "filter",
          src: source.src,
          op: opId,
          params,
          noise: noiseOn ? noise : "none",
          amount: noiseOn ? amount : 0,
        }),
      heavy ? 100 : 0,
    );
    return () => clearTimeout(t);
  }, [key, run, source.src, opId, params, noiseOn, noise, amount, heavy]);

  const done = result?.done?.kind === "filter" ? result.done : null;
  const ready = !!done && result?.key === key;
  const setParam = (k: string, v: number) => setParamsById((m) => ({ ...m, [opId]: { ...op.defaults, ...m[opId], [k]: v } }));
  const reset = () => {
    setParamsById((m) => ({ ...m, [opId]: { ...op.defaults } }));
    if (opId === "custom") setCustomText(DEFAULT_CUSTOM);
  };

  const outLabel = `Output: ${op.label}${noiseOn ? " on the noisy input" : ""}, applied to ${source.about}`;
  const code = filterScript(op, params, source.file, { w: source.w, h: source.h }, done ? done.out.c === 1 : !!op.gray, noiseOn ? noise : "none", noiseOn ? amount : 0);
  const stem = source.file.replace(/\.\w+$/, "");
  const sameSize = !!done && done.out.w === done.input.w && done.out.h === done.input.h;
  const kernels = op.kernels?.(params) ?? [];

  return (
    <div data-mode="filters" className="grid gap-5 lg:grid-cols-[13.5rem_minmax(0,1fr)] xl:grid-cols-[13.5rem_minmax(0,1fr)_22rem]">
      {/* operation menu: a list on wide screens, a drop-down on narrow ones */}
      <nav aria-label="Operations" className="min-w-0">
        <label className="flex flex-col gap-1 text-sm lg:hidden">
          <span className="text-foreground/70">Operation</span>
          <Tip text="Choose the operation to apply to the photo. The settings and the code below follow your choice.">
          <select value={opId} onChange={(e) => setOpId(e.target.value)} className="rounded-md border border-border bg-soft px-2 py-1.5 text-sm" data-op-select>
            {GROUPS.map((g) => (
              <optgroup key={g.id} label={g.label}>
                {FILTER_OPS.filter((o) => o.group === g.id).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          </Tip>
        </label>
        <label className="mb-2 hidden lg:block">
          <span className="sr-only">Search the operations</span>
          <Tip text="Type a word, such as blur or edge, to shorten the list of operations.">
          <input
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={`Search ${FILTER_OPS.length} operations`}
            data-op-search
            className="w-full rounded-md border border-border bg-panel px-2 py-1 text-[13px] text-foreground placeholder:text-foreground/50 focus:border-accent focus:outline-none"
          />
          </Tip>
        </label>
        <div className="hidden max-h-[27rem] flex-col gap-1.5 overflow-y-auto pr-1 lg:flex">
          {GROUPS.filter((g) => FILTER_OPS.some((o) => o.group === g.id && found(o))).length === 0 && (
            <p className="text-xs text-foreground/60">No operation matches. Try another word.</p>
          )}
          {GROUPS.filter((g) => FILTER_OPS.some((o) => o.group === g.id && found(o))).map((g) => (
            <div key={g.id}>
              <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-wider text-foreground/60">{g.label}</p>
              <div className="flex flex-col">
                {FILTER_OPS.filter((o) => o.group === g.id && found(o)).map((o) => (
                  <Tip key={o.id} text={o.about}>
                  <button
                    type="button"
                    data-op={o.id}
                    aria-pressed={o.id === opId}
                    onClick={() => setOpId(o.id)}
                    className={`rounded-md px-2.5 py-0.5 text-left text-[13px] transition ${
                      o.id === opId ? "bg-accent text-white" : "text-foreground/80 hover:bg-soft-strong"
                    }`}
                  >
                    {o.label}
                  </button>
                  </Tip>
                ))}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* images */}
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2 text-sm">
          <div className="min-w-0 flex-1 basis-64">
            <h3 className="font-semibold">{op.label}</h3>
            <p className="mt-0.5 text-[13px] text-foreground/80" data-op-about>
              {op.about} <span className="text-foreground/65">Explained in <LessonLink slug={op.lesson} />.</span>
            </p>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="View">
            <Tip text="Show the input and the output as two pictures next to each other.">
              <button type="button" aria-pressed={view === "side"} onClick={() => setView("side")} className={chip(view === "side")}>
                Side by side
              </button>
            </Tip>
            <Tip text="Stack the output on the input with a line you drag, to compare the same spot.">
              <button type="button" aria-pressed={view === "split"} onClick={() => setView("split")} className={chip(view === "split")} data-view="split">
                Before and after
              </button>
            </Tip>
          </div>
        </div>
        <div data-filter-output data-ready={ready ? "1" : "0"} data-ms={done ? done.ms.toFixed(1) : ""} className="relative min-w-0">
          {!done ? (
            <div className="grid aspect-[4/3] place-items-center rounded-lg border border-border bg-inset text-sm text-foreground/60">Drawing the image…</div>
          ) : view === "split" && sameSize ? (
            <SplitView input={done.input} output={done.out} label={outLabel} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <figure className="min-w-0">
                <figcaption className="mb-1 text-xs text-foreground/65">Input{noiseOn ? " with test noise" : ""}</figcaption>
                <div className="overflow-hidden rounded-lg border border-border bg-black">
                  <ImgCanvas img={done.input} label={`Input: ${source.about}`} pixelated />
                </div>
              </figure>
              <figure className="min-w-0">
                <figcaption className="mb-1 flex justify-between gap-2 text-xs text-foreground/65">
                  <span>Output</span>
                  <span className="font-mono">
                    {done.out.w} × {done.out.h}
                    {done.out.c === 1 ? ", gray" : ""}
                  </span>
                </figcaption>
                <div className="overflow-hidden rounded-lg border border-border bg-black">
                  <ImgCanvas img={done.out} label={outLabel} pixelated />
                </div>
              </figure>
            </div>
          )}
          {view === "split" && done && !sameSize && (
            <p className="mt-1 text-xs text-foreground/65">This operation changes the image size, so the two images are shown side by side.</p>
          )}
          {!ready && done && (
            <span className="absolute right-2 top-8 rounded-md bg-panel/90 px-2 py-0.5 text-xs text-foreground/80" aria-live="polite">
              Working…
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground/70">
          <span aria-live="polite">{done?.info ?? ""}</span>
          {done && <span className="font-mono">computed in {Math.max(1, Math.round(done.ms))} ms</span>}
        </div>
        {done && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Histogram img={done.input} label="Histogram of the input (gray levels)" mark={done.mark} />
            <Histogram img={done.out} label="Histogram of the output" />
          </div>
        )}
      </div>

      {/* explanation, parameters, kernel, code */}
      <div className="flex min-w-0 flex-col gap-4 lg:col-span-2 xl:col-span-1">
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Settings</h3>
          {op.presets && (
            <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Colour presets">
              <span className="mr-1 text-sm text-foreground/80">Colour:</span>
              {op.presets.map((p) => (
                <Tip key={p.label} text={`Set the sliders to pick out ${p.label.toLowerCase()}. You can fine-tune them after.`}>
                  <button type="button" onClick={() => setParamsById((m) => ({ ...m, [opId]: { ...op.defaults, ...m[opId], ...p.params } }))} className={chip(false)}>
                    {p.label}
                  </button>
                </Tip>
              ))}
            </div>
          )}
          {opId === "custom" && (
            <CustomKernel
              text={customText}
              onChange={setCustomText}
              onPreset={(k) => setCustomText(k.map(fmtCell))}
            />
          )}
          <ParamControls specs={op.params} params={params} onChange={setParam} />
          {kernels.length > 0 && opId !== "custom" && (
            <div className="flex flex-wrap justify-center gap-3 rounded-lg bg-soft p-2">
              {kernels.map((k) => (
                <KernelView key={k.label} kernel={k.kernel} label={k.label} />
              ))}
            </div>
          )}
          {op.group !== "noise" && (
            <div className="rounded-lg border border-dashed border-border p-2">
              <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Test noise on the input">
                <span className="mr-1 text-sm text-foreground/80">Test noise on the input:</span>
                {(
                  [
                    ["none", "none"],
                    ["gaussian", "grainy"],
                    ["salt", "salt and pepper"],
                  ] as const
                ).map(([k, l]) => (
                  <Tip
                    key={k}
                    text={
                      k === "none"
                        ? "Use the photo as it is."
                        : k === "gaussian"
                          ? "Add fine random grain to the input, to see how the operation copes with it."
                          : "Turn random pixels pure black or white, to see which filters remove specks."
                    }
                  >
                    <button type="button" aria-pressed={noise === k} onClick={() => setNoise(k)} className={chip(noise === k)}>
                      {l}
                    </button>
                  </Tip>
                ))}
              </div>
              {noise !== "none" && (
                <Tip wrap className="mt-2 block" text={noise === "gaussian" ? "How strong the grain is. Higher moves each pixel further from its value." : "The share of pixels turned black or white. Higher adds more specks."}>
                  <Slider
                    label={noise === "gaussian" ? "Noise spread" : "Share of noisy pixels (%)"}
                    value={amount}
                    min={1}
                    max={noise === "gaussian" ? 60 : 30}
                    step={1}
                    onChange={setAmount}
                    format={(v) => String(v)}
                  />
                </Tip>
              )}
            </div>
          )}
          <div>
            <Tip text="Put every setting of this operation back to its starting value.">
              <button type="button" onClick={reset} className="text-xs text-foreground/70 underline underline-offset-2 hover:text-foreground">
                Reset the sliders
              </button>
            </Tip>
          </div>
        </div>
      </div>

      <div className="min-w-0 lg:col-span-2 xl:col-span-3">
        <CodePanel
          code={code}
          title="The same operation in Python with OpenCV (runs in Google Colab or with pip install opencv-python)"
          folded
          downloads={
            done
              ? [
                  { label: `Download ${source.file}`, img: done.source, name: source.file },
                  { label: "Download the output (PNG)", img: done.out, name: `${stem}-${opId}.png` },
                ]
              : []
          }
        />
      </div>
    </div>
  );
}

function CustomKernel({ text, onChange, onPreset }: { text: string[]; onChange: (t: string[]) => void; onPreset: (k: number[]) => void }) {
  const sum = text.reduce((s, t) => s + (parseFloat(t) || 0), 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1 text-xs" role="group" aria-label="Kernel presets">
        <span className="mr-1 text-sm text-foreground/80">Start from:</span>
        {CUSTOM_PRESETS.map((p) => (
          <Tip key={p.label} text={`Fill the 9 weights with the ${p.label.toLowerCase()} kernel, then change any of them.`}>
            <button type="button" onClick={() => onPreset(p.k)} className={chip(false)} data-preset={p.label}>
              {p.label}
            </button>
          </Tip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-soft p-1" role="group" aria-label="Your 3 by 3 kernel">
          {text.map((v, i) => (
            <Tip key={i} text="A weight of your kernel. Each output pixel is the sum of the 9 neighbours times these weights; a negative weight subtracts.">
            <input
              value={v}
              inputMode="decimal"
              aria-label={`Kernel row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}`}
              onChange={(e) => {
                const next = text.slice();
                next[i] = e.target.value;
                onChange(next);
              }}
              className="h-9 w-16 rounded border border-border bg-panel text-center font-mono text-sm text-foreground outline-none focus:ring-2 focus:ring-accent"
            />
            </Tip>
          ))}
        </div>
        <p className="text-xs text-foreground/70">
          Sum of the numbers: <span className="font-mono text-foreground">{fmtCell(sum)}</span>
          <br />
          {Math.abs(sum - 1) < 1e-6
            ? "1 keeps the brightness."
            : Math.abs(sum) < 1e-6
              ? "0 gives black on flat areas: an edge detector."
              : "Not 1: the image gets brighter or darker."}
        </p>
      </div>
    </div>
  );
}
