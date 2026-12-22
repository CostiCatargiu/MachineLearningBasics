"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { Choice, ChoiceRow } from "./toolbox/Choice";
import { GRID_H, GRID_W, LIM_X, LIM_Y, TEST_NOISE, evaluate, makeData, regions } from "./data34/labelNoise";

const COMMON = [34, 211, 238];
const RARE = [244, 114, 182];
const hex = (c: number[]) => `rgb(${c.join(",")})`;
const VW = 400;
const VH = (VW * (LIM_Y[1] - LIM_Y[0])) / (LIM_X[1] - LIM_X[0]);
const pct = (v: number) => `${(v * 100).toFixed(1)} %`;

function Stat({ label, value, note, tone, id }: { label: string; value: string; note: string; tone?: "bad" | "good"; id: string }) {
  const col = tone === "bad" ? "text-pink-700 dark:text-pink-300" : tone === "good" ? "text-emerald-700 dark:text-emerald-300" : "";
  return (
    <div className="rounded-lg border border-border bg-soft px-3 py-2">
      <div className="text-xs text-foreground/70">{label}</div>
      <div className={`font-mono text-xl font-semibold ${col}`} data-stat={id}>
        {value}
      </div>
      <div className="text-[11px] text-foreground/65">{note}</div>
    </div>
  );
}

/** k-NN on two classes: how wrong training labels and a rare class change the boundary and the scores. */
export function LabelNoiseDemo() {
  const [noise, setNoise] = useState(0.1);
  const [rare, setRare] = useState(0.5);
  const [k, setK] = useState(5);
  const [testNoisy, setTestNoisy] = useState(false);
  const [seed, setSeed] = useState(1);
  const dNoise = useDeferredValue(noise);
  const dRare = useDeferredValue(rare);
  const dK = useDeferredValue(k);
  const canvas = useRef<HTMLCanvasElement>(null);

  const data = useMemo(() => makeData(seed, dRare, dNoise), [seed, dRare, dNoise]);
  const grid = useMemo(() => regions(data.train, dK), [data, dK]);
  const ev = useMemo(() => evaluate(data.train, data.test, dK, testNoisy), [data, dK, testNoisy]);
  const clean0 = useMemo(() => {
    const d = makeData(seed, dRare, 0);
    return evaluate(d.train, d.test, dK, false).clean;
  }, [seed, dRare, dK]);

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(GRID_W, GRID_H);
    for (let i = 0; i < grid.length; i++) {
      const c = grid[i] > 0.5 ? RARE : COMMON;
      const sure = Math.abs(grid[i] - 0.5) * 2;
      img.data[i * 4] = c[0];
      img.data[i * 4 + 1] = c[1];
      img.data[i * 4 + 2] = c[2];
      img.data[i * 4 + 3] = Math.round(60 + 50 * sure);
    }
    ctx.putImageData(img, 0, 0);
  }, [grid]);

  // Rounded so the server and the browser print the same attribute values (no hydration mismatch).
  const sx = (x: number) => Math.round(((x - LIM_X[0]) / (LIM_X[1] - LIM_X[0])) * VW * 100) / 100;
  const sy = (y: number) => Math.round(((LIM_Y[1] - y) / (LIM_Y[1] - LIM_Y[0])) * VH * 100) / 100;
  const stale = dNoise !== noise || dRare !== rare || dK !== k;

  const drop = clean0 - ev.clean;
  const useless = ev.baseline >= 0.85 && ev.recall < 0.5;
  let verdict: string;
  if (useless)
    verdict = `Accuracy is ${pct(ev.clean)}, but the model finds only ${ev.rareHit} of ${ev.rareN} rare cases. Always saying "common" would score ${pct(ev.baseline)} and find none. With a rare class, look at its recall, not at accuracy.`;
  else if (noise > 0 && drop > 0.005)
    verdict = `With ${ev.flippedTrain} wrong labels in training (${Math.round(noise * 100)} %), accuracy on the true labels drops from ${pct(clean0)} to ${pct(ev.clean)}. The flipped points carve islands into the regions; a larger k outvotes them.`;
  else if (noise > 0)
    verdict = `${ev.flippedTrain} wrong labels in training cost almost nothing here: with k = ${dK}, the neighbours outvote them (${pct(clean0)} clean, ${pct(ev.clean)} now). Try k = 1.`;
  else verdict = `Clean labels: ${pct(ev.clean)} accuracy. The classes overlap, so even perfect labels do not give 100 %. Add wrong labels to see what changes.`;
  if (testNoisy)
    verdict += ` ${ev.flippedTest} test labels are wrong too, so the measured score is ${pct(ev.measured)} while the true score is ${pct(ev.clean)}.`;

  return (
    <DemoFrame
      title="Wrong labels and a rare class"
      subtitle="A k-nearest-neighbour model learns two classes from the training points. Flip some of their labels or make one class rare, and watch the regions and the scores."
    >
      <div data-demo="label-noise" className="space-y-4">
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
          <Slider label="Wrong labels in training" value={noise} min={0} max={0.4} step={0.05} onChange={setNoise} format={(v) => `${Math.round(v * 100)} %`} />
          <Slider label="Share of the rare class" value={rare} min={0.02} max={0.5} step={0.01} onChange={setRare} format={(v) => `${Math.round(v * 100)} %`} />
          <Slider label="Neighbours k" value={k} min={1} max={15} step={2} onChange={setK} format={(v) => String(v)} />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <ChoiceRow label="Test labels">
            <Choice active={!testNoisy} onClick={() => setTestNoisy(false)}>
              All correct
            </Choice>
            <Choice active={testNoisy} onClick={() => setTestNoisy(true)}>
              {`Wrong labels in the test set too (${Math.round(TEST_NOISE * 100)} %)`}
            </Choice>
          </ChoiceRow>
          <Button onClick={() => setSeed((s) => s + 1)}>New data</Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="min-w-0">
            <div className={`relative overflow-hidden rounded-lg border border-border bg-inset transition-opacity ${stale ? "opacity-70" : ""}`} style={{ aspectRatio: `${VW} / ${VH}` }}>
              <canvas ref={canvas} width={GRID_W} height={GRID_H} className="absolute inset-0 h-full w-full" aria-hidden />
              <svg viewBox={`0 0 ${VW} ${VH}`} className="absolute inset-0 h-full w-full text-foreground" role="img" aria-label={`${data.train.length} training points, ${ev.flippedTrain} with a wrong label. Pink region: the model says rare; blue region: common.`}>
                {data.train.map((p, i) => (
                  <g key={i}>
                    <circle cx={sx(p.x)} cy={sy(p.y)} r={3.4} fill={hex(p.shown ? RARE : COMMON)} stroke="currentColor" strokeOpacity={0.55} strokeWidth={0.7} />
                    {p.flipped && <circle cx={sx(p.x)} cy={sy(p.y)} r={7} fill="none" stroke="currentColor" strokeWidth={1.4} />}
                  </g>
                ))}
              </svg>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground/80">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: hex(COMMON) }} />
                common class
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: hex(RARE) }} />
                rare class
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3.5 w-3.5 rounded-full border-[1.5px] border-foreground" />
                label flipped ({ev.flippedTrain} of {data.train.length})
              </span>
              <span>background: what the model predicts there</span>
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Stat id="clean" label="Accuracy, true test labels" value={pct(ev.clean)} note={`${data.test.length} test points`} />
              <Stat
                id="measured"
                label="Accuracy, test labels as written"
                value={pct(ev.measured)}
                note={testNoisy ? `${ev.flippedTest} test labels are wrong` : "same labels: all correct"}
                tone={testNoisy && Math.abs(ev.measured - ev.clean) > 0.005 ? "bad" : undefined}
              />
              <Stat id="recall" label="Recall of the rare class" value={pct(ev.recall)} note={`${ev.rareHit} of ${ev.rareN} rare test points found`} tone={ev.recall < 0.5 ? "bad" : "good"} />
              <Stat id="baseline" label={'Always say "common"'} value={pct(ev.baseline)} note="accuracy with no model at all" tone={ev.baseline >= ev.clean ? "bad" : undefined} />
            </div>
            <p className={`rounded-lg border px-3 py-2 text-sm ${useless || drop > 0.03 ? "border-pink-400/50 bg-pink-400/10" : "border-border bg-soft"}`} data-verdict>
              {verdict}
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
