"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { Button, DemoFrame, Slider, seeded } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { ShapeView } from "./inside/ShapeView";
import { GRID, SIDE, WORK, backbone, busyScene, loadPair, oneStage, propose, twoStage } from "./inside/twoStage";
import type { Pair } from "./inside/twoStage";
import { KINDS, KIND_COLORS, boxOf, iou, nms, paint } from "./inside/shapes";
import type { Box, Det, Kind, Shape } from "./inside/shapes";

const AMBER = "#fbbf24";
const LOST = "#fb7185";
const LOW = 0.4;
const PICTURES = { mixed: { n: 6, sizes: undefined }, small: { n: 7, sizes: [[2.5, 4.5]] as [number, number][] }, crowd: { n: 10, sizes: [[4, 9]] as [number, number][] } };
type PictureId = keyof typeof PICTURES;
const STAGES = ["1. Backbone", "2. First answers", "3. Second look", "4. Result"];
const PARTS = [
  ["Backbone", "#22d3ee"],
  ["First answers", "#fbbf24"],
  ["Second look", "#a78bfa"],
] as const;

const make = (id: PictureId, turn: number) => {
  const r = seeded(900 + turn * 7);
  for (let i = 0; i < 5; i++) r();
  return busyScene(r, PICTURES[id].n, PICTURES[id].sizes);
};

/** Which shapes have a box of their class with an IoU of at least 0.5, and how well the boxes fit. */
function check(shapes: Shape[], dets: Det[]) {
  const used = new Set<number>();
  const fit = shapes.map((s) => {
    let best = -1;
    let at = 0.5;
    dets.forEach((d, i) => {
      const v = iou(d, boxOf(s));
      if (!used.has(i) && d.kind === s.kind && v >= at) [best, at] = [i, v];
    });
    if (best < 0) return 0;
    used.add(best);
    return at;
  });
  const hits = fit.filter((v) => v > 0);
  return { fit, found: hits.length, tight: hits.length ? hits.reduce((a, v) => a + v, 0) / hits.length : 0, wrong: dets.length - used.size };
}

function Boxes({ list, dash, w = 0.7 }: { list: { b: Box; color: string; o?: number }[]; dash?: boolean; w?: number }) {
  return (
    <>
      {list.map(({ b, color, o = 1 }, i) => (
        <rect key={i} x={b.x1} y={b.y1} width={b.x2 - b.x1} height={b.y2 - b.y1} fill="none" stroke={color} strokeOpacity={o} strokeWidth={w} strokeDasharray={dash ? "2 1.4" : undefined} />
      ))}
    </>
  );
}

/** The same picture through a one-stage and a two-stage detector that share the design of their backbone. */
export function TwoWaysDemo() {
  const [net, setNet] = useState<Pair | null>(null);
  const [failed, setFailed] = useState(false);
  const [picture, setPicture] = useState<PictureId>("mixed");
  const [turn, setTurn] = useState(0);
  const [scene, setScene] = useState(() => make("mixed", 0));
  const [stage, setStage] = useState(3);
  const [keep, setKeep] = useState(20);
  const [time, setTime] = useState<{ keep: number; one: number[]; two: number[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const grab = useRef<{ i: number; dx: number; dy: number } | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    loadPair().then(
      (n) => alive.current && setNet(n),
      () => alive.current && setFailed(true),
    );
    return () => {
      alive.current = false;
    };
  }, []);

  const img = useMemo(() => {
    const a = Float32Array.from(scene.bg);
    paint(a, scene.shapes, SIDE, 3);
    return a;
  }, [scene]);
  const maps = useMemo(() => (net ? { one: backbone(net.one, img), two: backbone(net.two, img) } : null), [net, img]);
  const cells = useMemo(() => (net && maps ? oneStage(net.one, maps.one) : []), [net, maps]);
  const proposals = useMemo(() => (net && maps ? propose(net.two, maps.two, keep) : []), [net, maps, keep]);
  const second = useMemo(() => (net && maps ? twoStage(net.two, maps.two, proposals, LOW) : { looks: [], dets: [], final: [] }), [net, maps, proposals]);
  const first = useMemo(() => cells.filter((c) => c.score >= 0.05), [cells]);
  const result = useMemo(() => nms(cells, LOW), [cells]);
  const a = check(scene.shapes, result);
  const b = check(scene.shapes, second.final);
  const glow = useMemo(() => {
    const mean = (m: Float32Array) => {
      const n = GRID * GRID;
      const v = Array.from({ length: n }, (_, i) => {
        let s = 0;
        for (let c = 0; c < 40; c++) s += Math.abs(m[c * n + i]);
        return s;
      });
      const lo = Math.min(...v);
      const hi = Math.max(...v);
      return v.map((q) => (q - lo) / (hi - lo || 1));
    };
    return maps ? { one: mean(maps.one.deep), two: mean(maps.two.deep) } : null;
  }, [maps]);

  const show = (id: PictureId, t: number) => {
    setPicture(id);
    setTurn(t);
    setScene(make(id, t));
  };
  const place = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SIDE, ((e.clientY - r.top) / r.height) * SIDE];
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = place(e);
    const near = scene.shapes.map((s, i) => ({ i, s, d: Math.max(Math.abs(x - s.x), Math.abs(y - s.y)) - s.r })).filter((q) => q.d < 3).sort((p, q) => p.s.r - q.s.r)[0];
    if (!near) return;
    grab.current = { i: near.i, dx: near.s.x - x, dy: near.s.y - y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const g = grab.current;
    if (!g) return;
    const [x, y] = place(e);
    const inside = (v: number, r: number) => Math.min(SIDE - r, Math.max(r, v));
    setScene((q) => ({ ...q, shapes: q.shapes.map((s, i) => (i === g.i ? { ...s, x: inside(x + g.dx, s.r), y: inside(y + g.dy, s.r) } : s)) }));
  };
  const add = () => {
    const r = seeded(70 + scene.shapes.length * 13 + turn);
    for (let i = 0; i < 5; i++) r();
    setScene({ ...scene, shapes: [...scene.shapes, { kind: Math.floor(3 * r()) as Kind, x: 14 + 68 * r(), y: 14 + 68 * r(), r: 3 + 9 * r(), color: [r(), r(), r()] }] });
  };
  const measure = async () => {
    if (!net) return;
    setBusy(true);
    const rows: { one: number[]; two: number[] } = { one: [], two: [] };
    const all: number[][] = [];
    for (let i = 0; i < 24; i++) {
      if (i % 4 === 0) await new Promise((r) => setTimeout(r, 0));
      if (!alive.current) return;
      const t = [performance.now()];
      const m = backbone(net.one, img);
      t.push(performance.now());
      nms(oneStage(net.one, m), LOW);
      t.push(performance.now());
      const k = backbone(net.two, img);
      t.push(performance.now());
      const p = propose(net.two, k, keep);
      t.push(performance.now());
      twoStage(net.two, k, p, LOW);
      t.push(performance.now());
      // the first runs are slow, because the browser still compiles the code
      if (i >= 8) all.push(t.slice(1).map((v, j) => v - t[j]));
    }
    const mid = (j: number) => all.map((q) => q[j]).sort((p, q) => p - q)[8];
    const body = (mid(0) + mid(2)) / 2;
    rows.one = [body, mid(1), 0];
    rows.two = [body, mid(3), mid(4)];
    setTime({ keep: proposals.length, ...rows });
    setBusy(false);
  };

  const n = proposals.length;
  const work = { one: [WORK.body, WORK.headOne, 0], two: [WORK.body, WORK.headTwo, n * WORK.each] };
  const sum = (v: number[]) => v.reduce((p, q) => p + q, 0);
  const onObject = second.looks.filter((l) => l.p[0] < 0.5).length;
  const text: [string, string][] = [
    ["A small network turns the picture into 40 maps of 12 × 12 cells. Bright cells react strongly.", "The same design of network, with the same number of maps. It has its own weights, because it was trained for its own task."],
    [`Each of the 144 cells already says what and where. ${first.length} cells have a score of 0.05 or more.`, `The cells say only “maybe something here”. The ${n} best boxes go on. No classes yet.`],
    ["Nothing left to compute. The answers above only need NMS.", `Each proposal (dashed) is cut out of the maps and looked at again. ${onObject} ${onObject === 1 ? "is" : "are"} moved onto an object, ${n - onObject} ${n - onObject === 1 ? "is" : "are"} called background.`],
    [`${a.found} of ${scene.shapes.length} found${a.wrong ? `, ${a.wrong} wrong` : ""}.${a.found < scene.shapes.length ? " Dashed red: missed." : ""}`, `${b.found} of ${scene.shapes.length} found${b.wrong ? `, ${b.wrong} wrong` : ""}.${b.found < scene.shapes.length ? " Dashed red: missed." : ""}`],
  ];
  const lost = (fit: number[]) => scene.shapes.filter((_, i) => !fit[i]).map((s) => ({ b: boxOf(s), color: LOST }));
  const over: ReactNode[] = [
    stage === 1 ? <Boxes key="1" list={first.map((d) => ({ b: d, color: KIND_COLORS[d.kind], o: 0.35 + 0.65 * d.score }))} w={0.5} /> : stage === 3 ? <Boxes key="3" list={lost(a.fit)} dash /> : null,
    stage === 1 ? (
      <Boxes key="1" list={proposals.map((p) => ({ b: p, color: AMBER }))} w={0.5} />
    ) : stage === 2 ? (
      <g key="2">
        <Boxes list={proposals.map((p, i) => ({ b: p, color: second.looks[i].p[0] < 0.5 ? AMBER : "#e2e8f0", o: second.looks[i].p[0] < 0.5 ? 1 : 0.55 }))} w={0.4} dash />
        <Boxes list={second.dets.filter((_, i) => second.looks[i].p[0] < 0.5).map((d) => ({ b: d, color: KIND_COLORS[d.kind] }))} />
      </g>
    ) : stage === 3 ? (
      <Boxes key="3" list={lost(b.fit)} dash />
    ) : null,
  ];
  const panel = (i: 0 | 1) => {
    const dets = stage === 3 || (i === 0 && stage === 2) ? (i ? second.final : result) : [];
    return (
      <div className="min-w-0">
        <p className="mb-2 font-semibold">{i ? "Two stages, like Faster R-CNN" : "One stage, like YOLO"}</p>
        <div className="relative">
          <ShapeView img={img} side={SIDE} dets={dets} cells={stage === 0 && glow ? (i ? glow.two : glow.one) : undefined} grid={GRID} size={480} labels={false} title={`${i ? "Two stages" : "One stage"}: ${dets.map((d) => `${KINDS[d.kind]} ${d.score.toFixed(2)}`).join(", ") || STAGES[stage]}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => (grab.current = null)} />
          <svg viewBox={`0 0 ${SIDE} ${SIDE}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {over[i]}
          </svg>
        </div>
        <p className="mt-2 min-h-[4.5rem] text-sm text-foreground/80 sm:min-h-[3.75rem]">{text[stage][i]}</p>
      </div>
    );
  };
  const bars = (v: { one: number[]; two: number[] }, unit: (q: number) => string) => {
    const top = Math.max(sum(v.one), sum(v.two));
    return (["one", "two"] as const).map((k) => (
      <div key={k} className="flex items-center gap-3 text-sm">
        <span className="w-20 shrink-0">{k === "one" ? "One stage" : "Two stages"}</span>
        <span className="flex h-5 min-w-0 flex-1 overflow-hidden rounded">
          {v[k].map((q, i) => (
            <span key={i} style={{ width: `${(100 * q) / top}%`, backgroundColor: PARTS[i][1] }} />
          ))}
        </span>
        <span className="w-16 shrink-0 text-right font-semibold tabular-nums">{unit(sum(v[k]))}</span>
      </div>
    ));
  };

  return (
    <DemoFrame title="One picture, two detectors" subtitle="Both networks were trained on the same pictures with the same number of steps. Drag a shape in either picture and compare.">
      <div data-demo="two-ways" data-ready={!!maps} data-found={`${a.found}/${b.found}/${scene.shapes.length}`} data-tight={`${a.tight.toFixed(3)}/${b.tight.toFixed(3)}`} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Choice<PictureId>
            label="Picture"
            options={[
              ["mixed", "Mixed sizes"],
              ["small", "Small shapes"],
              ["crowd", "Crowd"],
            ]}
            value={picture}
            onChange={(v) => show(v, 0)}
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => show(picture, turn + 1)}>Another picture</Button>
            <Button onClick={add}>Add a shape</Button>
          </div>
          {failed && <span className="text-sm text-rose-300">The networks could not be loaded.</span>}
        </div>
        <Choice label="Show" options={STAGES.map((s, i) => [i, s])} value={stage} onChange={setStage} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {panel(0)}
          {panel(1)}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="space-y-4">
            <Slider label="Proposals for the second stage" value={keep} min={1} max={50} step={1} onChange={setKeep} format={(v) => String(v)} />
            <div className="grid grid-cols-2 gap-2">
              <Stat label="Mean IoU, one stage">{a.found ? a.tight.toFixed(2) : "–"}</Stat>
              <Stat label="Mean IoU, two stages">{b.found ? b.tight.toFixed(2) : "–"}</Stat>
            </div>
            <p className="text-sm text-foreground/80">Mean IoU: how well the correct boxes fit their shapes. 1 is perfect.</p>
          </div>
          <div className="space-y-3 rounded-xl bg-inset p-4">
            <p className="text-sm font-semibold">Work: multiplications per picture</p>
            {bars(work, (v) => `${(v / 1e6).toFixed(1)} M`)}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <p className="text-sm font-semibold">Time on your device</p>
              <Button primary={!!net} disabled={!net || busy} onClick={() => void measure()}>
                {busy ? "Measuring …" : time ? "Measure again" : "Measure the time"}
              </Button>
            </div>
            {time && (
              <div data-time={`${sum(time.one).toFixed(1)}/${sum(time.two).toFixed(1)}`} className="space-y-3">
                {bars(time, (v) => `${v.toFixed(1)} ms`)}
                {time.keep !== n && <p className="text-sm text-foreground/80">Measured with {time.keep} proposals. Measure again for {n}.</p>}
              </div>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {PARTS.map(([name, color]) => (
                <span key={name} className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                  {name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
