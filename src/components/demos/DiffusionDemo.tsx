"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { LEVELS, addNoise, makeData, makeNoise, mixAt, sample } from "./gen/diffusion2d";
import { groups } from "./gen/gan2d";
import type { Shape } from "./gen/gan2d";

const N = 400;
const S = 480;
const px = (v: number) => ((v + 3.2) / 6.4) * S;
const py = (v: number) => ((3.2 - v) / 6.4) * S;

/** Noise is added to points step by step, and removed again to make new ones. */
export function DiffusionDemo() {
  const [shape, setShape] = useState<Shape>("ring");
  const [way, setWay] = useState<"add" | "remove">("add");
  const [steps, setSteps] = useState(40);
  const [at, setAt] = useState(0);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const data = useMemo(() => makeData(shape, N, 21), [shape]);
  const run = useMemo(() => (way === "remove" ? sample(makeNoise(N, seed * 31 + 5), data, steps) : null), [way, data, steps, seed]);
  const last = way === "add" ? LEVELS : steps;
  const now = Math.min(at, last);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setAt((v) => Math.min(last, v + 1)), Math.max(70, 2400 / last));
    return () => clearInterval(id);
  }, [playing, last]);
  const going = playing && now < last;

  const points = useMemo(() => (run ? run[now].x : addNoise(data, makeNoise(N, 77), now)), [run, data, now]);
  const level = run ? run[now].t : now;
  const m = mixAt(level);
  const change = (f: () => void) => {
    f();
    setAt(0);
    setPlaying(false);
  };

  return (
    <DemoFrame title="From noise to data, one small step at a time" subtitle="Adding noise is easy and needs no learning. A diffusion model learns the way back: at each step it guesses the clean point and moves a little towards it.">
      <div data-demo="diffusion" className="space-y-4" data-step={now} data-groups={shape === "ring" ? groups(points) : ""}>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Choice<"add" | "remove"> options={[["add", "Add noise"], ["remove", "Remove noise"]]} value={way} onChange={(v) => change(() => setWay(v))} />
          <Choice<Shape> label="Data" options={[["ring", "eight groups"], ["two", "two clouds"], ["moon", "an arc"]]} value={shape} onChange={(v) => change(() => setShape(v))} />
          {way === "remove" && <Choice label="Steps" options={[[1, "1"], [3, "3"], [10, "10"], [40, "40"]]} value={steps} onChange={(v) => change(() => setSteps(v))} />}
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
          <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full rounded-xl border border-border bg-inset" role="img" aria-label="400 points in the plane">
            {way === "remove" &&
              run &&
              Array.from({ length: 14 }, (_, i) => (
                <polyline key={i} points={run.slice(0, now + 1).map((q) => `${px(q.x[2 * i])},${py(q.x[2 * i + 1])}`).join(" ")} fill="none" stroke="#fbbf24" strokeWidth={1.8} strokeOpacity={0.85} />
              ))}
            {Array.from({ length: N }, (_, i) => (
              <circle key={i} cx={px(points[2 * i])} cy={py(points[2 * i + 1])} r={3.6} fill={way === "add" ? "#22d3ee" : i < 14 ? "#fbbf24" : "#34d399"} fillOpacity={0.8} />
            ))}
          </svg>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                primary
                onClick={() => {
                  if (now >= last) setAt(0);
                  setPlaying(!going);
                }}
              >
                {going ? "Pause" : "Play"}
              </Button>
              <Button onClick={() => setAt(Math.min(last, now + 1))} disabled={now >= last}>
                One step
              </Button>
              {way === "remove" && <Button onClick={() => change(() => setSeed(seed + 1))}>New noise</Button>}
            </div>
            <Slider
              label={way === "add" ? "Steps of noise added" : "Steps of noise removed"}
              value={now}
              min={0}
              max={last}
              step={1}
              onChange={(v) => {
                setPlaying(false);
                setAt(v);
              }}
              format={(v) => `${v} of ${last}`}
            />
            <div>
              <p className="mb-1 text-sm">What a point is made of now</p>
              <div className="flex h-7 overflow-hidden rounded-lg text-sm font-semibold">
                <span className="grid place-items-center overflow-hidden bg-cyan-400/50" style={{ width: `${m.keep ** 2 * 100}%` }}>
                  {m.keep ** 2 > 0.14 && "data"}
                </span>
                <span className="grid flex-1 place-items-center overflow-hidden bg-pink-400/40">{m.noise ** 2 > 0.14 && "noise"}</span>
              </div>
              <p className="mt-1 font-mono text-sm">
                x = {m.keep.toFixed(2)} · data + {m.noise.toFixed(2)} · noise
              </p>
            </div>
            {shape === "ring" && way === "remove" && (
              <Stat label="Groups covered" tone={now === last ? (groups(points) >= 7 ? "good" : "bad") : undefined}>
                {groups(points)} <span className="text-sm font-normal">of 8</span>
              </Stat>
            )}
            <p className="text-sm leading-snug text-foreground/80">
              {way === "add"
                ? "In training, a network sees noisy points like these and learns to guess the noise in them."
                : "These points start as pure noise and are new. The yellow lines show the way of 14 of them. The best possible denoiser is computed by a formula here; for pictures, a network has to learn it."}
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
