"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, DemoFrame } from "./ui";
import { Choice, Stat } from "./gen/controls";
import { decode, iou, nms } from "../playground/live/postprocess";
import type { Cand } from "../playground/live/postprocess";
import { COCO_CLASSES, PhotoBar, SIDE, SaveButton, classColor, heat, label, usePhotoLook } from "./inside/XrayKit";
import { xrayLook } from "./inside/useXray";

const PX = 2;
const STEP = 32;
const N = SIDE / STEP;
type Cover = 48 | 80 | 112;
type Result = { key: string; score: (number | null)[]; done: number; total: number };

/** Covers the photo piece by piece and measures how much a detection suffers: a map of what the network needs. */
export function YoloLookDemo() {
  const p = usePhotoLook(true, "sidewalk");
  const [pick, setPick] = useState(0);
  const [cover, setCover] = useState<Cover>(80);
  const [res, setRes] = useState<Result | null>(null);
  const [running, setRunning] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef(0);
  const boxes = useMemo(() => (p.look ? nms(decode(p.look.out, SIDE, 0.3), 0.45).slice(0, 6) : []), [p.look]);
  const target: Cand | undefined = boxes[Math.min(pick, boxes.length - 1)];
  const key = `${p.id}-${pick}-${cover}`;
  const now = res?.key === key ? res : null;
  useEffect(
    () => () => {
      run.current++;
    },
    [],
  );
  const stop = () => {
    run.current++;
    setRunning(false);
  };

  const measure = async () => {
    if (!p.photo || !target) return;
    const mine = ++run.current;
    const { rgba, w, h } = p.photo;
    const spots: number[] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x * STEP < w && y * STEP < h) spots.push(y * N + x);
    // from the object outwards, so the interesting part appears first
    const cx = (target.x1 + target.x2) / 2;
    const cy = (target.y1 + target.y2) / 2;
    const far = (i: number) => Math.hypot(((i % N) + 0.5) * STEP - cx, (Math.floor(i / N) + 0.5) * STEP - cy);
    spots.sort((a, b) => far(a) - far(b));
    const score: (number | null)[] = Array(N * N).fill(null);
    setRunning(true);
    setRes({ key, score: [...score], done: 0, total: spots.length });
    for (let q = 0; q < spots.length; q++) {
      const i = spots[q];
      const mx = ((i % N) + 0.5) * STEP;
      const my = (Math.floor(i / N) + 0.5) * STEP;
      const copy = new Uint8ClampedArray(rgba);
      for (let y = Math.max(0, my - cover / 2); y < Math.min(h, my + cover / 2); y++)
        for (let x = Math.max(0, mx - cover / 2); x < Math.min(w, mx + cover / 2); x++) {
          const at = 4 * (y * SIDE + x);
          copy[at] = copy[at + 1] = copy[at + 2] = 114;
        }
      try {
        const r = await xrayLook(copy, false);
        if (mine !== run.current) return;
        score[i] = decode(r.out, SIDE, 0.01).reduce((m, b) => (b.cls === target.cls && iou(b, target) > 0.4 ? Math.max(m, b.score) : m), 0);
      } catch {
        return setRunning(false);
      }
      setRes({ key, score: [...score], done: q + 1, total: spots.length });
    }
    setRunning(false);
  };

  const drops = now && target ? now.score.map((s) => (s === null ? null : Math.max(0, target.score - s) / target.score)) : null;
  const worst = drops ? drops.reduce<number>((m, d, i) => (d !== null && d > (drops[m] ?? -1) ? i : m), 0) : 0;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !p.photo) return;
    ctx.drawImage(p.photo.canvas, 0, 0, SIDE * PX, SIDE * PX);
    const c = STEP * PX;
    drops?.forEach((d, i) => {
      if (d === null) return;
      const [r, g, b] = heat(d);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.25 + 0.5 * d})`;
      ctx.fillRect((i % N) * c, Math.floor(i / N) * c, c, c);
    });
    if (drops && !running && now?.done) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#ffffff";
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(((worst % N) + 0.5) * c - (cover * PX) / 2, (Math.floor(worst / N) + 0.5) * c - (cover * PX) / 2, cover * PX, cover * PX);
      ctx.setLineDash([]);
    }
    if (target) {
      ctx.lineWidth = 5;
      ctx.strokeStyle = classColor(target.cls);
      ctx.strokeRect(target.x1 * PX, target.y1 * PX, (target.x2 - target.x1) * PX, (target.y2 - target.y1) * PX);
      label(ctx, `${COCO_CLASSES[target.cls]} ${target.score.toFixed(2)}`, target.x1 * PX - 2, target.y1 * PX, classColor(target.cls), 24);
    }
  });
  // which share of the loss lies inside the box
  const inside = useMemo(() => {
    if (!now || !target) return null;
    let a = 0;
    let all = 0;
    now.score.forEach((s, i) => {
      if (s === null) return;
      const d = Math.max(0, target.score - s);
      const x = ((i % N) + 0.5) * STEP;
      const y = (Math.floor(i / N) + 0.5) * STEP;
      all += d;
      if (x > target.x1 && x < target.x2 && y > target.y1 && y < target.y2) a += d;
    });
    return all ? a / all : null;
  }, [now, target]);

  return (
    <DemoFrame title="What does it need to see?" subtitle="A grey square covers one piece of the photo after another, and the real network looks again each time. Where the score falls most, the network needed that piece.">
      <div data-demo="yolo-look" data-ready={!!p.look} data-done={now && !running ? now.done : ""} className="space-y-4">
        <PhotoBar state={p} />
        {boxes.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Choice
              label="Object"
              options={boxes.map((b, i) => [i, `${COCO_CLASSES[b.cls]} ${b.score.toFixed(2)}`])}
              value={Math.min(pick, boxes.length - 1)}
              onChange={(v) => {
                stop();
                setPick(v);
              }}
            />
            <Choice<Cover>
              label="Size of the cover"
              options={[[48, "small"], [80, "medium"], [112, "large"]]}
              value={cover}
              onChange={(v) => {
                stop();
                setCover(v);
              }}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button primary={!!target} disabled={!target} onClick={() => (running ? stop() : void measure())}>
            {running ? "Stop" : "Cover the photo piece by piece"}
          </Button>
          {now && !running && <SaveButton canvas={() => canvas.current} name="yolo-needs" />}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <canvas ref={canvas} width={(p.photo?.w ?? SIDE) * PX} height={(p.photo?.h ?? SIDE) * PX} role="img" aria-label="The photo; bright squares are the pieces the detection depends on" className="mx-auto block h-auto max-h-[34rem] w-auto max-w-full rounded-xl border border-border" />
          <div className="space-y-3 text-sm">
            {now && target ? (
              <>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
                  <Stat label="Passes">
                    {now.done} <span className="text-sm font-normal">of {now.total}</span>
                  </Stat>
                  <Stat label="Score, nothing covered">{target.score.toFixed(2)}</Stat>
                  <Stat label="Lowest score" tone="bad">
                    {Math.min(...now.score.map((s) => s ?? 1)).toFixed(2)}
                  </Stat>
                </div>
                <div>
                  <div className="h-3 rounded" style={{ background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map((v) => `rgb(${heat(v).join(",")})`).join(", ")})` }} />
                  <div className="mt-1 flex justify-between text-foreground/80">
                    <span>covering it changes nothing</span>
                    <span>the object is lost</span>
                  </div>
                </div>
                {!running && inside !== null && (
                  <p>
                    <strong>{Math.round(100 * inside)} %</strong> of all the damage comes from pieces inside the box, the rest from its surroundings. The dashed square is the cover that hurt most.
                  </p>
                )}
                <p className="text-foreground/80">Read it with care. A covered place also adds a new grey edge, and the map belongs to this photo and this object only. It shows what the answer depends on, not why.</p>
              </>
            ) : (
              <p className="text-foreground/80">{target ? "Choose an object and press the button. The network now looks at the photo more than 100 times." : p.look ? "The network found nothing in this photo with a score of at least 0.3. Try another one." : "Press Start the network first."}</p>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
