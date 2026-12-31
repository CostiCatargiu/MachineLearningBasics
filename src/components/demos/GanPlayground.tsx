"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/useTheme";
import { Button, DemoFrame, Slider, seeded } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { Gan2d, groups, realPoint } from "./gen/gan2d";
import type { Shape } from "./gen/gan2d";

const SIDE = 480;
const FIELD = 40;
const RATES = [0.0001, 0.0003, 0.001, 0.003, 0.01];
const MAX = 3000;
const toX = (v: number) => ((v + 3) / 6) * SIDE;
const toY = (v: number) => ((3 - v) / 6) * SIDE;

type Log = { d: number[]; g: number[]; hit: number[] };
const empty = (): Log => ({ d: [], g: [], hit: [] });

/** Two small networks train against each other in the browser; the picture shows both of them. */
export function GanPlayground() {
  const [shape, setShape] = useState<Shape>("ring");
  const [stepsG, setStepsG] = useState(1);
  const [stepsD, setStepsD] = useState(1);
  const [rateG, setRateG] = useState(2);
  const [rateD, setRateD] = useState(2);
  const [seed, setSeed] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [log, setLog] = useState<Log>(empty);
  const [rounds, setRounds] = useState(0);
  const light = useTheme() === "light";
  const gan = useRef<Gan2d | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    gan.current ??= new Gan2d(seed);
    const f = gan.current.field(FIELD);
    const cell = SIDE / FIELD;
    ctx.fillStyle = light ? "#ffffff" : "#0b1020";
    ctx.fillRect(0, 0, SIDE, SIDE);
    f.forEach((p, i) => {
      // cyan: the discriminator says real; pink: it says fake; no colour: it cannot tell
      const k = Math.abs(p - 0.5) * 2;
      ctx.fillStyle = p > 0.5 ? `rgba(34, 211, 238, ${k * 0.5})` : `rgba(244, 114, 182, ${k * 0.5})`;
      ctx.fillRect((i % FIELD) * cell, Math.floor(i / FIELD) * cell, cell, cell);
    });
    const r = seeded(99);
    ctx.fillStyle = light ? "#0e7490" : "#67e8f9";
    for (let i = 0; i < 300; i++) {
      const [x, y] = realPoint(shape, r);
      ctx.fillRect(toX(x) - 2, toY(y) - 2, 4, 4);
    }
    const s = gan.current.samples();
    ctx.strokeStyle = light ? "#ffffff" : "#0b1020";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#f59e0b";
    for (let i = 0; i < s.length; i += 2) {
      ctx.beginPath();
      ctx.arc(toX(s[i]), toY(s[i + 1]), 4.5, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
  }, [shape, seed, light]);

  const settings = { shape, stepsG, stepsD, rateG: RATES[rateG], rateD: RATES[rateD] };
  const work = (n: number) => {
    const g = (gan.current ??= new Gan2d(seed));
    let d = 0;
    let l = 0;
    for (let i = 0; i < n; i++) {
      const r = g.round(settings);
      d += r.d / n;
      l += r.g / n;
    }
    const hit = shape === "ring" ? groups(g.samples()) : 0;
    setLog((q) => ({ d: [...q.d, d], g: [...q.g, l], hit: [...q.hit, hit] }));
    setRounds(g.rounds);
    draw();
  };
  const workRef = useRef(work);
  useEffect(() => {
    workRef.current = work;
  });
  useEffect(() => {
    draw();
  }, [draw]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const tick = () => {
      if (canvas.current && canvas.current.getClientRects().length === 0) return setPlaying(false);
      // ten rounds a frame, fewer on a slow device
      const t0 = performance.now();
      let n = 0;
      while (n < 10 && performance.now() - t0 < 30 && (gan.current?.rounds ?? 0) < MAX) {
        workRef.current(Math.min(5, MAX - (gan.current?.rounds ?? 0)));
        n += 5;
      }
      if ((gan.current?.rounds ?? 0) >= MAX) return setPlaying(false);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);

  const restart = (s = seed) => {
    setPlaying(false);
    gan.current = new Gan2d(s);
    setSeed(s);
    setLog(empty());
    setRounds(0);
    draw();
  };
  const hit = log.hit[log.hit.length - 1];
  const lastD = log.d.slice(-20).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(20, log.d.length));
  const line = (v: number[]) => {
    const step = Math.max(1, Math.ceil(v.length / 150));
    const pts: string[] = [];
    for (let i = 0; i < v.length; i += step) {
      const part = v.slice(i, i + step);
      const y = part.reduce((a, b) => a + b, 0) / part.length;
      pts.push(`${40 + (Math.min(i, MAX / 5) / (MAX / 5)) * 350},${120 - (Math.min(4, y) / 4) * 104}`);
    }
    return pts.join(" ");
  };

  return (
    <DemoFrame title="Two networks compete, live" subtitle="The generator turns random noise into the orange points. The discriminator colours the plane: blue where it believes in real points, pink where it suspects fakes. Small blue points are the real data.">
      <div data-demo="gan-playground" className="space-y-4" data-rounds={rounds} data-groups={hit ?? ""}>
        <div className="flex flex-wrap items-center gap-2">
          <Button primary onClick={() => setPlaying(!playing)} disabled={rounds >= MAX}>
            {playing ? "Pause" : rounds ? "Go on" : "Train"}
          </Button>
          <Button onClick={() => work(1)} disabled={playing || rounds >= MAX}>
            One round
          </Button>
          <Button onClick={() => restart()}>Start again</Button>
          <Button onClick={() => restart(seed + 1)}>Other random start</Button>
          <Choice<Shape>
            label="Real data"
            options={[["ring", "eight groups"], ["two", "two clouds"], ["moon", "an arc"]]}
            value={shape}
            onChange={(v) => {
              setShape(v);
              setPlaying(false);
              gan.current = new Gan2d(seed);
              setLog(empty());
              setRounds(0);
            }}
          />
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
          <canvas ref={canvas} width={SIDE} height={SIDE} role="img" aria-label="The plane with the real points, the generated points and the discriminator's opinion" className="block aspect-square w-full rounded-xl border border-border" />
          <div className="space-y-3">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2">
              <Stat label="Rounds">
                {rounds.toLocaleString("en-US")} <span className="text-sm font-normal">of {MAX.toLocaleString("en-US")}</span>
              </Stat>
              {shape === "ring" && (
                <Stat label="Groups covered" tone={hit === undefined || rounds < 1500 ? undefined : hit >= 7 ? "good" : hit <= 4 ? "bad" : undefined}>
                  {hit ?? 0} <span className="text-sm font-normal">of 8</span>
                </Stat>
              )}
              <Stat label="Discriminator loss">{log.d.length ? lastD.toFixed(2) : "–"}</Stat>
            </div>
            <div className="rounded-xl bg-inset p-2">
              <svg viewBox="0 0 400 146" className="h-auto w-full" role="img" aria-label="The losses of both networks over the rounds">
                <line x1={40} x2={390} y1={120} y2={120} stroke="currentColor" strokeOpacity={0.4} />
                <line x1={40} x2={390} y1={120 - (0.693 / 4) * 104} y2={120 - (0.693 / 4) * 104} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="5 5" />
                {[0, 2, 4].map((v) => (
                  <text key={v} x={33} y={124 - v * 26} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                    {v}
                  </text>
                ))}
                <polyline points={line(log.d)} fill="none" stroke="#22d3ee" strokeWidth={2.5} />
                <polyline points={line(log.g)} fill="none" stroke="#f59e0b" strokeWidth={2.5} />
                <text x={390} y={14} fontSize={13} textAnchor="end" fill="currentColor">
                  loss: <tspan fill="#22d3ee">discriminator</tspan>, <tspan fill="#fbbf24">generator</tspan>
                </text>
                <text x={390} y={140} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                  {MAX.toLocaleString("en-US")} rounds
                </text>
                <text x={44} y={140} fontSize={13} fill="currentColor" opacity={0.75}>
                  dashed: 0.69, it can only guess
                </text>
              </svg>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-x-5 gap-y-2">
              <Slider label="Generator steps per round" value={stepsG} min={1} max={5} step={1} onChange={setStepsG} format={(v) => String(v)} />
              <Slider label="Discriminator steps per round" value={stepsD} min={1} max={5} step={1} onChange={setStepsD} format={(v) => String(v)} />
              <Slider label="Generator learning rate" value={rateG} min={0} max={4} step={1} onChange={setRateG} format={(v) => String(RATES[v])} />
              <Slider label="Discriminator learning rate" value={rateD} min={0} max={4} step={1} onChange={setRateD} format={(v) => String(RATES[v])} />
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
