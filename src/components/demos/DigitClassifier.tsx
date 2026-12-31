"use client";

import { asset } from "@/lib/site";
import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { DemoFrame, Button } from "./ui";
import { forward, parseModel } from "./digit/model";
import type { CnnModel, ModelJson } from "./digit/model";
import { decodeSample, preprocess } from "./digit/preprocess";
import { PixelMap } from "./digit/PixelMap";

const SIZE = 280; // drawing canvas resolution
const STROKE = 22;
const THROTTLE_MS = 100;
const EXAMPLE_ORDER = [3, 7, 1, 8, 0, 5, 2, 9, 4, 6];

type Sample = { label: number; pixels: string };

function getCtx(cv: HTMLCanvasElement) {
  return cv.getContext("2d", { willReadFrequently: true });
}

function fillBlack(cv: HTMLCanvasElement) {
  const ctx = getCtx(cv);
  if (!ctx) return;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, SIZE, SIZE);
}

function paintStroke(cv: HTMLCanvasElement, from: { x: number; y: number }, to: { x: number; y: number }) {
  const ctx = getCtx(cv);
  if (!ctx) return;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = STROKE;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  // A zero-length segment draws nothing, so nudge it to get a round dot.
  ctx.lineTo(to.x + (from.x === to.x && from.y === to.y ? 0.01 : 0), to.y);
  ctx.stroke();
}

/** Draws a 28 x 28 image (0..1) onto the big canvas, upscaled with smoothing. */
function paintImage(cv: HTMLCanvasElement, x: Float32Array) {
  const ctx = getCtx(cv);
  const small = document.createElement("canvas");
  small.width = 28;
  small.height = 28;
  const sctx = small.getContext("2d");
  if (!ctx || !sctx) return;
  const img = sctx.createImageData(28, 28);
  for (let i = 0; i < 784; i++) {
    const g = Math.round(x[i] * 255);
    img.data[i * 4] = g;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, 28, 28, 0, 0, SIZE, SIZE);
}

function pct(p: number) {
  return p >= 0.995 ? "100" : p < 0.005 ? "0" : (p * 100).toFixed(0);
}

export function DigitClassifier({
  title = "Draw a digit: a CNN reads your handwriting",
  subtitle = "Draw a digit from 0 to 9 in the black box. The network guesses while you draw. Below you can see what its two convolution layers respond to.",
  showLayers = true,
}: {
  title?: string;
  subtitle?: string;
  showLayers?: boolean;
}) {
  const [model, setModel] = useState<CnnModel | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [samples, setSamples] = useState<Sample[] | null>(null);
  const [input, setInput] = useState<Float32Array | null>(null);
  const [exampleLabel, setExampleLabel] = useState<number | null>(null);
  const [exampleNo, setExampleNo] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const lastRun = useRef(0);
  const timer = useRef<number | null>(null);
  const exampleInput = useRef<Float32Array | null>(null);

  useEffect(() => {
    if (canvasRef.current) fillBlack(canvasRef.current);
    let alive = true;
    fetch(asset("/models/mnist-cnn.json"))
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json() as Promise<ModelJson>;
      })
      .then((json) => {
        if (!alive) return;
        setModel(parseModel(json));
        setStatus("ready");
      })
      .catch(() => {
        if (alive) setStatus("error");
      });
    fetch(asset("/models/mnist-samples.json"))
      .then((r) => (r.ok ? (r.json() as Promise<{ samples: Sample[] }>) : null))
      .then((json) => {
        if (alive && json) setSamples(json.samples);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  const out = useMemo(() => (model && input ? forward(model, input) : null), [model, input]);

  const classify = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    lastRun.current = performance.now();
    const cv = canvasRef.current;
    const ctx = cv && getCtx(cv);
    if (!ctx) return;
    setInput(exampleInput.current ?? preprocess(ctx.getImageData(0, 0, SIZE, SIZE).data, SIZE, SIZE));
  };

  const scheduleClassify = () => {
    const wait = THROTTLE_MS - (performance.now() - lastRun.current);
    if (wait <= 0) classify();
    else if (timer.current === null) timer.current = window.setTimeout(classify, wait);
  };

  const pointAt = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  };

  const strokeTo = (p: { x: number; y: number }) => {
    if (canvasRef.current) paintStroke(canvasRef.current, last.current ?? p, p);
    last.current = p;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    exampleInput.current = null;
    setExampleLabel(null);
    last.current = null;
    strokeTo(pointAt(e));
    scheduleClassify();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    e.preventDefault();
    strokeTo(pointAt(e));
    scheduleClassify();
  };

  const onPointerUp = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    classify();
  };

  const clear = () => {
    if (canvasRef.current) fillBlack(canvasRef.current);
    exampleInput.current = null;
    setExampleLabel(null);
    setInput(null);
  };

  const showExample = () => {
    const cv = canvasRef.current;
    if (!samples || !cv) return;
    const s = samples[EXAMPLE_ORDER[exampleNo % EXAMPLE_ORDER.length] % samples.length];
    const x = decodeSample(s.pixels);
    paintImage(cv, x);
    exampleInput.current = x;
    setExampleLabel(s.label);
    setExampleNo((n) => n + 1);
    setInput(x);
  };

  const probs = out?.probs;
  const digit = out?.digit;

  return (
    <DemoFrame title={title} subtitle={subtitle}>
      <div className="flex flex-wrap items-start justify-center gap-6">
        <div className="w-full max-w-[280px]">
          <canvas
            ref={canvasRef}
            width={SIZE}
            height={SIZE}
            aria-label="Drawing area: draw a digit"
            className="block aspect-square w-full cursor-crosshair touch-none rounded-xl border border-border bg-black"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={clear}>Clear</Button>
            <Button onClick={showExample} disabled={!samples}>
              Try an example
            </Button>
          </div>
          <p className="mt-2 text-xs text-foreground/60">
            {exampleLabel !== null
              ? `A real MNIST test image. Its true label is ${exampleLabel}.`
              : "Draw with a mouse, finger or pen. Use most of the box."}
          </p>
        </div>

        <div className="flex w-full max-w-sm flex-col gap-4">
          <div className="flex items-center gap-5">
            <div>
              <p className="mb-1 text-xs text-foreground/60">What the network sees</p>
              <div className="w-[116px]">
                <PixelMap
                  data={input}
                  w={28}
                  h={28}
                  mode="gray"
                  size={116}
                  title="28 by 28 input image"
                  className="rounded-md border-2 border-border bg-black"
                />
              </div>
              <p className="mt-1 text-[11px] text-foreground/50">28 × 28 pixels</p>
            </div>
            <div className="flex-1 text-center">
              <p className="text-xs text-foreground/60">Prediction</p>
              <div className="font-mono text-7xl leading-tight font-bold text-accent" data-testid="digit-prediction">
                {digit ?? "?"}
              </div>
              <p className="text-xs text-foreground/60">
                {status === "loading"
                  ? "Loading the network..."
                  : status === "error"
                    ? "Could not load the network."
                    : probs && digit !== undefined
                      ? `${pct(probs[digit])}% sure`
                      : "Waiting for a drawing"}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-inset p-3">
            <p className="mb-2 text-xs text-foreground/60">Probability for each digit (softmax output)</p>
            <div className="flex gap-1.5">
              {Array.from({ length: 10 }, (_, k) => {
                const p = probs ? probs[k] : 0;
                return (
                  <div key={k} className="flex flex-1 flex-col items-center">
                    <span className="h-4 font-mono text-[10px] text-foreground/60">{probs ? pct(p) : ""}</span>
                    <div className="flex h-20 w-full items-end rounded-sm bg-soft">
                      <div
                        className={`w-full rounded-sm transition-[height] duration-150 ${k === digit ? "bg-accent" : "bg-accent-2/60"}`}
                        style={{ height: `${Math.max(probs ? 2 : 0, p * 100)}%` }}
                      />
                    </div>
                    <span
                      className={`mt-1 font-mono text-sm ${k === digit ? "font-bold text-accent" : "text-foreground/70"}`}
                    >
                      {k}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {showLayers && (
        <div className="mt-6 grid gap-4">
          <div className="rounded-xl bg-inset p-4">
            <p className="text-sm font-semibold">Layer 1: 8 filters look for edges and strokes</p>
            <p className="mt-0.5 text-xs text-foreground/60">
              Top row: each 5 × 5 filter (cyan weights are positive, pink are negative). Bottom row: where that filter
              responds on your digit (24 × 24, after ReLU, bright means strong).
            </p>
            <div className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-8">
              {Array.from({ length: 8 }, (_, f) => (
                <div key={f} className="flex flex-col items-center gap-1.5">
                  <PixelMap
                    data={model?.conv1W ?? null}
                    offset={f * 25}
                    w={5}
                    h={5}
                    mode="diverging"
                    size={40}
                    title={`Filter ${f + 1}`}
                    className="border border-border bg-soft"
                  />
                  <PixelMap
                    data={out?.conv1 ?? null}
                    offset={f * 576}
                    w={24}
                    h={24}
                    mode="heat"
                    size={72}
                    title={`Feature map ${f + 1}`}
                    className="border border-border bg-black"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-inset p-4">
            <p className="text-sm font-semibold">Layer 2: 16 filters combine them into parts</p>
            <p className="mt-0.5 text-xs text-foreground/60">
              Each map (8 × 8) mixes all 8 maps of layer 1 after pooling. The maps are smaller, but each pixel sees a
              larger part of the digit.
            </p>
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {Array.from({ length: 16 }, (_, f) => (
                <div key={f} className="flex justify-center">
                  <PixelMap
                    data={out?.conv2 ?? null}
                    offset={f * 64}
                    w={8}
                    h={8}
                    mode="heat"
                    size={56}
                    title={`Layer 2 map ${f + 1}`}
                    className="border border-border bg-black"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <p className="mt-4 text-xs text-foreground/60">
        {model
          ? `Trained on ${model.trainImages.toLocaleString("en-US")} MNIST images. Test accuracy: ${(model.testAccuracy * 100).toFixed(1)}% on 10,000 test images. ${model.paramCount.toLocaleString("en-US")} parameters, running in your browser.`
          : status === "error"
            ? "The network weights could not be loaded."
            : "Loading the network weights..."}
      </p>
    </DemoFrame>
  );
}
