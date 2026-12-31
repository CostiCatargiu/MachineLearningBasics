"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Button, DemoFrame, seeded } from "./ui";
import { Choice } from "./gen/controls";
import { load, runVit, toPatches, unpack } from "./gen/nn";
import type { PackedWeights, Weights } from "./gen/nn";
import { decodeSample, preprocess } from "./digit/preprocess";

const SIZE = 280;
type Model = { accuracy: number; accuracyNoPositions: number; positions: PackedWeights; none: PackedWeights };
type Look = "0" | "1" | "all";
const ORDER = [5, 2, 7, 3, 8, 4, 0, 9, 6, 1];

/** Rows of patches in a random order, the same every time. */
function shuffled() {
  const r = seeded(5);
  const p = Array.from({ length: 49 }, (_, i) => i);
  for (let i = 48; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return p;
}
const PERM = shuffled();

/** A small vision transformer reads a drawn digit; the picture shows which patches the class token looks at. */
export function VitDigitDemo() {
  const [w, setW] = useState<{ positions: Weights; none: Weights } | null>(null);
  const [failed, setFailed] = useState(false);
  const [samples, setSamples] = useState<{ label: number; pixels: string }[]>([]);
  const [img, setImg] = useState<Float32Array | null>(null);
  const [truth, setTruth] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const [mix, setMix] = useState(false);
  const [positions, setPositions] = useState(true);
  const [layer, setLayer] = useState<Look>("1");
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const stage = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let alive = true;
    load<Model>("/models/tiny-vit.json").then(
      (j) => alive && setW({ positions: unpack(j.positions), none: unpack(j.none) }),
      () => alive && setFailed(true),
    );
    load<{ samples: { label: number; pixels: string }[] }>("/models/mnist-samples.json").then(
      (j) => {
        if (!alive) return;
        setSamples(j.samples);
        const s = j.samples[ORDER[0]];
        setImg(decodeSample(s.pixels));
        setTruth(s.label);
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, []);

  const patches = useMemo(() => {
    if (!img) return null;
    const p = toPatches(img);
    if (!mix) return p;
    const q = new Float32Array(784);
    PERM.forEach((from, to) => q.set(p.subarray(from * 16, from * 16 + 16), to * 16));
    return q;
  }, [img, mix]);
  const run = useMemo(() => (w && patches ? runVit(positions ? w.positions : w.none, patches) : null), [w, patches, positions]);
  // the class token's weights on the 49 patches, averaged over the four heads (and over the layers for "all")
  const weights = useMemo(() => {
    if (!run) return null;
    const layers = layer === "all" ? [0, 1] : [Number(layer)];
    const out = new Array<number>(49).fill(0);
    for (const l of layers) for (const h of run.att[l]) for (let i = 0; i < 49; i++) out[i] += h[0][i + 1] / layers.length / 4;
    return out;
  }, [run, layer]);
  const top = run ? run.probs.indexOf(Math.max(...run.probs)) : null;

  useEffect(() => {
    const ctx = stage.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 420, 420);
    if (!patches) return;
    const max = weights ? Math.max(...weights) : 1;
    for (let p = 0; p < 49; p++) {
      const px = (p % 7) * 60;
      const py = Math.floor(p / 7) * 60;
      for (let i = 0; i < 16; i++) {
        const g = Math.round(patches[p * 16 + i] * 255);
        if (!g) continue;
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(px + (i % 4) * 15, py + Math.floor(i / 4) * 15, 15.5, 15.5);
      }
      if (weights) {
        ctx.fillStyle = `rgba(251, 191, 36, ${0.75 * (weights[p] / max)})`;
        ctx.fillRect(px, py, 60, 60);
      }
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.strokeRect(px + 0.5, py + 0.5, 59, 59);
    }
  }, [patches, weights]);

  const ctx = () => canvas.current?.getContext("2d", { willReadFrequently: true }) ?? null;
  const at = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const b = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - b.left) / b.width) * SIZE, ((e.clientY - b.top) / b.height) * SIZE];
  };
  const stroke = (p: [number, number]) => {
    const c = ctx();
    if (!c) return;
    const from = last.current ?? p;
    c.strokeStyle = "#fff";
    c.lineWidth = 22;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(p[0] + 0.01, p[1]);
    c.stroke();
    last.current = p;
    setTruth(null);
    setImg(preprocess(c.getImageData(0, 0, SIZE, SIZE).data, SIZE, SIZE));
  };
  const clear = () => {
    const c = ctx();
    if (c) {
      c.fillStyle = "#000";
      c.fillRect(0, 0, SIZE, SIZE);
    }
  };
  const next = () => {
    if (!samples.length) return;
    clear();
    const s = samples[ORDER[(turn + 1) % 10]];
    setTurn(turn + 1);
    setImg(decodeSample(s.pixels));
    setTruth(s.label);
  };

  return (
    <DemoFrame title="A vision transformer reads a digit, patch by patch" subtitle="49 patches of 4 × 4 pixels, two blocks, four heads and 19,402 weights, trained on 8,500 digits. The yellow squares are the patches that the class token looks at before it decides.">
      <div data-demo="vit-digit" className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button primary onClick={next} disabled={!samples.length}>
            Next example
          </Button>
          <Choice<Look> label="Attention of" options={[["0", "block 1"], ["1", "block 2"], ["all", "both"]]} value={layer} onChange={setLayer} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={mix} onChange={(e) => setMix(e.target.checked)} />
            Shuffle the patches
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={positions} onChange={(e) => setPositions(e.target.checked)} />
            Position information
          </label>
        </div>
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,15rem)_minmax(0,20rem)_minmax(0,1fr)]">
          <div>
            <p className="mb-1 text-sm font-semibold">Draw your own</p>
            <canvas
              ref={(e) => {
                const first = !canvas.current;
                canvas.current = e;
                if (e && first) clear();
              }}
              width={SIZE}
              height={SIZE}
              aria-label="Drawing area: draw a digit"
              className="block aspect-square w-full cursor-crosshair touch-none rounded-xl border border-border bg-black"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = null;
                stroke(at(e));
              }}
              onPointerMove={(e) => e.buttons === 1 && last.current && stroke(at(e))}
              onPointerUp={() => (last.current = null)}
            />
            <div className="mt-2">
              <Button
                onClick={() => {
                  clear();
                  setImg(null);
                  setTruth(null);
                }}
              >
                Clear
              </Button>
            </div>
          </div>
          <div>
            <p className="mb-1 text-sm font-semibold">What the model gets: 49 patches</p>
            <canvas ref={stage} width={420} height={420} role="img" aria-label="The digit cut into 49 patches, with the attention of the class token in yellow" className="block aspect-square w-full rounded-xl border border-border" />
          </div>
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="mb-1 text-sm font-semibold">Its answer</p>
            <p className="flex items-baseline gap-3" aria-live="polite">
              <span className="text-6xl leading-none font-bold text-accent" data-vit-answer={top ?? ""}>
                {top ?? "?"}
              </span>
              <span className="text-sm">
                {failed ? "The model could not be loaded." : run && top !== null ? `${Math.round(run.probs[top] * 100)} % sure` : "Draw a digit."}
                {truth !== null && top !== null && <b className={`block ${truth === top ? "text-emerald-300" : "text-rose-300"}`}>{truth === top ? "right" : `wrong, it is a ${truth}`}</b>}
              </span>
            </p>
            <div className="mt-3 flex flex-col gap-1">
              {Array.from({ length: 10 }, (_, d) => (
                <div key={d} className="grid grid-cols-[1rem_minmax(0,1fr)_2.6rem] items-center gap-2 text-sm">
                  <span className="font-mono">{d}</span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-soft-strong">
                    <span className={`block h-full rounded-full ${d === top ? "bg-accent" : "bg-accent-2/60"}`} style={{ width: `${(run?.probs[d] ?? 0) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{Math.round((run?.probs[d] ?? 0) * 100)} %</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className="rounded-lg border border-border bg-soft px-3 py-2 text-sm">
          On 1,500 test digits: <b>{positions ? (mix ? "18.3 %" : "97.5 %") : "74.4 %"}</b> right{" "}
          {positions ? (mix ? "with shuffled patches. The positions now tell the model something false." : "with the patches in order.") : "without position information, in any order of the patches: the model only knows which pieces there are."}
        </p>
      </div>
    </DemoFrame>
  );
}
