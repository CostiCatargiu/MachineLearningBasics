"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame, seeded } from "./ui";
import { Choice } from "./gen/controls";
import { MapView, ShapeView } from "./inside/ShapeView";
import { MINI_GRID, MINI_SIDE, MINI_STRIDE, SEES, loadMini, passMini } from "./inside/miniNet";
import type { Mini, Off } from "./inside/miniNet";
import { KINDS, KIND_COLORS, boxOf, colourScene, iou, nms, paint, readCells } from "./inside/shapes";
import type { Shape } from "./inside/shapes";

const PICTURES = 240;
const TESTS = 60;
type Scene = { shapes: Shape[]; img: Float32Array };
type Peak = { value: number; scene: number; x: number; y: number };
/** For each layer and map: the nine strongest places, the shapes there (circle, square, triangle, background), and the average value. */
type Hunt = { scenes: Scene[]; top: Peak[][][]; kinds: number[][][]; mean: number[][] };
/** A feature is a specialist when at least this many of its nine strongest places show the same shape. */
const SPECIAL = 7;

const make = (n: number, seed: number): Scene[] => {
  const r = seeded(seed);
  for (let i = 0; i < 5; i++) r();
  return Array.from({ length: n }, () => {
    const s = colourScene(r, MINI_SIDE);
    paint(s.bg, s.shapes, MINI_SIDE, 3);
    return { shapes: s.shapes, img: s.bg };
  });
};
/** Found shapes per class, and the number of wrong boxes at the end. */
const count = (net: Mini, scenes: Scene[], off: Off | null) => {
  const found = [0, 0, 0, 0];
  for (const s of scenes) {
    const dets = nms(readCells(passMini(net, net.stages[6], s.img, off).out, MINI_GRID, MINI_STRIDE), 0.4);
    const used = new Set<number>();
    for (const d of dets) {
      const j = s.shapes.findIndex((q, i) => !used.has(i) && q.kind === d.kind && iou(boxOf(q), d) >= 0.5);
      if (j >= 0) {
        used.add(j);
        found[d.kind]++;
      } else found[3]++;
    }
  }
  return found;
};

/** A piece of a picture around one place, as its own small picture; outside the picture it is grey. */
function piece(img: Float32Array, cx: number, cy: number, side: number): Float32Array {
  const out = new Float32Array(3 * side * side).fill(0.35);
  const n = MINI_SIDE * MINI_SIDE;
  const x0 = Math.round(cx - side / 2);
  const y0 = Math.round(cy - side / 2);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const u = x0 + x;
      const v = y0 + y;
      if (u < 0 || v < 0 || u >= MINI_SIDE || v >= MINI_SIDE) continue;
      for (let c = 0; c < 3; c++) out[c * side * side + y * side + x] = img[c * n + v * MINI_SIDE + u];
    }
  return out;
}

/** Which pieces of 240 pictures excite one learned feature the most, and what breaks without it. */
export function FeatureHuntDemo() {
  const [net, setNet] = useState<Mini | null>(null);
  const [failed, setFailed] = useState(false);
  const [hunt, setHunt] = useState<Hunt | null>(null);
  const [done, setDone] = useState(0);
  const [layer, setLayer] = useState(2);
  const [channel, setChannel] = useState(2);
  const [off, setOff] = useState<{ key: string; name: string; found: number[] } | null>(null);
  const [base, setBase] = useState<number[] | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    loadMini().then(
      (n) => alive.current && setNet(n),
      () => alive.current && setFailed(true),
    );
    return () => {
      alive.current = false;
    };
  }, []);

  const search = async () => {
    if (!net) return;
    const scenes = make(PICTURES, 31);
    const peaks: Peak[][][] = net.layers.slice(0, 4).map((l) => Array.from({ length: l.out }, () => []));
    const mean = peaks.map((l) => l.map(() => 0));
    for (let q = 0; q < scenes.length; q++) {
      const p = passMini(net, net.stages[6], scenes[q].img);
      p.maps.forEach((m, l) => {
        const n = p.sides[l];
        const edge = Math.ceil(SEES[l] / 4 / (MINI_SIDE / n)); // skip the border, where part of the piece would be missing
        for (let c = 0; c < peaks[l].length; c++) {
          let best = -Infinity;
          let bx = 0;
          let by = 0;
          for (let i = c * n * n; i < (c + 1) * n * n; i++) mean[l][c] += m[i] / (n * n * scenes.length);
          for (let y = edge; y < n - edge; y++)
            for (let x = edge; x < n - edge; x++) {
              const v = m[c * n * n + y * n + x];
              if (v > best) {
                best = v;
                bx = x;
                by = y;
              }
            }
          peaks[l][c].push({ value: best, scene: q, x: (bx + 0.5) * (MINI_SIDE / n), y: (by + 0.5) * (MINI_SIDE / n) });
        }
      });
      if (q % 8 === 7) {
        setDone(q + 1);
        await new Promise((r) => setTimeout(r, 0));
        if (!alive.current) return;
      }
    }
    const top = peaks.map((l) => l.map((c) => c.sort((a, b) => b.value - a.value).slice(0, 9)));
    const kinds = top.map((l) =>
      l.map((c) => {
        const n = [0, 0, 0, 0];
        for (const t of c) {
          const s = scenes[t.scene].shapes.find((q) => Math.max(Math.abs(q.x - t.x), Math.abs(q.y - t.y)) < q.r + 4);
          n[s ? s.kind : 3]++;
        }
        return n;
      }),
    );
    setBase(count(net, make(TESTS, 5031), null));
    setHunt({ scenes, top, kinds, mean });
  };
  const top = useMemo(() => (hunt ? hunt.top[layer][channel] : []), [hunt, layer, channel]);
  const pieces = useMemo(() => (hunt ? top.map((t) => piece(hunt.scenes[t.scene].img, t.x, t.y, SEES[layer])) : []), [hunt, top, layer]);
  const kinds = hunt ? hunt.kinds[layer][channel] : [0, 0, 0, 0];
  const special = KINDS.map((_, k) => (hunt ? hunt.kinds[layer].flatMap((q, c) => (q[k] >= SPECIAL ? [c] : [])) : []));
  const without = (channels: number[], name: string) => net && hunt && setOff({ key: String(layer), name, found: count(net, make(TESTS, 5031), { layer, channels, mean: channels.map((c) => hunt.mean[layer][c]) }) });
  const example = hunt && top[0] && net ? passMini(net, net.stages[6], hunt.scenes[top[0].scene].img) : null;
  const totals = useMemo(() => {
    const t = [0, 0, 0];
    if (hunt) for (const s of make(TESTS, 5031)) for (const q of s.shapes) t[q.kind]++;
    return t;
  }, [hunt]);
  const test = off?.key === String(layer) ? off : null;

  return (
    <DemoFrame title="What did this feature learn?" subtitle="Nobody named the features of this network. To find out what one of them does, search for the picture pieces that excite it most, then switch it off and see what breaks.">
      <div data-demo="feature-hunt" data-ready={!!hunt} data-kinds={kinds.join(",")} data-without={test?.found.join(",") ?? ""} data-base={base?.join(",") ?? ""} className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {!hunt && (
            <Button primary onClick={() => void search()} disabled={!net || done > 0}>
              {done ? `Searching … ${done} of ${PICTURES}` : `Search ${PICTURES} pictures`}
            </Button>
          )}
          <Choice
            label="Layer"
            options={[[0, "1"], [1, "2"], [2, "3"], [3, "4"]]}
            value={layer}
            onChange={(v) => {
              setLayer(v);
              setChannel(0);
            }}
          />
          <label className="flex items-center gap-2 text-sm">
            Feature
            <input type="range" min={0} max={(net?.layers[layer].out ?? 40) - 1} step={1} value={channel} onChange={(e) => setChannel(Number(e.target.value))} aria-label="Feature" />
            <span className="font-mono">
              {channel + 1} of {net?.layers[layer].out ?? 40}
            </span>
          </label>
          {failed && <span className="text-sm text-rose-300">The network could not be loaded.</span>}
        </div>
        {hunt && net ? (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-semibold">
                The nine pieces that excite feature {channel + 1} of layer {layer + 1} most
              </p>
              <div className="grid grid-cols-3 gap-2">
                {pieces.map((q, i) => (
                  <ShapeView key={i} img={q} side={SEES[layer]} dets={[]} size={140} title={`Piece ${i + 1}, strength ${top[i].value.toFixed(1)}`} />
                ))}
              </div>
              <p className="mt-2 text-sm text-foreground/80">
                Each piece is {SEES[layer]} × {SEES[layer]} pixels, all that one cell of this layer can see. At these places there {kinds[0] + kinds[1] + kinds[2] === 1 ? "is" : "are"}:{" "}
                {[...KINDS.map((k, i) => (kinds[i] ? `${kinds[i]} × ${k}` : "")), kinds[3] ? `${kinds[3]} × background` : ""].filter(Boolean).join(", ")}.{" "}
                {Math.max(...kinds.slice(0, 3)) >= SPECIAL ? <strong>A specialist for {KINDS[kinds.indexOf(Math.max(...kinds.slice(0, 3)))]}s.</strong> : "No clear favourite: it reacts to something that several shapes share."}
              </p>
              <div className="mt-3 text-sm">
                <p className="mb-1.5 font-semibold">Specialists of layer {layer + 1}</p>
                {special.map((list, k) => (
                  <div key={k} className="mb-1.5 grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-1.5">
                    <span className="font-semibold" style={{ color: KIND_COLORS[k] }}>
                      {KINDS[k]}s
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                    {list.length ? (
                      list.map((c) => (
                        <button key={c} type="button" aria-label={`Feature ${c + 1}`} aria-pressed={c === channel} onClick={() => setChannel(c)} className={`min-w-8 rounded border px-1.5 py-0.5 font-mono ${c === channel ? "border-accent bg-accent text-white" : "border-border bg-soft hover:bg-soft-strong"}`}>
                          {c + 1}
                        </button>
                      ))
                    ) : (
                      <span className="text-foreground/75">none</span>
                    )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {example && (
                <div>
                  <p className="mb-2 text-sm font-semibold">The picture with the strongest piece, and this feature’s map of it</p>
                  <div className="grid grid-cols-2 gap-3">
                    <ShapeView img={hunt.scenes[top[0].scene].img} side={MINI_SIDE} dets={[]} size={224} title="The picture with the strongest piece" />
                    <MapView data={example.maps[layer]} at={channel} n={example.sides[layer]} lo={-0.3} hi={Math.max(0.5, top[0].value)} title="The map of this feature" />
                  </div>
                </div>
              )}
              <div>
                <p className="mb-2 text-sm font-semibold">Is it important? Switch it off and test {TESTS} new pictures.</p>
                <div className="flex flex-wrap gap-2">
                  <Button primary onClick={() => without([channel], `feature ${channel + 1}`)}>
                    Only feature {channel + 1}
                  </Button>
                  {special.map(
                    (list, k) =>
                      list.length > 1 && (
                        <Button key={k} onClick={() => without(list, `the ${list.length} ${KINDS[k]} specialists`)}>
                          All {list.length} {KINDS[k]} specialists
                        </Button>
                      ),
                  )}
                </div>
                <div className="mt-3 space-y-2 text-sm">
                  {KINDS.map((k, i) => (
                    <div key={k} className="grid grid-cols-[4.5rem_minmax(0,1fr)_7.5rem] items-center gap-3">
                      <span style={{ color: KIND_COLORS[i] }} className="font-semibold">
                        {k}s
                      </span>
                      <span className="relative h-4 overflow-hidden rounded bg-soft-strong">
                        <span className="absolute inset-y-0 left-0 rounded opacity-35" style={{ width: `${(100 * (base?.[i] ?? 0)) / Math.max(1, totals[i])}%`, backgroundColor: KIND_COLORS[i] }} />
                        <span className="absolute inset-y-0 left-0 rounded" style={{ width: `${(100 * ((test?.found ?? base)?.[i] ?? 0)) / Math.max(1, totals[i])}%`, backgroundColor: KIND_COLORS[i] }} />
                      </span>
                      <span className="text-right font-mono">
                        {test ? `${base?.[i]} → ${test.found[i]}` : base?.[i]} of {totals[i]}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-sm text-foreground/80">{test ? `Without ${test.name} of layer ${layer + 1}. Pale: found before. Wrong boxes: ${base?.[3]} → ${test.found[3]}. “Off” means that the map always shows its average value.` : `Shapes found with all features working. Wrong boxes: ${base?.[3]}.`}</p>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-foreground/80">The search runs the small trained YOLO over {PICTURES} pictures it has never seen, and remembers where every feature answered most strongly.</p>
        )}
      </div>
    </DemoFrame>
  );
}
