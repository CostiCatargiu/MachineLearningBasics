"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { useTheme } from "@/lib/useTheme";
import { Button, DemoFrame } from "./ui";
import { Stat } from "./gen/controls";
import { decode, nms } from "../playground/live/postprocess";
import { COCO_CLASSES, PhotoBar, SIDE, SaveButton, classColor, label, mapCanvas, usePhotoLook } from "./inside/XrayKit";
import type { MapName } from "./inside/xrayEngine";

type StageId = "input" | MapName | "answer";
/** sees: the largest area one cell can depend on; uses: the area with 90 % of its influence, measured on the four sample photos. */
type Stage = { id: StageId; name: string; part: string; cells?: number; maps?: number; stride?: number; sees?: number; uses?: number; text: string };
const STAGES: Stage[] = [
  { id: "input", name: "Photo", part: "Input", text: "The photo is shrunk until its longer side is 416 pixels, and the rest of the 416 × 416 square is filled with grey (cut off here). This is all the network ever gets." },
  { id: "stem", name: "Stem", part: "Backbone", cells: 208, maps: 16, stride: 2, sees: 6, uses: 5, text: "The first convolution. Its maps still look like the photo: edges, bright spots, colours." },
  { id: "stage2", name: "Stage 2", part: "Backbone", cells: 104, maps: 32, stride: 4, sees: 18, uses: 13, text: "Edges are combined into corners, lines and simple textures." },
  { id: "stage3", name: "Stage 3", part: "Backbone", cells: 52, maps: 64, stride: 8, sees: 74, uses: 33, text: "Small parts and patterns. Many maps already ignore most of the photo." },
  { id: "stage4", name: "Stage 4", part: "Backbone", cells: 26, maps: 128, stride: 16, sees: 186, uses: 87, text: "Larger parts. The place is coarse now, but the meaning is richer." },
  { id: "stage5", name: "Stage 5", part: "Backbone", cells: 13, maps: 256, stride: 32, sees: 666, uses: 349, text: "The deepest maps: only 13 × 13 cells, and each one takes in most of the photo." },
  { id: "neck4", name: "Neck, on the way up", part: "Neck", cells: 26, maps: 128, stride: 16, sees: 714, uses: 337, text: "The coarse maps are enlarged and mixed with stage 4: meaning meets position." },
  { id: "p3", name: "P3", part: "For the head", cells: 52, maps: 64, stride: 8, sees: 738, uses: 305, text: "The finest map the head reads. Its 2,704 cells look for small objects." },
  { id: "p4", name: "P4", part: "For the head", cells: 26, maps: 128, stride: 16, sees: 786, uses: 307, text: "676 cells for medium objects." },
  { id: "p5", name: "P5", part: "For the head", cells: 13, maps: 256, stride: 32, sees: 882, uses: 331, text: "169 cells for large objects." },
  { id: "answer", name: "Boxes", part: "Answer", text: "The head turned every cell of P3, P4 and P5 into a box, a score and a class. After non-maximum suppression these are left." },
];
const PX = 2;
const SHOWN = 12;

/** Follows a photo through a real detector: every stage, its strongest maps, and what one cell can see. */
export function YoloXrayDemo() {
  const p = usePhotoLook(true, "sidewalk");
  const [stage, setStage] = useState(0);
  const [pick, setPick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const light = useTheme() === "light";
  const canvas = useRef<HTMLCanvasElement>(null);
  const s = STAGES[stage];
  const maps = p.look?.maps ?? null;
  const f = maps && s.id !== "input" && s.id !== "answer" ? maps[s.id] : null;

  // the maps with the strongest contrast, best first: a map that is the same everywhere says nothing about this photo (the rim is left out: the grey border makes false edges there)
  const best = useMemo(() => {
    if (!f || !p.photo) return [];
    const n = f.side;
    const cell = SIDE / n;
    const cols = Math.floor(p.photo.w / cell);
    const rows = Math.floor(p.photo.h / cell);
    return Array.from({ length: f.channels }, (_, c) => {
      let sum = 0;
      let sq = 0;
      let lo = Infinity;
      let hi = -Infinity;
      for (let y = 1; y < rows - 1; y++)
        for (let x = 1; x < cols - 1; x++) {
          const v = f.data[c * n * n + y * n + x];
          sum += v;
          sq += v * v;
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      const k = (rows - 2) * (cols - 2);
      return { c, lo, hi, spread: Math.sqrt(Math.max(0, sq / k - (sum / k) ** 2)) };
    })
      .sort((a, b) => b.spread - a.spread)
      .slice(0, SHOWN);
  }, [f, p.photo]);
  const thumbs = useMemo(() => (f ? best.map((b) => mapCanvas(f.data, b.c * f.side * f.side, f.side, b.lo, b.hi).toDataURL()) : []), [f, best]);
  const boxes = useMemo(() => (p.look ? nms(decode(p.look.out, SIDE, 0.3), 0.45) : []), [p.look]);
  const chosen = best[Math.min(pick, best.length - 1)];

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !p.photo) return;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(p.photo.canvas, 0, 0, SIDE * PX, SIDE * PX);
    if (f && chosen) {
      ctx.fillStyle = light ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, SIDE * PX, SIDE * PX);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.72;
      ctx.drawImage(mapCanvas(f.data, chosen.c * f.side * f.side, f.side, chosen.lo, chosen.hi), 0, 0, SIDE * PX, SIDE * PX);
      ctx.globalAlpha = 1;
    }
    if (s.stride && spot) {
      const st = s.stride;
      const cx = (Math.floor(spot.x / st) + 0.5) * st;
      const cy = (Math.floor(spot.y / st) + 0.5) * st;
      const square = (side: number, color: string, dash: number[], width: number) => {
        ctx.setLineDash(dash);
        ctx.lineWidth = width + 3;
        ctx.strokeStyle = "rgba(0,0,0,0.6)";
        ctx.strokeRect((cx - side / 2) * PX, (cy - side / 2) * PX, side * PX, side * PX);
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.strokeRect((cx - side / 2) * PX, (cy - side / 2) * PX, side * PX, side * PX);
        ctx.setLineDash([]);
      };
      square(s.sees ?? 0, "#ffffff", [10, 8], 3);
      square(s.uses ?? 0, "#4ade80", [], 4);
      square(st, "#22d3ee", [], 4);
    }
    if (s.id === "answer") {
      for (const b of boxes) {
        ctx.lineWidth = 5;
        ctx.strokeStyle = classColor(b.cls);
        ctx.strokeRect(b.x1 * PX, b.y1 * PX, (b.x2 - b.x1) * PX, (b.y2 - b.y1) * PX);
      }
      for (const b of boxes) label(ctx, `${COCO_CLASSES[b.cls]} ${b.score.toFixed(2)}`, b.x1 * PX - 2, b.y1 * PX, classColor(b.cls), 24);
    }
  }, [p.photo, f, chosen, s, spot, boxes, light]);

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => (stage < STAGES.length - 1 ? setStage(stage + 1) : setPlaying(false)), 1500);
    return () => clearTimeout(id);
  }, [playing, stage]);

  const ready = !!p.look;
  const go = (i: number) => {
    setPlaying(false);
    setPick(0);
    setStage(i);
  };
  const click = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSpot({ x: ((e.clientX - r.left) / r.width) * (p.photo?.w ?? SIDE), y: ((e.clientY - r.top) / r.height) * (p.photo?.h ?? SIDE) });
  };

  return (
    <DemoFrame title="X-ray of a real YOLO" subtitle="YOLOX-nano, a published YOLO with 0.9 million weights, runs in your browser. Follow one photo through all of its stages, in a single pass.">
      <div data-demo="yolo-xray" data-ready={ready} data-stage={s.id} className="space-y-4">
        <PhotoBar state={p} />
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Stages of the network">
          {STAGES.map((q, i) => (
            <button
              key={q.id}
              type="button"
              aria-pressed={i === stage}
              disabled={!ready && i > 0}
              onClick={() => go(i)}
              className={`rounded-lg border px-2.5 py-1 text-left text-sm disabled:opacity-40 ${i === stage ? "border-accent bg-accent text-white" : "border-border bg-soft hover:bg-soft-strong"}`}
            >
              <span className={`block text-xs ${i === stage ? "text-white/85" : "text-foreground/70"}`}>{q.part}</span>
              <span className="font-medium">{q.name}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            primary={ready}
            disabled={!ready}
            onClick={() => {
              if (!playing && stage === STAGES.length - 1) setStage(0);
              setPick(0);
              setPlaying(!playing);
            }}
          >
            {playing ? "Pause" : "Play the pass"}
          </Button>
          <Button onClick={() => setSpot({ x: (p.photo?.w ?? SIDE) * 0.5, y: (p.photo?.h ?? SIDE) * 0.5 })} disabled={!ready}>
            Show what one cell sees
          </Button>
          {spot && <Button onClick={() => setSpot(null)}>Hide the cell</Button>}
          {ready && <SaveButton canvas={() => canvas.current} name={`yolox-nano-${s.id}`} />}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <canvas ref={canvas} width={(p.photo?.w ?? SIDE) * PX} height={(p.photo?.h ?? SIDE) * PX} onClick={click} role="img" aria-label={`The photo with the stage ${s.name}`} className="mx-auto block h-auto max-h-[34rem] w-auto max-w-full cursor-crosshair rounded-xl border border-border" />
          <div className="space-y-3">
            <p className="text-sm">
              <strong>{s.name}.</strong> {s.text}
            </p>
            {s.stride ? (
              <>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-2">
                  <Stat label="Cells">
                    {s.cells} × {s.cells}
                  </Stat>
                  <Stat label="Maps">{s.maps}</Stat>
                  <Stat label="One cell covers">
                    {s.stride} × {s.stride} px
                  </Stat>
                </div>
                <p className="text-sm">
                  {spot ? (
                    <>
                      <strong style={{ color: "#22d3ee" }}>Blue</strong>: the cell. <strong className="text-emerald-300">Green</strong>: about {s.uses} pixels wide, where 90 % of its influence comes from.{" "}
                      {(s.sees ?? 0) > SIDE ? `In theory it could depend on ${s.sees} pixels, more than the whole photo.` : `White, dashed: the ${s.sees} pixels it can depend on at most.`}
                    </>
                  ) : (
                    "Click the photo to pick a cell and see which part of the photo it depends on."
                  )}
                </p>
                {f ? (
                  <div>
                    <p className="mb-2 text-sm text-foreground/80">The {best.length} maps with the most contrast for this photo. Dark: nothing found; yellow: found. Click one.</p>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {best.map((b, i) => (
                        <button key={b.c} type="button" aria-pressed={i === pick} onClick={() => setPick(i)} className={`overflow-hidden rounded-lg border-2 ${i === pick ? "border-accent" : "border-transparent hover:border-border"}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={thumbs[i]} alt={`Map ${b.c + 1} of ${s.name}`} className="block aspect-square w-full" style={{ imageRendering: "pixelated" }} />
                          <span className="block text-center text-xs">{b.c + 1}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-foreground/75">Start the network to see its maps.</p>
                )}
              </>
            ) : s.id === "answer" ? (
              <>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
                  <Stat label="Predictions">3,549</Stat>
                  <Stat label="Boxes left">{boxes.length}</Stat>
                  <Stat label="Time for the pass">{p.look ? `${Math.round(p.look.ms)} ms` : "–"}</Stat>
                </div>
                <p className="text-sm text-foreground/80">The photo went through the network once. All boxes and all classes came out together; nothing was cut out or looked at a second time.</p>
              </>
            ) : (
              <p className="text-sm text-foreground/80">{ready ? "Press Play the pass, or pick a stage." : "Press Start the network. Then pick a stage or let the pass play."}</p>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
