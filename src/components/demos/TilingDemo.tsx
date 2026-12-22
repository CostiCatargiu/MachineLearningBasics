"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { BLOCKS, FRAME_H, FRAME_W, MIN_SIDE, MIN_VISIBLE, MODEL_INPUT, ROADS, SCENE, mergeBoxes, runTiling } from "./small22/tiling";

const TILE_SIZES = [320, 512, 640];
const RUN_MS = 8; // example latency of one model run on a 640 input
const BUDGET_MS = 33;
const TILE_COLORS = ["#7c5cff", "#22d3ee", "#f472b6", "#fbbf24", "#34d399"];

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm transition ${on ? "bg-accent text-white" : "border border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
    >
      {children}
    </button>
  );
}

export function TilingDemo() {
  const [tile, setTile] = useState(640);
  const [overlap, setOverlap] = useState(20);
  const [withFull, setWithFull] = useState(true);
  const [merged, setMerged] = useState(false);
  const [metric, setMetric] = useState<"iou" | "ios">("iou");

  const r = useMemo(() => runTiling(tile, overlap, withFull), [tile, overlap, withFull]);
  const kept = useMemo(() => mergeBoxes(r.raw, metric), [r, metric]);
  const shown = merged ? kept : r.raw;
  const timeMs = r.runs * RUN_MS;
  const fits = timeMs <= BUDGET_MS;
  const fullScale = MODEL_INPUT / FRAME_W;
  const tileScale = MODEL_INPUT / tile;
  const smallest = SCENE.reduce((m, o) => Math.min(m, Math.min(o.w, o.h)), Infinity);
  const byFullOnly = SCENE.filter((o) => Math.min(o.w, o.h) * fullScale >= MIN_SIDE).length;
  const extra = shown.length - new Set(shown.map((b) => b.obj)).size;
  const overlapPx = Math.round((tile * overlap) / 100);

  return (
    <DemoFrame
      title="Cut a large frame into tiles"
      subtitle={`A 1920 × 1080 street scene seen from above with ${SCENE.length} cars, trucks and people. Teaching rule, not a real detector: an object is found when its shorter side is at least ${MIN_SIDE} px after resizing to the ${MODEL_INPUT}-pixel model input, and at least ${MIN_VISIBLE * 100} % of it is inside the tile.`}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div>
          <p className="mb-1 text-sm text-foreground/80">Tile size</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tile size">
            {TILE_SIZES.map((t) => (
              <Toggle key={t} on={tile === t} onClick={() => setTile(t)}>
                {t}
              </Toggle>
            ))}
          </div>
        </div>
        <Slider label="Overlap between tiles" value={overlap} min={0} max={40} step={5} onChange={setOverlap} format={(v) => `${v} % (${Math.round((tile * v) / 100)} px)`} />
        <div className="flex flex-wrap items-end gap-2">
          <Toggle on={withFull} onClick={() => setWithFull(!withFull)}>
            Also run on the full image
          </Toggle>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-lg border border-border">
        <svg viewBox={`0 0 ${FRAME_W} ${FRAME_H}`} className="block h-auto w-full" role="img" aria-label={`Street scene with ${r.tiles.length} tiles of ${tile} pixels and ${shown.length} detection boxes`}>
          <rect width={FRAME_W} height={FRAME_H} fill="#5b6b52" />
          {BLOCKS.map(([x, y, w, h, f], i) => (
            <rect key={`b${i}`} x={x} y={y} width={w} height={h} fill={f} rx={8} />
          ))}
          {ROADS.map(([x, y, w, h], i) => (
            <rect key={`r${i}`} x={x} y={y} width={w} height={h} fill="#3f3f46" />
          ))}
          {SCENE.map((o) =>
            o.kind === "person" ? (
              <circle key={o.id} cx={o.x + o.w / 2} cy={o.y + o.h / 2} r={o.w / 2} fill={o.color} stroke="#111827" strokeWidth={2} />
            ) : (
              <rect key={o.id} x={o.x} y={o.y} width={o.w} height={o.h} rx={4} fill={o.color} stroke="#111827" strokeWidth={2} />
            ),
          )}
          {r.tiles.map((t, i) => (
            <rect
              key={`t${t.x}-${t.y}`}
              x={t.x + 3}
              y={t.y + 3}
              width={t.size - 6}
              height={t.size - 6}
              fill={TILE_COLORS[i % TILE_COLORS.length]}
              fillOpacity={0.06}
              stroke={TILE_COLORS[i % TILE_COLORS.length]}
              strokeWidth={6}
              strokeDasharray="28 14"
            />
          ))}
          {shown.map((b, i) => (
            <rect
              key={`d${i}`}
              x={b.x - 4}
              y={b.y - 4}
              width={b.w + 8}
              height={b.h + 8}
              fill="none"
              stroke={b.full ? "#ffffff" : b.cut ? "#f87171" : "#34d399"}
              strokeWidth={4}
            />
          ))}
        </svg>
      </div>
      <p className="mt-1 text-xs text-foreground/70">
        Boxes: <span className="font-semibold text-[#34d399]">green</span> whole object found in a tile, <span className="font-semibold text-[#f87171]">red</span> part of an
        object cut by a tile edge, outlined in white: found by the run on the full image.
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Toggle on={!merged} onClick={() => setMerged(false)}>
          Raw boxes from every run
        </Toggle>
        <Toggle on={merged} onClick={() => setMerged(true)}>
          After merging
        </Toggle>
        {merged && (
          <span className="flex flex-wrap gap-2" role="group" aria-label="Merge rule">
            <Toggle on={metric === "iou"} onClick={() => setMetric("iou")}>
              NMS by IoU
            </Toggle>
            <Toggle on={metric === "ios"} onClick={() => setMetric("ios")}>
              By intersection over smaller (IOS)
            </Toggle>
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-live="polite">
        <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
          <p className="text-foreground/70">Tiles and model runs</p>
          <p className="font-mono text-lg" data-runs={r.runs}>
            {r.nx} × {r.ny} = {r.tiles.length}
            {withFull ? " + 1" : ""} = {r.runs} runs
          </p>
          <p className="text-xs text-foreground/70">steps of {tile - overlapPx} px</p>
        </div>
        <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
          <p className="text-foreground/70">Smallest object ({smallest} px in the frame)</p>
          <p className="font-mono">
            full frame to 640: <b className="text-[#f87171]">{(smallest * fullScale).toFixed(1)} px</b>
          </p>
          <p className="font-mono">
            tile to 640: <b className={smallest * tileScale >= MIN_SIDE ? "text-[#34d399]" : "text-[#f87171]"}>{(smallest * tileScale).toFixed(1)} px</b>
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/40 p-3 text-sm">
          <p className="text-foreground/70">Objects found</p>
          <p className="font-mono text-lg" data-found={r.found.size}>
            {r.found.size} of {SCENE.length}
          </p>
          <p className="text-xs text-foreground/70">
            full frame alone: {byFullOnly}; cut by a tile edge: {r.cut.length}
            {r.cutMissed.length > 0 ? `, ${r.cutMissed.length} of them lost` : ""}
          </p>
        </div>
        <div className={`rounded-xl border p-3 text-sm ${fits ? "border-[#34d399]/60 bg-[#34d399]/10" : "border-[#f87171]/60 bg-[#f87171]/10"}`}>
          <p className="text-foreground/70">Time per frame (example: {RUN_MS} ms per run)</p>
          <p className="font-mono text-lg" data-time={timeMs}>
            {r.runs} × {RUN_MS} = {timeMs} ms
          </p>
          <p className={`text-xs font-semibold ${fits ? "text-[#34d399]" : "text-[#f87171]"}`}>{fits ? `fits the ${BUDGET_MS} ms budget of 30 FPS` : `over the ${BUDGET_MS} ms budget of 30 FPS`}</p>
        </div>
      </div>

      <p className="mt-3 text-sm" data-boxes={shown.length} data-extra={extra}>
        {merged ? "After merging" : "Before merging"}: <b className="font-mono">{shown.length}</b> boxes for {r.found.size} objects
        {extra > 0 ? `, so ${extra} ${extra === 1 ? "is a duplicate" : "are duplicates"}.` : ", one box per object."}
        {merged && metric === "iou" && extra > 0 ? " Two halves of a cut object, or a part inside the whole, overlap too little by IoU, so NMS keeps both." : ""}
        {merged && metric === "ios" ? " IOS divides the overlap by the smaller box, so a part inside a larger box counts as a duplicate." : ""}
      </p>
    </DemoFrame>
  );
}
