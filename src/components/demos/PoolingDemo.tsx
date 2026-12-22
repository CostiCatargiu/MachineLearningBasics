"use client";

import { useEffect, useMemo, useState } from "react";
import { Tex } from "../content/Tex";
import { DemoFrame, Button, seeded } from "./ui";

const N = 8;
const CELL = 36;
const GAP = 2;
const PADDING = 4;

function makeMap(seed: number) {
  const rand = seeded(seed);
  return Array.from({ length: N }, () => Array.from({ length: N }, () => Math.floor(rand() * 10)));
}

function cellColor(v: number) {
  return `rgba(34,211,238,${(0.06 + (v / 9) * 0.8).toFixed(3)})`;
}

const fmt = (v: number) => String(+v.toFixed(2));

function Toggle<T extends string | number>({
  label,
  options,
  value,
  onChange,
  show = (v: T) => String(v),
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  show?: (v: T) => string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-foreground/60">{label}:</span>
      {options.map((o) => (
        <button
          key={String(o)}
          onClick={() => onChange(o)}
          className={`rounded-md px-2.5 py-1 text-xs ${value === o ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
        >
          {show(o)}
        </button>
      ))}
    </div>
  );
}

export function PoolingDemo({ seed: initialSeed = 7 }: { seed?: number }) {
  const [seed, setSeed] = useState(initialSeed);
  const [map, setMap] = useState(() => makeMap(initialSeed));
  const [type, setType] = useState<"max" | "avg">("max");
  const [k, setK] = useState(2);
  const [s, setS] = useState(2);
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);

  const out = Math.floor((N - k) / s) + 1;
  const total = out * out;
  const cur = Math.min(pos, total - 1);
  const oi = Math.floor(cur / out);
  const oj = cur % out;
  const active = pos < total;

  const result = useMemo(() => {
    const r: number[][] = [];
    for (let i = 0; i < out; i++) {
      r.push([]);
      for (let j = 0; j < out; j++) {
        const vals: number[] = [];
        for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) vals.push(map[i * s + a][j * s + b]);
        r[i].push(type === "max" ? Math.max(...vals) : vals.reduce((x, y) => x + y, 0) / vals.length);
      }
    }
    return r;
  }, [map, type, k, s, out]);

  const running = playing && pos < total;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setPos((p) => p + 1), 450);
    return () => clearTimeout(id);
  }, [running, pos]);

  const windowVals: number[] = [];
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) windowVals.push(map[oi * s + a][oj * s + b]);
  const winResult = result[oi][oj];
  // For max pooling, mark the first cell in the window that holds the max.
  let maxCell = -1;
  if (type === "max") maxCell = windowVals.indexOf(winResult);
  const inWindow = (i: number, j: number) => active && i >= oi * s && i < oi * s + k && j >= oj * s && j < oj * s + k;
  const isMaxCell = (i: number, j: number) =>
    inWindow(i, j) && type === "max" && (i - oi * s) * k + (j - oj * s) === maxCell;

  const changeShape = (nk: number, ns: number) => {
    setK(nk);
    setS(ns);
    setPos(0);
    setPlaying(false);
  };

  const frame = {
    left: PADDING + oj * s * (CELL + GAP) - 3,
    top: PADDING + oi * s * (CELL + GAP) - 3,
    size: k * CELL + (k - 1) * GAP + 6,
  };

  const expr = type === "max" ? `max(${windowVals.join(", ")})` : `(${windowVals.join(" + ")}) / ${k * k}`;
  const ratio = (N * N) / total;

  return (
    <DemoFrame
      title="Pooling: shrink a feature map"
      subtitle="A pooling window slides over the feature map and keeps one number per window: the largest (max pooling) or the mean (average pooling). Click a cell to change its value."
    >
      <div data-demo="pooling">
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Toggle
            label="Pooling"
            options={["max", "avg"] as ("max" | "avg")[]}
            value={type}
            onChange={setType}
            show={(v) => (v === "max" ? "Max" : "Average")}
          />
          <Toggle label="Window" options={[2, 3]} value={k} onChange={(v) => changeShape(v, s)} show={(v) => `${v}×${v}`} />
          <Toggle label="Stride" options={[2, 1]} value={s} onChange={(v) => changeShape(k, v)} />
          <Button
            onClick={() => {
              const next = seed + 1;
              setSeed(next);
              setMap(makeMap(next));
            }}
          >
            Randomize
          </Button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6">
          <div>
            <p className="mb-1 text-center text-xs text-foreground/60">
              Feature map {N}×{N}
            </p>
            <div className="relative">
              <div className="grid grid-cols-8 gap-0.5 rounded-lg bg-inset p-1">
                {map.map((row, i) =>
                  row.map((v, j) => (
                    <button
                      key={`${i}-${j}`}
                      onClick={() => setMap((m) => m.map((r, a) => r.map((x, b) => (a === i && b === j ? (x + 1) % 10 : x))))}
                      className={`h-9 w-9 rounded-sm font-mono text-sm transition ${
                        isMaxCell(i, j) ? "font-bold text-amber-200 underline" : inWindow(i, j) ? "text-foreground" : "text-foreground/70"
                      }`}
                      style={{ background: cellColor(v) }}
                    >
                      {v}
                    </button>
                  )),
                )}
              </div>
              {active && (
                <div
                  className="pointer-events-none absolute rounded-md border-[3px] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.6)] transition-all duration-200"
                  style={{ left: frame.left, top: frame.top, width: frame.size, height: frame.size }}
                />
              )}
            </div>
          </div>

          <div className="text-2xl text-foreground/50">→</div>

          <div>
            <p className="mb-1 text-center text-xs text-foreground/60">
              Output {out}×{out}
            </p>
            <div
              className="grid gap-0.5 rounded-lg bg-inset p-1"
              style={{ gridTemplateColumns: `repeat(${out}, minmax(0, 1fr))` }}
            >
              {result.map((row, i) =>
                row.map((v, j) => {
                  const idx = i * out + j;
                  const isCur = active && idx === cur;
                  const shown = idx < pos || isCur;
                  return (
                    <div
                      key={`${i}-${j}`}
                      className={`grid place-items-center rounded-sm font-mono text-xs transition ${
                        out > 4 ? "h-9 w-9" : "h-12 w-12"
                      } ${isCur ? "ring-2 ring-amber-400" : ""}`}
                      style={{ background: shown ? cellColor(v) : "var(--soft)" }}
                    >
                      {shown ? fmt(v) : ""}
                    </div>
                  );
                }),
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button primary onClick={() => (pos >= total ? (setPos(0), setPlaying(true)) : setPlaying(!running))}>
            {running ? "❚❚ Pause" : pos >= total ? "↺ Replay" : "▶ Play"}
          </Button>
          <Button onClick={() => setPos((p) => Math.min(total, p + 1))} disabled={running || pos >= total}>
            Step
          </Button>
          <Button onClick={() => (setPlaying(false), setPos(total))}>Show all</Button>
          <Button onClick={() => (setPlaying(false), setPos(0))}>Clear</Button>
          {active && (
            <div className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-inset px-3 py-2 font-mono text-xs text-foreground/80">
              out[{oi},{oj}] = <span className="text-foreground">{expr}</span> ={" "}
              <span className="font-bold text-accent-2">{type === "max" ? winResult : fmt(winResult)}</span>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 text-sm md:grid-cols-[auto_1fr] md:items-center">
          <div className="rounded-lg bg-inset px-3 py-1">
            <Tex>{`\\text{output size} = \\left\\lfloor \\frac{n - k}{s} \\right\\rfloor + 1 = \\left\\lfloor \\frac{${N} - ${k}}{${s}} \\right\\rfloor + 1 = ${out}`}</Tex>
          </div>
          <p className="text-foreground/70">
            The output is smaller: the {N}×{N} map becomes {out}×{out}, so the next layer has{" "}
            {ratio >= 1.95 ? `${fmt(ratio)} times fewer` : `${Math.round((1 - 1 / ratio) * 100)}% fewer`} positions to look at.
            {s < k && " Windows overlap because the stride is smaller than the window."}
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
