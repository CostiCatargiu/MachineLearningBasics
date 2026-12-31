"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, Slider, seeded } from "./ui";
import { Choice, Stat } from "./gen/controls";

const BINS = 16;
const STRIDE = 8;
const flat = () => Array<number>(BINS).fill(0);
const softmax = (z: number[]) => {
  const m = Math.max(...z);
  const e = z.map((v) => Math.exp(v - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
};
type Edge = "sharp" | "soft" | "two";

/** One side of a box as 16 probabilities, trained with the distribution focal loss. */
export function DflDemo() {
  const [d, setD] = useState(4.3);
  const [edge, setEdge] = useState<Edge>("sharp");
  const [z, setZ] = useState<number[]>(flat);
  const [n, setN] = useState(0);
  const [going, setGoing] = useState(false);
  const rand = useRef(seeded(3));
  const p = useMemo(() => softmax(z), [z]);
  const mean = p.reduce((a, v, i) => a + v * i, 0);
  const spread = Math.sqrt(p.reduce((a, v, i) => a + v * (i - mean) ** 2, 0));
  const lo = Math.floor(d);
  const wl = lo + 1 - d;
  const loss = -(wl * Math.log(p[lo]) + (1 - wl) * Math.log(p[Math.min(BINS - 1, lo + 1)]));

  // one step on 8 examples of this edge; a soft edge is labelled a little differently every time
  const learn = useCallback(
    (times: number) => {
      const r = rand.current;
      setZ((old) => {
        const now = [...old];
        for (let q = 0; q < times; q++) {
          const s = softmax(now);
          const g = [...s];
          for (let e = 0; e < 8; e++) {
            const y = Math.min(BINS - 1.001, Math.max(0, edge === "sharp" ? d : edge === "soft" ? d + (r() + r() + r() - 1.5) * 2.6 : r() < 0.5 ? d - 2 : d + 2));
            const i = Math.floor(y);
            g[i] -= (i + 1 - y) / 8;
            g[i + 1] -= (y - i) / 8;
          }
          for (let i = 0; i < BINS; i++) now[i] -= 0.6 * g[i];
        }
        return now;
      });
      setN((v) => v + times);
    },
    [d, edge],
  );
  useEffect(() => {
    if (!going) return;
    const id = setTimeout(() => (n < 600 ? learn(4) : setGoing(false)), 40);
    return () => clearTimeout(id);
  }, [going, n, learn]);
  const reset = () => {
    setGoing(false);
    setZ(flat());
    setN(0);
    rand.current = seeded(3);
  };
  const X = (v: number) => 42 + v * 34;
  const top = Math.max(0.5, ...p);

  return (
    <DemoFrame title="A side of a box as 16 probabilities" subtitle="From YOLOv8 to YOLOv12, the head does not give one number for the distance to a side. It spreads 16 probabilities over the distances 0 to 15, and the answer is their average.">
      <div data-demo="dfl" data-mean={mean.toFixed(2)} data-spread={spread.toFixed(2)} data-steps={n} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button primary onClick={() => setGoing(!going)} disabled={n >= 600}>
            {going ? "Pause" : n ? "Go on" : "Train"}
          </Button>
          <Button onClick={() => learn(1)} disabled={going || n >= 600}>
            One step
          </Button>
          <Button onClick={reset}>Start again</Button>
          <Choice<Edge>
            label="The side of the object is"
            options={[["sharp", "sharp"], ["soft", "blurred"], ["two", "one of two places"]]}
            value={edge}
            onChange={(v) => {
              setEdge(v);
              reset();
            }}
          />
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="rounded-xl bg-inset p-2">
            <svg viewBox="0 0 600 262" className="h-auto w-full" role="img" aria-label={`The 16 probabilities; their average is ${mean.toFixed(2)} cells`}>
              <line x1={24} x2={578} y1={210} y2={210} stroke="currentColor" strokeOpacity={0.5} />
              {p.map((v, i) => (
                <g key={i}>
                  <rect x={X(i) - 13} width={26} y={210 - (v / top) * 160} height={(v / top) * 160} rx={3} fill={i === lo || i === lo + 1 ? "#7c5cff" : "#7c5cff"} fillOpacity={i === lo || i === lo + 1 ? 1 : 0.45} />
                  {v > 0.045 && (
                    <text x={X(i)} y={204 - (v / top) * 160} fontSize={13} textAnchor="middle" fill="currentColor">
                      {v.toFixed(2)}
                    </text>
                  )}
                  <text x={X(i)} y={228} fontSize={14} textAnchor="middle" fill="currentColor">
                    {i}
                  </text>
                </g>
              ))}
              <line x1={X(d)} x2={X(d)} y1={30} y2={210} stroke="#34d399" strokeWidth={3} />
              <text x={X(d) + (d > 11 ? -6 : 6)} y={42} fontSize={14} textAnchor={d > 11 ? "end" : "start"} fill="#34d399">
                true side
              </text>
              <line x1={X(mean)} x2={X(mean)} y1={14} y2={210} stroke="#f59e0b" strokeWidth={3} strokeDasharray="6 5" />
              <text x={X(mean) + (mean > 11 ? -6 : 6)} y={24} fontSize={14} textAnchor={mean > 11 ? "end" : "start"} fill="#f59e0b">
                average: the answer
              </text>
              <text x={300} y={252} fontSize={14} textAnchor="middle" fill="currentColor" opacity={0.8}>
                distance from the cell to the side, in cells
              </text>
            </svg>
          </div>
          <div className="space-y-4">
            <Slider
              label="True distance"
              value={d}
              min={2}
              max={13}
              step={0.1}
              onChange={(v) => {
                setD(v);
                reset();
              }}
              format={(v) => `${v.toFixed(1)} cells`}
            />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Answer" tone={n > 0 && Math.abs(mean - d) < 0.15 ? "good" : undefined}>
                {mean.toFixed(2)} <span className="text-sm font-normal">cells</span>
              </Stat>
              <Stat label="In pixels (stride 8)">{(mean * STRIDE).toFixed(0)}</Stat>
              <Stat label="Spread">{spread.toFixed(2)}</Stat>
              <Stat label="Loss at the true side">{loss.toFixed(2)}</Stat>
            </div>
            <p className="text-sm">
              {n === 0
                ? "At the start all distances are equally likely, so the answer is the middle, 7.5."
                : edge === "sharp"
                  ? `The probability moves to ${lo} and ${lo + 1}, the two whole numbers next to ${d.toFixed(1)}, in the right mix.`
                  : edge === "soft"
                    ? "Every label puts the side somewhere else, so the network spreads its answer. The average is still right, and the width shows the doubt."
                    : "Half of the labels say one place, half the other. A single number could only say the middle. The two hills show that there are two options."}
            </p>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
