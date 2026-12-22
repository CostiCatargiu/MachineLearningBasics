"use client";

import { useId, useRef, useState, type PointerEvent } from "react";
import { Button, DemoFrame, Slider } from "./ui";
import { CLS_COLORS, S, type Box, type Cls, type Scene, pick, place, transform, yoloLine } from "./yolo/mosaic";

function ObjectArt({ cls, box }: { cls: Cls; box: Box }) {
  const [x1, y1, x2, y2] = box;
  const w = x2 - x1;
  const h = y2 - y1;
  const f = { fill: "currentColor", fillOpacity: 0.32 } as const;
  if (cls === "car")
    return (
      <g>
        <rect x={x1} y={y1 + h * 0.38} width={w} height={h * 0.45} rx={Math.min(8, h * 0.2)} {...f} />
        <path d={`M${x1 + w * 0.18} ${y1 + h * 0.4} L${x1 + w * 0.32} ${y1 + h * 0.04} L${x1 + w * 0.7} ${y1 + h * 0.04} L${x1 + w * 0.84} ${y1 + h * 0.4} Z`} fill="currentColor" fillOpacity={0.22} />
        <circle cx={x1 + w * 0.22} cy={y1 + h * 0.84} r={h * 0.16} fill="currentColor" fillOpacity={0.45} />
        <circle cx={x1 + w * 0.78} cy={y1 + h * 0.84} r={h * 0.16} fill="currentColor" fillOpacity={0.45} />
      </g>
    );
  if (cls === "person")
    return (
      <g>
        <circle cx={x1 + w / 2} cy={y1 + h * 0.1} r={Math.min(w * 0.3, h * 0.1)} {...f} />
        <rect x={x1 + w * 0.18} y={y1 + h * 0.21} width={w * 0.64} height={h * 0.43} rx={Math.min(6, w * 0.2)} {...f} />
        <rect x={x1 + w * 0.2} y={y1 + h * 0.62} width={w * 0.26} height={h * 0.38} {...f} />
        <rect x={x1 + w * 0.54} y={y1 + h * 0.62} width={w * 0.26} height={h * 0.38} {...f} />
      </g>
    );
  if (cls === "dog")
    return (
      <g>
        <ellipse cx={x1 + w * 0.45} cy={y1 + h * 0.5} rx={w * 0.35} ry={h * 0.24} {...f} />
        <circle cx={x1 + w * 0.84} cy={y1 + h * 0.28} r={Math.min(w, h) * 0.18} {...f} />
        <rect x={x1 + w * 0.16} y={y1 + h * 0.6} width={w * 0.08} height={h * 0.4} {...f} />
        <rect x={x1 + w * 0.62} y={y1 + h * 0.6} width={w * 0.08} height={h * 0.4} {...f} />
      </g>
    );
  const r = Math.min(w * 0.22, h * 0.3);
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={Math.max(1.5, r * 0.18)}>
      <circle cx={x1 + r} cy={y2 - r} r={r} />
      <circle cx={x2 - r} cy={y2 - r} r={r} />
      <path d={`M${x1 + r} ${y2 - r} L${x1 + w * 0.45} ${y1 + h * 0.3} L${x2 - r} ${y2 - r} M${x1 + w * 0.45} ${y1 + h * 0.3} L${x1 + w * 0.62} ${y1}`} />
    </g>
  );
}

function SceneArt({ scene, boxes }: { scene: Scene; boxes?: boolean }) {
  return (
    <g>
      <rect x={0} y={0} width={S} height={S} fill={scene.tint} fillOpacity={0.12} />
      <rect x={0} y={scene.ground} width={S} height={S - scene.ground} fill="currentColor" fillOpacity={0.08} />
      {scene.objects.map((o, i) => (
        <ObjectArt key={i} cls={o.cls} box={o.box} />
      ))}
      {boxes &&
        scene.objects.map((o, i) => (
          <rect key={`b${i}`} x={o.box[0]} y={o.box[1]} width={o.box[2] - o.box[0]} height={o.box[3] - o.box[1]} fill="none" stroke={CLS_COLORS[o.cls]} strokeWidth={5} />
        ))}
    </g>
  );
}

export function MosaicDemo() {
  const uid = useId().replace(/:/g, "");
  const [cx, setCx] = useState(160);
  const [cy, setCy] = useState(160);
  const [shuffle, setShuffle] = useState(0);
  const dragging = useRef(false);

  const { scenes, scales } = pick(shuffle);
  const placed = place(scenes, scales, cx, cy);
  const boxes = transform(placed);
  const live = boxes.filter((b) => b.status !== "dropped");
  const cut = boxes.filter((b) => b.status === "cut").length;
  const dropped = boxes.filter((b) => b.status === "dropped").length;
  const smallest = live.length ? Math.min(...live.map((b) => Math.min(b.box[2] - b.box[0], b.box[3] - b.box[1]))) : 0;

  const moveTo = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.round(Math.min(256, Math.max(64, v)));
    setCx(clamp(((e.clientX - r.left) / r.width) * S));
    setCy(clamp(((e.clientY - r.top) / r.height) * S));
  };

  return (
    <DemoFrame
      title="Mosaic: four training images in one"
      subtitle="Drag the centre point (or use the sliders) to move the seam, and shuffle to draw four other scenes at random scales. Every box moves with its image and is cut at the seams."
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <p className="mb-2 text-sm font-semibold">The four source images</p>
          <div className="grid grid-cols-2 gap-2">
            {placed.map((p, q) => (
              <figure key={q} className="rounded-lg border border-border p-1">
                <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full rounded" role="img" aria-label={`Source image ${q + 1}: ${p.scene.name}`}>
                  <SceneArt scene={p.scene} boxes />
                </svg>
                <figcaption className="mt-1 text-center text-xs text-foreground/70">
                  {q + 1}. {p.scene.name}, scale {p.k.toFixed(2)}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold">The Mosaic image the network trains on</p>
          <svg
            viewBox={`0 0 ${S} ${S}`}
            className="h-auto w-full max-w-md touch-none rounded-lg border border-border"
            role="img"
            aria-label={`Mosaic of four images meeting at (${cx}, ${cy}) with ${live.length} boxes`}
            onPointerDown={(e) => {
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              moveTo(e);
            }}
            onPointerMove={(e) => dragging.current && moveTo(e)}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
            data-mosaic
          >
            <defs>
              {placed.map((p, q) => (
                <clipPath key={q} id={`${uid}-q${q}`}>
                  <rect x={p.clip[0]} y={p.clip[1]} width={p.clip[2] - p.clip[0]} height={p.clip[3] - p.clip[1]} />
                </clipPath>
              ))}
            </defs>
            <rect width={S} height={S} fill="currentColor" fillOpacity={0.18} />
            {placed.map((p, q) => (
              <g key={q} clipPath={`url(#${uid}-q${q})`}>
                <g transform={`translate(${p.ox} ${p.oy}) scale(${p.k})`}>
                  <SceneArt scene={p.scene} />
                </g>
              </g>
            ))}
            {live.map((b, i) => (
              <rect
                key={i}
                x={b.box[0]}
                y={b.box[1]}
                width={b.box[2] - b.box[0]}
                height={b.box[3] - b.box[1]}
                fill="none"
                stroke={CLS_COLORS[b.cls]}
                strokeWidth={2.5}
                strokeDasharray={b.status === "cut" ? "6 4" : undefined}
              />
            ))}
            <line x1={cx} x2={cx} y1={0} y2={S} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
            <line x1={0} x2={S} y1={cy} y2={cy} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r={9} fill="#7c5cff" fillOpacity={0.85} stroke="currentColor" strokeWidth={2} className="cursor-move" />
          </svg>
          <p className="mt-1 text-xs text-foreground/60">Gray: parts of the canvas that no scaled image covers. Dashed boxes were cut at a seam.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-3">
          <Slider label="Centre x (pixels)" value={cx} min={64} max={256} step={1} onChange={(v) => setCx(Math.round(v))} format={(v) => String(Math.round(v))} />
          <Slider label="Centre y (pixels)" value={cy} min={64} max={256} step={1} onChange={(v) => setCy(Math.round(v))} format={(v) => String(Math.round(v))} />
          <div className="flex flex-wrap gap-2">
            <Button primary onClick={() => setShuffle(shuffle + 1)}>
              Shuffle
            </Button>
            <Button
              onClick={() => {
                setShuffle(0);
                setCx(160);
                setCy(160);
              }}
            >
              Reset
            </Button>
          </div>
        </div>
        <div className="space-y-2 text-sm" aria-live="polite">
          <p data-mosaic-stats>
            <b>{live.length}</b> boxes in the Mosaic: {live.length - cut} whole, {cut} cut at a seam, and {dropped} dropped because less than 20% of the box was left (an
            example rule). Smallest side: <b className="font-mono">{smallest.toFixed(0)} px</b> of {S}.
          </p>
          <div>
            <p className="mb-1 text-xs text-foreground/60">The new label file, one line per box: class, x-center, y-center, width, height, as fractions of the image.</p>
            <pre className="max-h-36 overflow-auto rounded-lg bg-soft p-2 font-mono text-xs leading-relaxed">{live.map(yoloLine).join("\n")}</pre>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
