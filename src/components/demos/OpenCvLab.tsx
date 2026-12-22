"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { ImgCanvas, downloadPng } from "./opencv/ImgCanvas";
import { coinsScene, documentScene } from "./opencv/scenes";
import { OPS, OP_ORDER, pipelineCode, runStep } from "./opencv/pipeline";
import type { Op, Params, Step, StageResult } from "./opencv/pipeline";
import type { Img } from "./opencv/imgproc";

type SourceId = "coins" | "document";

const SOURCES: { id: SourceId; label: string; file: string }[] = [
  { id: "coins", label: "Coins and shapes", file: "coins.png" },
  { id: "document", label: "Document", file: "document.png" },
];

type Preset = { id: string; label: string; source: SourceId; steps: [Op, Params?][] };

const PRESETS: Preset[] = [
  {
    id: "count",
    label: "Count the objects",
    source: "coins",
    steps: [["gray"], ["blur", { k: 5 }], ["adaptive", { block: 71, C: -10 }], ["open", { shape: 1, k: 5, it: 1 }], ["objects", { minArea: 150 }]],
  },
  {
    id: "otsu",
    label: "Otsu only",
    source: "coins",
    steps: [["gray"], ["blur", { k: 5 }], ["threshold", { otsu: 1, t: 128 }], ["objects", { minArea: 150 }]],
  },
  { id: "edges", label: "Canny edges", source: "coins", steps: [["gray"], ["blur", { k: 5 }], ["canny", { low: 50, high: 150 }]] },
  {
    id: "scan",
    label: "Scan the text",
    source: "document",
    steps: [["gray"], ["blur", { k: 3 }], ["adaptive", { block: 15, C: 10 }]],
  },
];

function build(preset: Preset): Step[] {
  return preset.steps.map(([op, params], i) => ({ id: i + 1, op, params: { ...OPS[op].defaults, ...params } }));
}

const fmtInt = (v: number) => String(Math.round(v));

export function OpenCvLab() {
  const [source, setSource] = useState<SourceId>("coins");
  const [steps, setSteps] = useState<Step[]>(() => build(PRESETS[0]));
  const [nextId, setNextId] = useState(PRESETS[0].steps.length + 1);
  const [selected, setSelected] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const coins = useMemo(() => coinsScene(), []);
  const doc = useMemo(() => (source === "document" ? documentScene() : null), [source]);
  const src: Img = source === "document" && doc ? doc : coins;

  const stages: StageResult[] = useMemo(() => {
    const out: StageResult[] = [];
    let cur = src;
    for (const s of steps) {
      const r = runStep(s, cur, src);
      out.push(r);
      cur = r.next;
    }
    return out;
  }, [steps, src]);

  const selIndex = selected === null ? stages.length - 1 : steps.findIndex((s) => s.id === selected);
  const shown = selIndex >= 0 ? stages[selIndex].view : src;
  const shownLabel = selIndex >= 0 ? `After step ${selIndex + 1}: ${OPS[steps[selIndex].op].label}` : "The source image";
  const file = SOURCES.find((s) => s.id === source)!.file;
  const code = useMemo(() => pipelineCode(steps, file), [steps, file]);
  const count = stages.findLast((s) => s.count !== undefined)?.count;

  const applyPreset = (p: Preset) => {
    setSource(p.source);
    setSteps(build(p));
    setNextId(p.steps.length + 1);
    setSelected(null);
  };

  const add = (op: Op) => {
    setSteps((s) => [...s, { id: nextId, op, params: { ...OPS[op].defaults } }]);
    setNextId((n) => n + 1);
    setSelected(null);
  };

  const remove = (id: number) => {
    setSteps((s) => s.filter((x) => x.id !== id));
    if (selected === id) setSelected(null);
  };

  const move = (i: number, d: -1 | 1) => {
    setSteps((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const next = s.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const setParam = (id: number, key: string, v: number) =>
    setSteps((s) => s.map((x) => (x.id === id ? { ...x, params: { ...x.params, [key]: v } } : x)));

  const copy = () => {
    navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      },
      () => setCopied(false),
    );
  };

  const chip = (active: boolean) =>
    `rounded-md px-2.5 py-1 text-xs transition ${active ? "bg-accent text-white" : "bg-soft text-foreground/75 hover:bg-soft-strong"}`;

  return (
    <DemoFrame
      title="OpenCV lab: build an image-processing pipeline"
      subtitle="Pick a photo, add steps from the menu and tune them. Every step runs instantly in your browser, with the same rules as the OpenCV function named on it. Click a step to see its output large. The Python code for your pipeline is at the bottom."
    >
      <div data-demo="opencv-lab" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-foreground/60">Photo:</span>
            {SOURCES.map((s) => (
              <button
                key={s.id}
                data-source={s.id}
                onClick={() => {
                  setSource(s.id);
                  setSelected(null);
                }}
                className={chip(source === s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-foreground/60">Ready-made:</span>
            {PRESETS.map((p) => (
              <button key={p.id} data-preset={p.id} onClick={() => applyPreset(p)} className={chip(false)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-2" aria-label="Pipeline steps">
            <button
              data-step="source"
              onClick={() => setSelected(-1)}
              className={`flex items-center gap-3 rounded-xl border p-2 text-left ${selIndex === -1 ? "border-accent bg-accent/10" : "border-border bg-inset"}`}
            >
              <div className="w-20 shrink-0 overflow-hidden rounded-md border border-border">
                <ImgCanvas img={src} label="Source thumbnail" />
              </div>
              <div className="min-w-0 text-sm">
                <p className="font-semibold">Source</p>
                <p className="font-mono text-xs text-foreground/60">cv2.imread(&quot;{file}&quot;)</p>
              </div>
            </button>

            {steps.map((s, i) => {
              const info = OPS[s.op];
              const active = selIndex === i;
              return (
                <div
                  key={s.id}
                  data-step={s.op}
                  className={`rounded-xl border p-2 ${active ? "border-accent bg-accent/10" : "border-border bg-inset"}`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSelected(s.id)}
                      className="w-20 shrink-0 overflow-hidden rounded-md border border-border"
                      aria-label={`Show step ${i + 1} large`}
                    >
                      <ImgCanvas img={stages[i].view} label={`Output of step ${i + 1}`} />
                    </button>
                    <button onClick={() => setSelected(s.id)} className="min-w-0 flex-1 text-left text-sm">
                      <p className="font-semibold">
                        {i + 1}. {info.label}
                      </p>
                      <p className="text-xs text-foreground/60">{stages[i].info ?? info.note}</p>
                    </button>
                    <div className="flex shrink-0 flex-col gap-0.5 text-xs">
                      <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded px-1.5 hover:bg-soft-strong disabled:opacity-30" aria-label="Move up">
                        ▲
                      </button>
                      <button
                        onClick={() => move(i, 1)}
                        disabled={i === steps.length - 1}
                        className="rounded px-1.5 hover:bg-soft-strong disabled:opacity-30"
                        aria-label="Move down"
                      >
                        ▼
                      </button>
                    </div>
                    <button
                      onClick={() => remove(s.id)}
                      data-remove={s.op}
                      className="shrink-0 rounded px-1.5 text-lg leading-none text-foreground/60 hover:bg-soft-strong hover:text-foreground"
                      aria-label={`Remove step ${i + 1}`}
                    >
                      ×
                    </button>
                  </div>
                  {info.params.some((p) => !p.when || p.when(s.params)) && (
                    <div className="mt-2 flex flex-col gap-2 px-1">
                      {info.params
                        .filter((p) => !p.when || p.when(s.params))
                        .map((p) =>
                          p.names ? (
                            <div key={p.key} className="flex flex-wrap items-center gap-1 text-xs">
                              <span className="mr-1 text-foreground/70">{p.label}:</span>
                              {p.names.map((n, v) => (
                                <button key={n} onClick={() => setParam(s.id, p.key, v)} className={chip(s.params[p.key] === v)}>
                                  {n}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <Slider
                              key={p.key}
                              label={p.label}
                              value={s.params[p.key]}
                              min={p.min}
                              max={p.max}
                              step={p.step}
                              format={fmtInt}
                              onChange={(v) => setParam(s.id, p.key, v)}
                            />
                          ),
                        )}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="rounded-xl border border-dashed border-border p-2">
              <p className="mb-1.5 text-xs text-foreground/60">Add a step at the end:</p>
              <div className="flex flex-wrap gap-1">
                {OP_ORDER.map((op) => (
                  <button key={op} data-add={op} onClick={() => add(op)} className={chip(false)}>
                    + {OPS[op].label}
                  </button>
                ))}
              </div>
              {steps.length > 0 && (
                <div className="mt-2">
                  <Button
                    onClick={() => {
                      setSteps([]);
                      setSelected(null);
                    }}
                  >
                    Remove all steps
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <p className="font-semibold">{shownLabel}</p>
              {count !== undefined && (
                <p data-count={count} className="rounded-md bg-emerald-400/15 px-2 py-0.5 font-mono text-emerald-300">
                  {count} object{count === 1 ? "" : "s"} found
                </p>
              )}
            </div>
            <div className="overflow-hidden rounded-lg border border-border bg-black">
              <ImgCanvas img={shown} label={shownLabel} pixelated />
            </div>
            <p className="text-xs text-foreground/60">
              {shown.w} × {shown.h} pixels, {shown.c === 1 ? "1 channel (gray)" : "3 channels (color)"}.{" "}
              {source === "coins"
                ? "The scene has 9 coins and 3 other shapes. The light is dimmer at the bottom left."
                : "A sheet of paper photographed at an angle, with a shadow on the right."}
            </p>

            <div className="rounded-lg bg-inset">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 text-xs">
                <span className="text-foreground/70">The same pipeline in Python with OpenCV</span>
                <div className="flex gap-2">
                  <Button onClick={() => downloadPng(src, file)}>Download {file}</Button>
                  <Button onClick={copy} primary>
                    {copied ? "Copied" : "Copy code"}
                  </Button>
                </div>
              </div>
              <pre data-code className="max-h-80 overflow-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground/85">
                {code}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
