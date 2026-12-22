"use client";

import { useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { boxH, boxW } from "./detection/geometry";
import { Backdrop, ObjShape, center } from "./onestage/scene";
import { CLASS_COLORS, CLASS_NAMES, HORIZON, IMG, OBJECTS, cellOf, collisions, postprocess, predict } from "./onestage/yolo";

const STAGES = ["1. Grid", "2. All boxes", "3. Threshold", "4. NMS"];
const STAGE_TEXT = [
  "The selected cell's B boxes. Their centers (rings) stay inside the cell, but a box can be much larger than its cell.",
  "Every box of every cell. Brighter boxes have a higher score. Most are faint, because cells without an object predict a low confidence.",
  "Only the boxes whose score reaches the threshold. Neighbouring cells may still predict the same object.",
  "Non-maximum suppression, run per class with IoU 0.5, removes the duplicates. These are the final detections.",
];
const C_OPTIONS = [
  { value: 3, label: "3 (toy)" },
  { value: 20, label: "20 (Pascal VOC)" },
  { value: 80, label: "80 (COCO)" },
];
const ACCENT = "#7c5cff";

const fmt = (n: number) => n.toLocaleString("en-US");
const f2 = (v: number) => v.toFixed(2);

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-md px-2.5 py-1 text-sm transition ${active ? "bg-accent text-white" : "bg-soft text-foreground/75 hover:bg-soft-strong"}`}
    >
      {children}
    </button>
  );
}

function Tag({ x, y, color, text }: { x: number; y: number; color: string; text: string }) {
  const w = text.length * 6.4 + 8;
  const above = y >= 16;
  const tx = Math.min(x, IMG - w);
  return (
    <g pointerEvents="none">
      <rect x={tx} y={above ? y - 15 : y} width={w} height={15} rx={3} fill={color} />
      <text x={tx + 4} y={above ? y - 4 : y + 11} fontSize={11} fontWeight={600} fill="#0b1020">
        {text}
      </text>
    </g>
  );
}

export function YoloGridDemo() {
  const [S, setS] = useState(7);
  const [B, setB] = useState(2);
  const [C, setC] = useState(20);
  const [stage, setStage] = useState(0);
  const [thr, setThr] = useState(0.2);
  // The selection is a point in the image, so it stays on the same spot when S changes.
  const [sel, setSel] = useState({ x: 140, y: 299 });

  const cells = useMemo(() => predict(S, B, C), [S, B, C]);
  const all = useMemo(() => cells.flatMap((c) => c.preds), [cells]);
  const { passed, kept } = useMemo(() => postprocess(all, thr), [all, thr]);
  const clashes = useMemo(() => collisions(S), [S]);

  const cs = IMG / S;
  const selCell = cellOf(sel.x, sel.y, S);
  const cell = cells[selCell.r * S + selCell.c];
  const depth = B * 5 + C;
  const passedSet = new Set(passed);
  const keptSet = new Set(kept);
  const centers = OBJECTS.map((o) => center(o.box));
  const ownerCells = OBJECTS.map((_, i) => cellOf(centers[i].x, centers[i].y, S));

  const pick = (r: number, c: number) => setSel({ x: (c + 0.5) * (IMG / S), y: (r + 0.5) * (IMG / S) });

  const onClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const k = cellOf(p.x, p.y, S);
    pick(k.r, k.c);
  };

  const onKey = (e: ReactKeyboardEvent<SVGSVGElement>) => {
    const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = move[e.key];
    if (!d) return;
    e.preventDefault();
    pick(Math.min(S - 1, Math.max(0, selCell.r + d[0])), Math.min(S - 1, Math.max(0, selCell.c + d[1])));
  };

  // Which predicted boxes to draw, and how.
  const shown = all
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => {
      if (stage === 0) return p.cell === selCell.r * S + selCell.c;
      if (stage === 1) return true;
      if (stage === 2) return passedSet.has(i);
      return keptSet.has(i);
    })
    .sort((a, b) => a.p.score - b.p.score);

  const ownersText = cell.owners.length
    ? `the center of the ${cell.owners.map((i) => OBJECTS[i].name).join(" and the ")}`
    : "no object center";
  const best = cell.preds.reduce((a, b) => (b.conf > a.conf ? b : a), cell.preds[0]);

  return (
    <DemoFrame
      title="The YOLO grid"
      subtitle="Each cell of an S × S grid predicts B boxes and one set of class probabilities. The cell that contains an object's center is responsible for that object. Click a cell to read its predictions."
    >
      <div data-demo="yolo-grid" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <svg
            viewBox={`0 0 ${IMG} ${IMG}`}
            className="mx-auto block w-full max-w-[560px] cursor-pointer select-none rounded-lg bg-inset text-foreground outline-none focus-visible:ring-2 focus-visible:ring-accent"
            onClick={onClick}
            onKeyDown={onKey}
            tabIndex={0}
            role="img"
            aria-label={`A 448 by 448 street scene with a car, a small car, a person and a dog, covered by a ${S} by ${S} grid. Selected cell: row ${selCell.r}, column ${selCell.c}. Use the arrow keys to move the selection.`}
          >
            <Backdrop w={IMG} h={IMG} horizon={HORIZON} />
            {OBJECTS.map((o, i) => (
              <g key={i} opacity={0.9}>
                <ObjShape o={o} />
              </g>
            ))}

            {/* Cells responsible for an object */}
            {ownerCells.map((k, i) => (
              <rect
                key={i}
                x={k.c * cs}
                y={k.r * cs}
                width={cs}
                height={cs}
                fill={OBJECTS[i].color}
                fillOpacity={stage === 0 ? 0.22 : 0.1}
                stroke={OBJECTS[i].color}
                strokeOpacity={0.8}
                strokeWidth={1.5}
                pointerEvents="none"
              />
            ))}

            {/* Grid */}
            <g stroke="currentColor" strokeOpacity={0.3} strokeWidth={1} pointerEvents="none">
              {Array.from({ length: S + 1 }, (_, i) => (
                <g key={i}>
                  <line x1={i * cs} x2={i * cs} y1={0} y2={IMG} />
                  <line y1={i * cs} y2={i * cs} x1={0} x2={IMG} />
                </g>
              ))}
            </g>

            {/* Predicted boxes */}
            <g pointerEvents="none">
              {shown.map(({ p, i }) => {
                const color = CLASS_COLORS[p.label];
                const strong = stage === 0 || stage === 3;
                const op = stage === 1 ? 0.12 + 0.88 * p.score : 1;
                return (
                  <g key={i} opacity={op}>
                    <rect
                      x={p.box.x1}
                      y={p.box.y1}
                      width={boxW(p.box)}
                      height={boxH(p.box)}
                      fill={stage === 3 ? color : "none"}
                      fillOpacity={0.08}
                      stroke={color}
                      strokeWidth={strong ? 2.5 : 1.5}
                      strokeDasharray={stage === 0 && p.b > 0 ? "6 4" : stage === 2 ? "6 3" : undefined}
                    />
                    {stage === 0 && <Tag x={p.box.x1 + p.b * 46} y={p.box.y1} color={color} text={`box ${p.b + 1}`} />}
                    {stage === 3 && <Tag x={p.box.x1} y={p.box.y1} color={color} text={`${CLASS_NAMES[p.label]} ${f2(p.score)}`} />}
                  </g>
                );
              })}
            </g>

            {/* Selected cell and the predicted centers of its boxes */}
            <rect
              x={selCell.c * cs}
              y={selCell.r * cs}
              width={cs}
              height={cs}
              fill="none"
              stroke={ACCENT}
              strokeWidth={3.5}
              pointerEvents="none"
            />
            {stage === 0 &&
              cell.preds.map((p) => (
                <circle
                  key={p.b}
                  cx={(selCell.c + p.x) * cs}
                  cy={(selCell.r + p.y) * cs}
                  r={4}
                  fill="none"
                  stroke={CLASS_COLORS[p.label]}
                  strokeWidth={2}
                  pointerEvents="none"
                />
              ))}

            {/* Object centers */}
            {centers.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r={5} fill={OBJECTS[i].color} stroke="#0b1020" strokeWidth={1.5} pointerEvents="none" />
            ))}
          </svg>
          <p className="mx-auto mt-1.5 max-w-[560px] text-xs text-foreground/55">
            Filled dots: object centers. Colored cells: responsible for an object. Violet outline: the selected cell. The image is 448 ×
            448 pixels, so a cell is {Number.isInteger(cs) ? cs : cs.toFixed(1)} pixels wide.
          </p>
          {clashes.length > 0 && (
            <div className="mx-auto mt-3 max-w-[560px] rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-200">
              <strong>YOLOv1 can only predict one class per cell.</strong>{" "}
              {clashes.map((k, j) => (
                <span key={j}>
                  Cell (row {k.r}, col {k.c}) holds the centers of the {k.objects.map((i) => OBJECTS[i].name).join(" and the ")}, so they share
                  one set of class probabilities and one label.{" "}
                </span>
              ))}
              Look at their labels in step 4, or make the grid finer.
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <div className="space-y-3">
            <Slider label="Grid size S" value={S} min={3} max={13} step={1} onChange={(v) => setS(Math.round(v))} format={(v) => `${v} × ${v}`} />
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-32 text-foreground/80">Boxes per cell B</span>
              {[1, 2, 3].map((b) => (
                <Choice key={b} active={B === b} onClick={() => setB(b)}>
                  {String(b)}
                </Choice>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="w-32 text-foreground/80">Classes C</span>
              {C_OPTIONS.map((o) => (
                <Choice key={o.value} active={C === o.value} onClick={() => setC(o.value)}>
                  {o.label}
                </Choice>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-inset p-3 font-mono text-[13px] leading-6" aria-live="polite">
            <div className="text-xs font-sans text-foreground/60">Output tensor of the network</div>
            <div>S × S × (B·5 + C)</div>
            <div>
              = {S} × {S} × ({B}·5 + {C})
            </div>
            <div>
              = {S} × {S} × {depth} = <span className="font-bold text-accent-2">{fmt(S * S * depth)}</span> numbers
            </div>
          </div>

          <div className="rounded-lg border border-border p-3">
            <div className="text-sm">
              <span className="font-semibold">
                Cell row {selCell.r}, col {selCell.c}
              </span>{" "}
              <span className="text-foreground/65">
                (x {Math.round(selCell.c * cs)} to {Math.round((selCell.c + 1) * cs)} px, y {Math.round(selCell.r * cs)} to{" "}
                {Math.round((selCell.r + 1) * cs)} px) holds {ownersText}.
              </span>
            </div>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-right font-mono text-xs">
                <thead className="text-foreground/55">
                  <tr>
                    <th className="py-0.5 pr-2 text-left font-sans font-medium">box</th>
                    <th className="px-1 font-medium">x</th>
                    <th className="px-1 font-medium">y</th>
                    <th className="px-1 font-medium">w</th>
                    <th className="px-1 font-medium">h</th>
                    <th className="px-1 font-medium">conf</th>
                    <th className="pl-1 font-sans font-medium">score</th>
                  </tr>
                </thead>
                <tbody>
                  {cell.preds.map((p) => (
                    <tr key={p.b} className="border-t border-border">
                      <td className="py-0.5 pr-2 text-left font-sans">{p.b + 1}</td>
                      <td className="px-1">{f2(p.x)}</td>
                      <td className="px-1">{f2(p.y)}</td>
                      <td className="px-1">{f2(p.w)}</td>
                      <td className="px-1">{f2(p.h)}</td>
                      <td className="px-1">{f2(p.conf)}</td>
                      <td className="pl-1 text-accent-2">{f2(p.score)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1 text-xs text-foreground/55">
              x, y: the box center inside the cell, from 0 to 1. w, h: the box size as a fraction of the whole image. conf: is there an object
              in this box?
            </p>

            <div className="mt-3 space-y-1">
              <div className="text-xs text-foreground/60">Class probabilities of this cell (if it holds an object)</div>
              {[0, 1, 2, 3].slice(0, C > 3 ? 4 : 3).map((k) => {
                const name = k < 3 ? CLASS_NAMES[k] : `${C - 3} other classes`;
                const v = cell.probs[k];
                const win = k === cell.label;
                return (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className={`w-28 shrink-0 ${win ? "font-semibold" : "text-foreground/70"}`}>{name}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded bg-soft">
                      <div className="h-full rounded" style={{ width: `${v * 100}%`, background: CLASS_COLORS[k], opacity: win ? 1 : 0.55 }} />
                    </div>
                    <span className="w-10 text-right font-mono">{f2(v)}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 font-mono text-xs text-foreground/75">
              score of box {best.b + 1} = conf × P({CLASS_NAMES[cell.label]}) = {f2(best.conf)} × {f2(cell.probs[cell.label])} ={" "}
              {f2(best.conf * cell.probs[cell.label])}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {STAGES.map((s, i) => (
                <Choice key={s} active={stage === i} onClick={() => setStage(i)}>
                  {s}
                </Choice>
              ))}
            </div>
            <Slider label="Score threshold (conf × class probability)" value={thr} min={0.05} max={0.9} step={0.05} onChange={setThr} />
            <div className="rounded-lg bg-inset px-3 py-2 text-sm">
              <p className="mb-1 text-foreground/80">{STAGE_TEXT[stage]}</p>
              <span className={stage === 1 ? "font-semibold text-accent-2" : ""}>{fmt(all.length)} boxes</span>
              <span className="text-foreground/50"> ({S}·{S}·{B}) → </span>
              <span className={stage === 2 ? "font-semibold text-accent-2" : ""}>{passed.length} above the threshold</span>
              <span className="text-foreground/50"> → </span>
              <span className={stage === 3 ? "font-semibold text-accent-2" : ""}>{kept.length} after NMS</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setStage((v) => Math.min(3, v + 1))} disabled={stage === 3} primary>
                Next step
              </Button>
              <Button
                onClick={() => {
                  setS(7);
                  setB(2);
                  setC(20);
                  setThr(0.2);
                  setStage(0);
                  setSel({ x: 140, y: 299 });
                }}
              >
                YOLOv1 settings
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
