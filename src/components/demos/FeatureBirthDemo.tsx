"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Button, DemoFrame, seeded } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { FilterView, MapView, ShapeView } from "./inside/ShapeView";
import { MINI_GRID, MINI_SIDE, MINI_STRIDE, loadMini, passMini } from "./inside/miniNet";
import type { Mini } from "./inside/miniNet";
import { KINDS, KIND_COLORS, colourScene, nms, paint, readCells } from "./inside/shapes";
import type { Kind, Shape } from "./inside/shapes";

const NAMES = ["Layer 1: 32 × 32", "Layer 2: 16 × 16", "Layer 3: 8 × 8", "Layer 4: 8 × 8"];
const START: Shape[] = [
  { kind: 0, x: 17, y: 19, r: 10, color: [0.95, 0.75, 0.2] },
  { kind: 1, x: 47, y: 23, r: 8, color: [0.85, 0.25, 0.35] },
  { kind: 2, x: 33, y: 47, r: 11, color: [0.92, 0.95, 0.98] },
];
const calm = () => {
  const bg = new Float32Array(3 * MINI_SIDE * MINI_SIDE);
  const n = MINI_SIDE * MINI_SIDE;
  for (let i = 0; i < n; i++) {
    const t = Math.floor(i / MINI_SIDE) / MINI_SIDE;
    bg[i] = 0.16 + 0.1 * t;
    bg[n + i] = 0.3 + 0.12 * t;
    bg[2 * n + i] = 0.42 + 0.1 * t;
  }
  return bg;
};

/** A small trained YOLO at seven moments of its training: its filters, its maps and its boxes on a picture you change yourself. */
export function FeatureBirthDemo() {
  const [net, setNet] = useState<Mini | null>(null);
  const [failed, setFailed] = useState(false);
  const [at, setAt] = useState(6);
  const [layer, setLayer] = useState(0);
  const [bg, setBg] = useState<Float32Array>(calm);
  const [shapes, setShapes] = useState<Shape[]>(START);
  const [picked, setPicked] = useState(2);
  const [turn, setTurn] = useState(0);
  const [playing, setPlaying] = useState(false);
  const grab = useRef<{ i: number; dx: number; dy: number } | null>(null);

  useEffect(() => {
    let alive = true;
    loadMini().then(
      (n) => alive && setNet(n),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => (at < 6 ? setAt(at + 1) : setPlaying(false)), 1300);
    return () => clearTimeout(id);
  }, [playing, at]);

  const img = useMemo(() => {
    const a = Float32Array.from(bg);
    paint(a, shapes, MINI_SIDE, 3);
    return a;
  }, [bg, shapes]);
  const stage = net?.stages[at] ?? null;
  const pass = useMemo(() => (net && stage ? passMini(net, stage, img) : null), [net, stage, img]);
  const cells = useMemo(() => (pass ? readCells(pass.out, MINI_GRID, MINI_STRIDE) : []), [pass]);
  const dets = useMemo(() => nms(cells, 0.4), [cells]);
  const scale = useMemo(() => {
    if (!pass) return { lo: 0, hi: 1 };
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of pass.maps[layer]) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    return { lo, hi };
  }, [pass, layer]);

  const place = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * MINI_SIDE, ((e.clientY - r.top) / r.height) * MINI_SIDE];
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = place(e);
    for (let i = shapes.length - 1; i >= 0; i--) {
      const s = shapes[i];
      if (Math.abs(x - s.x) < s.r + 2 && Math.abs(y - s.y) < s.r + 2) {
        grab.current = { i, dx: s.x - x, dy: s.y - y };
        setPicked(i);
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = grab.current;
    if (!g) return;
    const [x, y] = place(e);
    const inside = (v: number, r: number) => Math.min(MINI_SIDE - r, Math.max(r, v));
    setShapes((all) => all.map((s, i) => (i === g.i ? { ...s, x: inside(x + g.dx, s.r), y: inside(y + g.dy, s.r) } : s)));
  };
  const change = (part: Partial<Shape>) => setShapes((all) => all.map((s, i) => (i === picked ? { ...s, ...part, x: Math.min(MINI_SIDE - (part.r ?? s.r), Math.max(part.r ?? s.r, s.x)), y: Math.min(MINI_SIDE - (part.r ?? s.r), Math.max(part.r ?? s.r, s.y)) } : s)));
  const other = () => {
    const r = seeded(4100 + turn);
    for (let i = 0; i < 5; i++) r();
    const s = colourScene(r, MINI_SIDE);
    setBg(s.bg);
    setShapes(s.shapes);
    setPicked(0);
    setTurn(turn + 1);
  };
  const add = () => {
    const r = seeded(50 + shapes.length * 13 + turn);
    for (let i = 0; i < 5; i++) r();
    setShapes([...shapes, { kind: Math.floor(3 * r()) as Kind, x: 12 + 40 * r(), y: 12 + 40 * r(), r: 7 + 4 * r(), color: [r(), r(), r()] }]);
    setPicked(shapes.length);
  };
  const now = shapes[picked];
  const steps = net?.stages.map((s) => s.step) ?? [0, 100, 300, 600, 1000, 2000, 6000];

  return (
    <DemoFrame title="Watch features appear" subtitle="The same small YOLO at seven moments of its training. Drag the shapes: the network looks at your picture again after every move.">
      <div data-demo="feature-birth" data-ready={!!pass} data-step={steps[at]} data-found={dets.map((d) => KINDS[d.kind]).join(",")} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button
            primary
            disabled={!net}
            onClick={() => {
              if (!playing) setAt(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Play the training"}
          </Button>
          <Choice
            label="After"
            options={steps.map((s, i) => [i, s.toLocaleString("en-US")])}
            value={at}
            onChange={(v) => {
              setPlaying(false);
              setAt(v);
            }}
          />
          <span className="text-sm text-foreground/80">training steps</span>
          {failed && <span className="text-sm text-rose-300">The network could not be loaded.</span>}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
          <div className="space-y-3">
            <ShapeView img={img} side={MINI_SIDE} dets={dets} cells={cells.map((c) => c.score)} grid={MINI_GRID} size={448} title={`Your picture; found: ${dets.map((d) => KINDS[d.kind]).join(", ") || "nothing"}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => (grab.current = null)} />
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={add} disabled={shapes.length >= 6}>
                Add a shape
              </Button>
              <Button onClick={() => setShapes(shapes.filter((_, i) => i !== picked))} disabled={!now}>
                Remove it
              </Button>
              <Button onClick={other}>Other picture</Button>
            </div>
            {now && (
              <div className="space-y-2">
                <Choice<Kind> label="Picked shape" options={KINDS.map((k, i) => [i as Kind, k])} value={now.kind} onChange={(kind) => change({ kind })} />
                <label className="flex items-center gap-3 text-sm">
                  Size
                  <input type="range" min={2.5} max={24} step={0.5} value={now.r} onChange={(e) => change({ r: Number(e.target.value) })} className="w-full" aria-label="Size of the picked shape" />
                  <span className="w-12 text-right font-mono">{Math.round(2 * now.r)} px</span>
                </label>
              </div>
            )}
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
              <Stat label="Training steps">{steps[at].toLocaleString("en-US")}</Stat>
              <Stat label="AP50 on 300 test pictures" tone={stage ? (stage.ap > 0.9 ? "good" : stage.ap < 0.3 ? "bad" : undefined) : undefined}>
                {stage ? `${(100 * stage.ap).toFixed(1)} %` : "–"}
              </Stat>
              <Stat label="Found in your picture">{dets.length}</Stat>
            </div>
            <div className="text-sm">
              <p className="mb-1.5 font-semibold">What the first layer looks for: its 12 filters</p>
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                {net && stage && Array.from({ length: net.layers[0].out }, (_, i) => <FilterView key={i} w={stage.w[0]} at={i} k={7} channels={3} title={`Filter ${i + 1}`} />)}
              </div>
              <p className="mt-1.5 text-foreground/80">Each one is 7 × 7 pixels in colour. It gives a high number where the picture looks like it.</p>
            </div>
            <div className="text-sm">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="font-semibold">What each layer finds in your picture</span>
                <Choice options={NAMES.map((n, i) => [i, n])} value={layer} onChange={setLayer} />
              </div>
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 xl:grid-cols-10">
                {pass && net && Array.from({ length: net.layers[layer].out }, (_, i) => <MapView key={`${layer}-${i}`} data={pass.maps[layer]} at={i} n={pass.sides[layer]} lo={scale.lo} hi={scale.hi} title={`Map ${i + 1} of layer ${layer + 1}`} />)}
              </div>
              <p className="mt-1.5 text-foreground/80">
                Bright: found here. In the picture, yellow cells are sure that a shape is there:{" "}
                {KINDS.map((k, i) => (
                  <span key={k} style={{ color: KIND_COLORS[i] }} className="mr-2 font-semibold">
                    {k}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
