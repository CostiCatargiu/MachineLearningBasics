"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, seeded } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { GRID, LAYERS, SIDE, STRIDE, WEIGHTS, LiveNet } from "./inside/liveNet";
import type { Assign } from "./inside/liveNet";
import { KINDS, KIND_COLORS, greyScene, nms, readCells } from "./inside/shapes";
import { MAX_STEPS, training } from "./inside/trainLoop";
import type { Snapshot } from "./inside/trainLoop";
import { FilterView, ShapeView } from "./inside/ShapeView";

type Point = { step: number; obj: number; cls: number; box: number };
type Shown = Pick<Snapshot, "step" | "w" | "b">;
const LINES = [
  { id: "obj", name: "object or not", color: "#facc15" },
  { id: "cls", name: "class", color: "#f472b6" },
  { id: "box", name: "box (1 − IoU)", color: "#22d3ee" },
] as const;
const fresh = (seed: number): Shown => {
  const n = new LiveNet(seeded(seed));
  return { step: 0, w: n.w, b: n.b };
};
const scenes = (turn: number) => {
  const r = seeded(777 + turn);
  return Array.from({ length: 4 }, () => greyScene(r, SIDE));
};

/** A tiny YOLO trains from random numbers in the browser: losses, filters and boxes change while you watch. */
export function MiniYoloTrainDemo() {
  const [seed, setSeed] = useState(1);
  const [how, setHow] = useState<Assign>("some");
  const [net, setNet] = useState<Shown>(() => fresh(1));
  const first = useMemo(() => fresh(seed), [seed]);
  const [log, setLog] = useState<Point[]>([]);
  const [tests, setTests] = useState<{ step: number; found: number; total: number; wrong: number }[]>([]);
  const [going, setGoing] = useState(false);
  const [view, setView] = useState(0);
  const [withNms, setWithNms] = useState(true);
  const worker = useRef<Worker | null>(null);
  const page = useRef<{ run: number; t: ReturnType<typeof training> } | null>(null);
  const run = useRef(0);
  const [onPage, setOnPage] = useState(false);
  const pics = useMemo(() => scenes(view), [view]);

  const take = useCallback((s: Snapshot) => {
    setNet(s);
    setLog((l) => [...l, { step: s.step, ...s.losses }]);
    if (s.test) setTests((t) => [...t, { step: s.step, ...s.test! }]);
    if (s.step >= MAX_STEPS) setGoing(false);
  }, []);
  useEffect(() => () => worker.current?.terminate(), []);
  // without a worker, the page trains in small slices
  useEffect(() => {
    if (!going || !onPage) return;
    let id = 0;
    const tick = () => {
      if (page.current) take(page.current.t.work(1));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [going, onPage, take]);

  const start = (s: number, h: Assign) => {
    const mine = ++run.current;
    setNet(fresh(s));
    setLog([]);
    setTests([]);
    setGoing(true);
    const local = () => {
      page.current = { run: mine, t: training(s, h) };
      setOnPage(true);
    };
    if (onPage) return local();
    try {
      if (!worker.current) {
        const w = new Worker(new URL("./inside/train.worker.ts", import.meta.url), { type: "module" });
        w.onmessage = (e: MessageEvent<Snapshot & { run: number }>) => {
          if (e.data.run === run.current) take(e.data);
        };
        w.onerror = (e) => {
          e.preventDefault();
          w.terminate();
          worker.current = null;
          local();
        };
        worker.current = w;
      }
      worker.current.postMessage({ type: "start", run: mine, seed: s, how: h });
    } catch {
      local();
    }
  };
  const toggle = () => {
    if (!net.step) return start(seed, how);
    worker.current?.postMessage({ type: going ? "pause" : "go" });
    setGoing(!going);
  };
  const reset = (s = seed, h = how) => {
    run.current++;
    worker.current?.postMessage({ type: "pause" });
    page.current = null;
    setGoing(false);
    setSeed(s);
    setHow(h);
    setNet(fresh(s));
    setLog([]);
    setTests([]);
  };

  const answers = useMemo(() => {
    const n = new LiveNet(() => 0.5);
    n.w = net.w;
    n.b = net.b;
    return pics.map((q) => {
      const all = readCells(n.pass(q.img).out, GRID, STRIDE);
      return { cells: all.map((d) => d.score), dets: withNms ? nms(all, 0.4) : all.filter((d) => d.score >= 0.4) };
    });
  }, [net, pics, withNms]);
  const last = tests[tests.length - 1];
  const X = (s: number) => 34 + (s / MAX_STEPS) * 356;
  const Y = (v: number) => 118 - (Math.min(3, v) / 3) * 104;
  const line = (k: "obj" | "cls" | "box") => {
    const pts: string[] = [];
    for (let i = 0; i < log.length; i += 4) {
      const part = log.slice(i, i + 4);
      pts.push(`${X(part[part.length - 1].step).toFixed(1)},${Y(part.reduce((a, b) => a + b[k], 0) / part.length).toFixed(1)}`);
    }
    return pts.join(" ");
  };

  return (
    <DemoFrame title="Train a YOLO from random numbers" subtitle={`A tiny YOLO with ${WEIGHTS.toLocaleString("en-US")} weights learns to find circles, squares and triangles, here on your device. Nobody tells it what an edge or a corner is.`}>
      <div data-demo="mini-yolo-train" data-step={net.step} data-found={last ? `${last.found}/${last.total}` : ""} data-wrong={last?.wrong ?? ""} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button primary onClick={toggle} disabled={net.step >= MAX_STEPS}>
            {going ? "Pause" : net.step ? "Go on" : "Train"}
          </Button>
          <Button onClick={() => reset()}>Start again</Button>
          <Button onClick={() => reset(seed + 1)}>Other random start</Button>
          <Choice<Assign> label="Cells that learn a shape" options={[["some", "up to four"], ["one", "only one"]]} value={how} onChange={(h) => reset(seed, h)} />
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {pics.map((q, i) => (
                <ShapeView key={i} img={q.img} side={SIDE} dets={answers[i].dets} cells={answers[i].cells} grid={GRID} title={`Test picture ${i + 1}: ${q.shapes.map((s) => KINDS[s.kind]).join(", ")}; found: ${answers[i].dets.map((d) => KINDS[d.kind]).join(", ") || "nothing"}`} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <Button onClick={() => setView(view + 1)}>Other pictures</Button>
              <label className="inline-flex items-center gap-2">
                <input type="checkbox" checked={withNms} onChange={(e) => setWithNms(e.target.checked)} />
                Remove double boxes (NMS)
              </label>
            </div>
            <p className="text-sm text-foreground/80">
              Yellow: how sure each of the 6 × 6 cells is. Boxes:{" "}
              {KINDS.map((k, i) => (
                <span key={k} style={{ color: KIND_COLORS[i] }} className="mr-2 font-semibold">
                  {k}
                </span>
              ))}
            </p>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Stat label="Steps">
                {net.step.toLocaleString("en-US")} <span className="text-sm font-normal">of 1,200</span>
              </Stat>
              <Stat label="Shapes found" tone={last && last.found / last.total > 0.85 ? "good" : undefined}>
                {last ? `${last.found} of ${last.total}` : "–"}
              </Stat>
              <Stat label="Wrong boxes">{last ? last.wrong : "–"}</Stat>
            </div>
            <div className="rounded-xl bg-inset p-2">
              <svg viewBox="0 0 400 146" className="h-auto w-full" role="img" aria-label="The three losses over the training steps">
                {[0, 1, 2, 3].map((v) => (
                  <g key={v}>
                    <line x1={34} x2={390} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={v ? 0.15 : 0.5} />
                    <text x={27} y={Y(v) + 4} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                      {v}
                    </text>
                  </g>
                ))}
                {LINES.map((l) => (
                  <polyline key={l.id} points={line(l.id)} fill="none" stroke={l.color} strokeWidth={2.5} />
                ))}
                <text x={390} y={138} fontSize={13} textAnchor="end" fill="currentColor" opacity={0.75}>
                  1,200 steps of 16 pictures each
                </text>
              </svg>
              <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1 text-sm">
                <span className="text-foreground/75">Loss:</span>
                {LINES.map((l) => (
                  <span key={l.id} className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: l.color }} />
                    {l.name}
                  </span>
                ))}
              </div>
            </div>
            <div className="text-sm">
              <p className="mb-1.5 font-semibold">The eight filters of the first layer</p>
              {[
                { name: "at the start", w: first.w[0] },
                { name: "now", w: net.w[0] },
              ].map((r) => (
                <div key={r.name} className="mb-2 grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2">
                  <span className="text-foreground/80">{r.name}</span>
                  <div className="grid grid-cols-8 gap-1.5">
                    {Array.from({ length: LAYERS[0].out }, (_, i) => (
                      <FilterView key={i} w={r.w} at={i} k={LAYERS[0].k} channels={1} title={`Filter ${i + 1}, ${r.name}`} />
                    ))}
                  </div>
                </div>
              ))}
              <p className="text-foreground/80">White: positive weight, black: negative. A filter that is white on one side and black on the other finds an edge.</p>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
