"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { DemoFrame, Button, Slider } from "./ui";
import { SCENE, W, H, candidates, type Pt, type Box } from "./seg22/scene";

const COLORS: [number, number, number][] = [
  [34, 211, 238],
  [124, 92, 255],
  [244, 114, 182],
];
const NAMES = ["small", "medium", "large"];
const LABEL_CLASS = ["text-cyan-700 dark:text-cyan-300", "text-violet-700 dark:text-violet-300", "text-pink-700 dark:text-pink-300"];

/** Draws the scene with one mask on top: tinted inside, solid on the border. */
function draw(canvas: HTMLCanvasElement | null, mask: Uint8Array | null, color: [number, number, number], dim: number) {
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return;
  const img = ctx.createImageData(W, H);
  for (let p = 0; p < W * H; p++) {
    const on = mask ? mask[p] === 1 : false;
    const x = p % W;
    const edge =
      on && ((x > 0 && !mask![p - 1]) || (x < W - 1 && !mask![p + 1]) || (p >= W && !mask![p - W]) || (p < W * (H - 1) && !mask![p + W]));
    for (let k = 0; k < 3; k++) {
      const v = SCENE[p * 3 + k];
      img.data[p * 4 + k] = edge ? color[k] : on ? v * 0.45 + color[k] * 0.55 : mask ? v * dim : v;
    }
    img.data[p * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

const START: Pt[] = [{ x: 46, y: 55, pos: true }];

/** Click points or drag a box on a small scene; region growing returns three candidate masks with an area and a stability score. */
export function PromptSegmentDemo() {
  const [points, setPoints] = useState<Pt[]>(START);
  const [box, setBox] = useState<Box>(null);
  const [drag, setDrag] = useState<Box>(null);
  const [tool, setTool] = useState<"pos" | "neg" | "box">("pos");
  const [tol, setTol] = useState(45);
  const [choice, setChoice] = useState<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const main = useRef<HTMLCanvasElement>(null);
  const thumbs = useRef<(HTMLCanvasElement | null)[]>([]);

  const hasPrompt = points.some((p) => p.pos) || box !== null;
  const cands = useMemo(() => (hasPrompt ? candidates(points, box, tol) : []), [points, box, tol, hasPrompt]);
  const best = cands.length ? cands.reduce((b, c, i) => (c.score > cands[b].score + 1e-9 ? i : b), 0) : -1;
  const sel = choice ?? best;

  useEffect(() => {
    draw(main.current, sel >= 0 ? cands[sel].mask : null, COLORS[Math.max(sel, 0)], 0.8);
    cands.forEach((c, i) => draw(thumbs.current[i], c.mask, COLORS[i], 0.6));
  }, [cands, sel]);

  const toPixel = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(W - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * W))),
      y: Math.min(H - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * H))),
    };
  };
  const changed = () => setChoice(null);

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    const p = toPixel(e);
    if (tool === "box") {
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = p;
      setDrag({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
      return;
    }
    const pos = tool === "pos" && !e.shiftKey;
    setPoints((ps) => [...ps, { ...p, pos }]);
    changed();
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!start.current) return;
    const p = toPixel(e);
    const s = start.current;
    setDrag({ x0: Math.min(s.x, p.x), y0: Math.min(s.y, p.y), x1: Math.max(s.x, p.x), y1: Math.max(s.y, p.y) });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    if (drag && drag.x1 - drag.x0 >= 4 && drag.y1 - drag.y0 >= 4) {
      setBox(drag);
      changed();
    }
    setDrag(null);
  };

  const shownBox = drag ?? box;
  const toolBtn = (id: "pos" | "neg" | "box", label: string) => (
    <Button onClick={() => setTool(id)} primary={tool === id}>
      {label}
    </Button>
  );

  return (
    <DemoFrame
      title="Prompt a mask with clicks and a box"
      subtitle="This demo imitates the interaction with simple region growing; SAM itself is a large neural network. Click the picture to add points (shift-click for a negative point), or drag a box."
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {toolBtn("pos", "+ Object point")}
        {toolBtn("neg", "− Not-object point")}
        {toolBtn("box", "▭ Box")}
        <Button onClick={() => { setPoints((ps) => ps.slice(0, -1)); changed(); }} disabled={points.length === 0}>
          Undo point
        </Button>
        <Button onClick={() => { setPoints([]); setBox(null); changed(); }}>Clear</Button>
      </div>

      <div className="grid gap-5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <div className="relative w-full overflow-hidden rounded-lg border border-border">
            <canvas ref={main} width={W} height={H} className="block h-auto w-full" style={{ imageRendering: "pixelated" }} aria-hidden />
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="absolute inset-0 h-full w-full cursor-crosshair touch-none select-none"
              role="img"
              aria-label={`A room scene with a person, a ball, a plant and a picture. ${points.length} prompt points${box ? " and a box" : ""}.`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              {shownBox && (
                <rect x={shownBox.x0} y={shownBox.y0} width={shownBox.x1 - shownBox.x0 + 1} height={shownBox.y1 - shownBox.y0 + 1} fill="none" stroke="#fbbf24" strokeWidth={1} strokeDasharray="3 2" />
              )}
              {points.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x + 0.5} cy={p.y + 0.5} r={3.2} fill={p.pos ? "#34d399" : "#f87171"} stroke="#0f172a" strokeWidth={0.8} />
                  <path d={p.pos ? `M${p.x - 1.3} ${p.y + 0.5}h3.6M${p.x + 0.5} ${p.y - 1.3}v3.6` : `M${p.x - 1.3} ${p.y + 0.5}h3.6`} stroke="#0f172a" strokeWidth={0.9} />
                </g>
              ))}
            </svg>
          </div>
          <div className="mt-3">
            <Slider label="Colour tolerance (medium candidate)" value={tol} min={10} max={90} step={1} onChange={(v) => { setTol(v); changed(); }} format={(v) => v.toFixed(0)} />
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <p className="text-foreground/80">Three candidate masks, like SAM returns for one ambiguous click. Pick one:</p>
          {cands.length === 0 && <p className="rounded-lg border border-border bg-soft px-3 py-2 text-foreground/70">Add an object point or draw a box to get masks.</p>}
          <div className="grid grid-cols-3 gap-2">
            {cands.map((c, i) => (
              <button
                key={i}
                onClick={() => setChoice(i)}
                className={`rounded-lg border p-1.5 text-left transition ${sel === i ? "border-accent bg-accent/15" : "border-border bg-soft hover:bg-soft-strong"}`}
                aria-pressed={sel === i}
              >
                <canvas
                  ref={(el) => {
                    thumbs.current[i] = el;
                  }}
                  width={W}
                  height={H}
                  className="block h-auto w-full rounded"
                  aria-hidden
                />
                <span className={`mt-1 block text-xs font-semibold ${LABEL_CLASS[i]}`}>
                  {NAMES[i]}
                </span>
                <span className="block font-mono text-[11px] text-foreground/80">{c.area} px</span>
                <span className="block font-mono text-[11px] text-foreground/80">score {c.score.toFixed(2)}</span>
                {i === best && <span className="block text-[10px] font-semibold text-foreground/70">best score</span>}
              </button>
            ))}
          </div>
          {sel >= 0 && (
            <p className="rounded-lg border border-border bg-soft px-3 py-2 text-xs text-foreground/80">
              Selected: <b>{NAMES[sel]}</b>, tolerance {cands[sel].tol}, {cands[sel].area} pixels ({((cands[sel].area / (W * H)) * 100).toFixed(1)} % of the image). The score multiplies two checks: stability ({cands[sel].stability.toFixed(2)}, the IoU between the masks at 0.85 and 1.15 times this tolerance) and 1 minus the share of the image border the mask covers ({cands[sel].border.toFixed(2)}), because a mask that runs off the image has usually leaked. SAM instead predicts the IoU of each mask with a trained head.
            </p>
          )}
          <p className="text-xs text-foreground/65">
            Try: click the blue shirt and compare the candidates; click the ball, then raise the tolerance until it leaks into the floor; add a not-object point or a box around the plant pot to stop a leak.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
