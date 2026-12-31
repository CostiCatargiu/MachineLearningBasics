"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Button, DemoFrame } from "./ui";
import { Choice } from "./gen/controls";
import { STRIDES } from "../playground/live/postprocess";
import { COCO_CLASSES, PhotoBar, SIDE, SaveButton, classColor, label, usePhotoLook } from "./inside/XrayKit";
import { GRIDS, allBoxes, answerOf, cellAt, cellOf } from "./inside/cells";
import type { Cell, Level } from "./inside/cells";

const PX = 2;
const num = (v: number, d = 2) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);

/** Ask any of the 3,549 cells of a real YOLO what it says, and follow the arithmetic to its box. */
export function YoloCellDemo() {
  const p = usePhotoLook(true, "sidewalk");
  const [level, setLevel] = useState<Level>(1);
  const [cell, setCell] = useState<Cell | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const out = p.look?.out ?? null;
  const boxes = useMemo(() => (out ? allBoxes(out) : null), [out]);
  const strongest = useMemo(() => (boxes ? boxes.reduce((a, b) => (b.score > a.score ? b : a)).index : 0), [boxes]);
  const shown = cell && cell.level === level ? cell : boxes ? (level === cellOf(strongest).level ? cellOf(strongest) : cellOf(boxes.filter((b) => cellOf(b.index).level === level).reduce((a, b) => (b.score > a.score ? b : a)).index)) : null;
  const a = useMemo(() => (out && shown ? answerOf(out, shown.index) : null), [out, shown]);
  const g = GRIDS[level];
  const st = STRIDES[level];

  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !p.photo) return;
    ctx.drawImage(p.photo.canvas, 0, 0, SIDE * PX, SIDE * PX);
    const c = st * PX;
    if (boxes) {
      for (let y = 0; y < g; y++)
        for (let x = 0; x < g; x++) {
          const v = boxes[cellAt(level, x, y).index].score;
          ctx.fillStyle = v > 0.02 ? `rgba(250, 204, 21, ${0.12 + 0.68 * v})` : "rgba(0, 0, 0, 0.35)";
          ctx.fillRect(x * c, y * c, c, c);
        }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= g; i++) {
      ctx.moveTo(i * c, 0);
      ctx.lineTo(i * c, SIDE * PX);
      ctx.moveTo(0, i * c);
      ctx.lineTo(SIDE * PX, i * c);
    }
    ctx.stroke();
    if (!a) return;
    const color = classColor(a.cls);
    const mx = (a.cell.gx + 0.5) * c;
    const my = (a.cell.gy + 0.5) * c;
    ctx.lineWidth = 5;
    ctx.strokeStyle = color;
    if (a.score < 0.1) ctx.setLineDash([12, 9]);
    ctx.strokeRect(a.x1 * PX, a.y1 * PX, (a.x2 - a.x1) * PX, (a.y2 - a.y1) * PX);
    ctx.setLineDash([]);
    ctx.strokeStyle = "#22d3ee";
    ctx.strokeRect(a.cell.gx * c, a.cell.gy * c, c, c);
    // from the cell to the centre of the box
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(((a.x1 + a.x2) / 2) * PX, ((a.y1 + a.y2) / 2) * PX);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(((a.x1 + a.x2) / 2) * PX, ((a.y1 + a.y2) / 2) * PX, 7, 0, 7);
    ctx.fill();
    label(ctx, `${COCO_CLASSES[a.cls]} ${a.score.toFixed(2)}`, a.x1 * PX - 2, a.y1 * PX, color, 24);
  }, [p.photo, boxes, a, g, st, level]);

  const click = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const at = (v: number, shown: number, side: number) => Math.min(g - 1, Math.max(0, Math.floor(((v / shown) * side) / st)));
    setCell(cellAt(level, at(e.clientX - r.left, r.width, p.photo?.w ?? SIDE), at(e.clientY - r.top, r.height, p.photo?.h ?? SIDE)));
  };
  const jump = (i: number) => {
    const c = cellOf(i);
    setLevel(c.level);
    setCell(c);
  };
  const [bx, by] = a ? [(a.x1 + a.x2) / 2, (a.y1 + a.y2) / 2] : [0, 0];

  return (
    <DemoFrame title="Ask one cell" subtitle="Every cell of the three grids answers with 85 numbers: 4 for a box, 1 for “there is an object here”, and 80 for the classes. Click a cell and see how its numbers become a box.">
      <div data-demo="yolo-cell" data-ready={!!out} data-score={a?.score.toFixed(3)} data-class={a ? COCO_CLASSES[a.cls] : ""} className="space-y-4">
        <PhotoBar state={p} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Choice<Level> label="Grid" options={[[0, "P3: 52 × 52"], [1, "P4: 26 × 26"], [2, "P5: 13 × 13"]]} value={level} onChange={setLevel} />
          <Button disabled={!out} onClick={() => jump(strongest)}>
            Strongest cell
          </Button>
          <Button disabled={!out} onClick={() => setCell(cellAt(level, 1, 1))}>
            A background cell
          </Button>
          {out && <SaveButton canvas={() => canvas.current} name="yolo-cell" />}
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <canvas ref={canvas} width={(p.photo?.w ?? SIDE) * PX} height={(p.photo?.h ?? SIDE) * PX} onClick={click} role="img" aria-label="The photo with the chosen grid; bright cells have a high score" className="mx-auto block h-auto max-h-[34rem] w-auto max-w-full cursor-crosshair rounded-xl border border-border" />
          {a ? (
            <div className="space-y-4 text-sm">
              <p>
                <strong style={{ color: "#22d3ee" }}>
                  Cell ({a.cell.gx}, {a.cell.gy})
                </strong>{" "}
                of {["P3", "P4", "P5"][level]}, {st} pixels wide. It is answer number {(a.cell.index + 1).toLocaleString("en-US")} of 3,549.
              </p>
              <div>
                <p className="mb-1 font-semibold">1. Is something here, and what?</p>
                <div className="grid grid-cols-[max-content_minmax(0,1fr)_3rem] items-center gap-x-3 gap-y-1">
                  {[{ name: "there is an object", v: a.obj, color: "#facc15" }, ...a.top.map((t) => ({ name: COCO_CLASSES[t.cls] as string, v: t.p, color: classColor(t.cls) }))].map((r) => (
                    <div key={r.name} className="contents">
                      <span>{r.name}</span>
                      <span className="h-3 overflow-hidden rounded bg-soft-strong">
                        <span className="block h-full rounded" style={{ width: `${100 * r.v}%`, backgroundColor: r.color }} />
                      </span>
                      <span className="text-right font-mono tabular-nums">{r.v.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2">
                  Score: {a.obj.toFixed(2)} × {a.top[0].p.toFixed(2)} = <strong>{a.score.toFixed(2)}</strong> for “{COCO_CLASSES[a.cls]}”.{" "}
                  {a.score < 0.1 ? "This cell says: nothing here. Its box means nothing and is thrown away." : a.score < 0.3 ? "Not sure enough to be shown at a threshold of 0.3." : "Strong enough to compete for a final box."}
                </p>
              </div>
              <div>
                <p className="mb-1 font-semibold">2. Where is its box?</p>
                <div className="overflow-x-auto rounded-xl bg-inset p-3 font-mono text-sm leading-relaxed whitespace-nowrap">
                  <div>
                    raw: {num(a.raw[0])}, {num(a.raw[1])}, {num(a.raw[2])}, {num(a.raw[3])}
                  </div>
                  <div>
                    centre x = ({num(a.raw[0])} + {a.cell.gx}) × {st} = {bx.toFixed(0)}
                  </div>
                  <div>
                    centre y = ({num(a.raw[1])} + {a.cell.gy}) × {st} = {by.toFixed(0)}
                  </div>
                  <div>
                    width&nbsp;&nbsp;&nbsp; = e^{num(a.raw[2])} × {st} = {(a.x2 - a.x1).toFixed(0)}
                  </div>
                  <div>
                    height&nbsp;&nbsp; = e^{num(a.raw[3])} × {st} = {(a.y2 - a.y1).toFixed(0)}
                  </div>
                </div>
                <p className="mt-2 text-foreground/80">In pixels of the 416 × 416 square. The white dot is the centre of the box; it does not have to lie in the cell.</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-foreground/80">Press Start the network. Then click the photo: every cell has something to say, even in the background.</p>
          )}
        </div>
      </div>
    </DemoFrame>
  );
}
