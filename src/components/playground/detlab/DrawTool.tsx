"use client";

import { useRef, useState } from "react";
import { corners, enclosingBox, iouXYXY, obbLabelLine, rotatedIoU, ultralyticsCanonical, wastedShare, yoloLabelLine } from "@/lib/rotated";
import type { RBox } from "@/lib/rotated";
import { Slider } from "../../demos/ui";
import { SCENE_H, SCENE_W } from "./scenes";
import type { Scene } from "./scenes";
import { COL, Guide, Legend, Outline, SceneView, Segmented, Stat, Tag, Verdict, f3, pct, polyPoints } from "./ui";
import { CopyLine } from "./CopyBlock";
import { Tip } from "../Tip";

export type DrawMode = "upright" | "oriented";

type Drag = { kind: "draw"; start: [number, number]; moved: boolean } | { kind: "move"; dx: number; dy: number } | { kind: "rotate" };

const toDeg = (r: number) => (r * 180) / Math.PI;
const toRad = (d: number) => (d * Math.PI) / 180;
/** A box and its 180 degree turn are the same box, so the slider and the readout use (-90, 90]. */
const wrap90 = (a: number) => {
  let d = toDeg(a) % 180;
  if (d > 90) d -= 180;
  if (d <= -90) d += 180;
  return toRad(d);
};

/** Is p inside the oriented box (with an optional margin, in pixels)? */
function inside(b: RBox, p: [number, number], margin = 0) {
  const dx = p[0] - b.cx;
  const dy = p[1] - b.cy;
  const c = Math.cos(b.angle);
  const s = Math.sin(b.angle);
  return Math.abs(dx * c + dy * s) <= b.w / 2 + margin && Math.abs(-dx * s + dy * c) <= b.h / 2 + margin;
}

const HANDLE_GAP = 26;
const handleAt = (b: RBox): [number, number] => [b.cx + (b.h / 2 + HANDLE_GAP) * Math.sin(b.angle), b.cy - (b.h / 2 + HANDLE_GAP) * Math.cos(b.angle)];

/** A first box for an object, a little off, so the numbers show something before you draw. */
function exampleBox(o: RBox, mode: DrawMode): RBox {
  if (mode === "upright") {
    const e = enclosingBox(o);
    return { cx: (e.x1 + e.x2) / 2 + 6, cy: (e.y1 + e.y2) / 2 + 4, w: (e.x2 - e.x1) * 1.05, h: (e.y2 - e.y1) * 0.95, angle: 0 };
  }
  return { cx: o.cx + 5, cy: o.cy - 3, w: o.w * 1.08, h: o.h * 1.1, angle: wrap90(o.angle + toRad(6)) };
}

export function DrawTool({ scene, initialMode = "oriented", initialObject = 0 }: { scene: Scene; initialMode?: DrawMode; initialObject?: number }) {
  const [mode, setModeState] = useState<DrawMode>(initialMode);
  const [sel, setSel] = useState(Math.min(initialObject, scene.objects.length - 1));
  // the box you drew, remembered per object; an example box until you draw one
  const [drawn, setDrawn] = useState<{ obj: number; box: RBox } | null>(null);
  const drag = useRef<Drag | null>(null);

  const truth = scene.objects[sel];
  const box = drawn && drawn.obj === sel ? drawn.box : exampleBox(truth.box, mode);
  const setBox = (b: RBox) => setDrawn({ obj: sel, box: b });

  const setMode = (m: DrawMode) => {
    setModeState(m);
    if (m === "upright" && box.angle !== 0) {
      const e = enclosingBox(box);
      setBox({ cx: (e.x1 + e.x2) / 2, cy: (e.y1 + e.y2) / 2, w: e.x2 - e.x1, h: e.y2 - e.y1, angle: 0 });
    }
  };
  const select = (i: number) => {
    setSel(i);
    setDrawn(null);
  };

  const onDown = (p: [number, number]) => {
    if (mode === "oriented") {
      const h = handleAt(box);
      if (Math.hypot(p[0] - h[0], p[1] - h[1]) < 22) {
        drag.current = { kind: "rotate" };
        return;
      }
    }
    if (inside(box, p) && Math.min(box.w, box.h) > 8) {
      drag.current = { kind: "move", dx: p[0] - box.cx, dy: p[1] - box.cy };
      return;
    }
    drag.current = { kind: "draw", start: p, moved: false };
  };
  const onMove = (p: [number, number]) => {
    const d = drag.current;
    if (!d) return;
    const x = Math.min(SCENE_W, Math.max(0, p[0]));
    const y = Math.min(SCENE_H, Math.max(0, p[1]));
    if (d.kind === "rotate") {
      setBox({ ...box, angle: wrap90(Math.atan2(x - box.cx, -(y - box.cy))) });
    } else if (d.kind === "move") {
      setBox({ ...box, cx: x - d.dx, cy: y - d.dy });
    } else {
      const dx = x - d.start[0];
      const dy = y - d.start[1];
      if (!d.moved && Math.hypot(dx, dy) < 5) return;
      d.moved = true;
      // the drag is the diagonal of a box at the current angle
      const a = mode === "oriented" ? box.angle : 0;
      const c = Math.cos(a);
      const s = Math.sin(a);
      setBox({ cx: d.start[0] + dx / 2, cy: d.start[1] + dy / 2, w: Math.max(2, Math.abs(dx * c + dy * s)), h: Math.max(2, Math.abs(-dx * s + dy * c)), angle: a });
    }
  };
  const onUp = (p: [number, number]) => {
    const d = drag.current;
    drag.current = null;
    if (d?.kind === "draw" && !d.moved) {
      // a click: select the smallest object under the pointer
      let best = -1;
      scene.objects.forEach((o, i) => {
        if (inside(o.box, p, 4) && (best < 0 || o.box.w * o.box.h < scene.objects[best].box.w * scene.objects[best].box.h)) best = i;
      });
      if (best >= 0 && best !== sel) select(best);
    }
  };

  const rIoU = rotatedIoU(box, truth.box);
  const uIoU = iouXYXY(enclosingBox(box), enclosingBox(truth.box));
  const canon = ultralyticsCanonical(box);
  const cls = scene.classIds[truth.cls];
  const pts = corners(box);
  const h = handleAt(box);
  const score = mode === "oriented" ? rIoU : uIoU;
  const wasted = wastedShare(truth.box);
  const fitForMe = () => {
    if (mode === "oriented") setBox({ ...truth.box });
    else {
      const e = enclosingBox(truth.box);
      setBox({ cx: (e.x1 + e.x2) / 2, cy: (e.y1 + e.y2) / 2, w: e.x2 - e.x1, h: e.y2 - e.y1, angle: 0 });
    }
  };

  return (
    <div className="flex flex-col gap-3" data-tool="draw">
      <Guide
        question="How well does your box fit the object, and why do upright boxes fit turned objects so badly?"
        lessons={["object-detection", "oriented-object-detection"]}
        steps={[
          {
            text: (
              <>
                The object to fit has a <b>yellow</b> outline. Pick another one by clicking it on the image or in the Object list.
              </>
            ),
          },
          {
            text:
              mode === "oriented" ? (
                <>
                  Fit the <b>blue</b> box: drag on empty space to draw it, drag inside it to move it, drag the round handle (or the angle slider) to turn it.
                </>
              ) : (
                <>
                  Fit the <b>blue</b> box: drag on empty space to draw it, drag inside it to move it. Upright boxes cannot turn.
                </>
              ),
            action: { label: "Fit it for me", onClick: fitForMe, tip: "Place your box exactly on the object, to see the best IoU this kind of box can reach." },
          },
          {
            text: (
              <>
                Read the <b>IoU</b> (overlap, 0 to 1). A detector counts a box as correct from 0.5. Then switch between Upright and Oriented and compare.
              </>
            ),
          },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0">
          <SceneView scene={scene} onDown={onDown} onMove={onMove} onUp={onUp} cursor="crosshair" data="draw">
            {scene.objects.map((o, i) =>
              i === sel ? null : <Outline key={i} points={polyPoints(o.box, mode === "oriented")} color={COL.truth} width={1} opacity={0.45} />,
            )}
            <Outline points={polyPoints(truth.box, false)} color={COL.truth} width={1.5} dash="5 4" data="truth-upright" />
            <Outline points={polyPoints(truth.box, true)} color={COL.truth} width={2.5} data="truth" />
            <Outline points={polyPoints(box, mode === "oriented")} color={COL.user} width={2.5} data="user" />
            {mode === "oriented" && (
              <g>
                <line x1={box.cx} y1={box.cy} x2={h[0]} y2={h[1]} stroke={COL.user} strokeWidth={1.5} strokeDasharray="3 3" />
                <circle cx={h[0]} cy={h[1]} r={10} fill="rgba(0,0,0,0.6)" stroke={COL.user} strokeWidth={2.5} data-handle="rotate" style={{ cursor: "grab" }} />
                <path d={`M${h[0] - 4} ${h[1] + 1} a4.5 4.5 0 1 1 3 3.5`} fill="none" stroke={COL.user} strokeWidth={1.5} pointerEvents="none" />
              </g>
            )}
            {pts.map(([x, y], i) => (
              <g key={i} pointerEvents="none">
                <circle cx={x} cy={y} r={8} fill="rgba(0,0,0,0.75)" stroke={COL.user} strokeWidth={1.5} />
                <text x={x} y={y + 3.5} textAnchor="middle" fontSize={10} fontWeight={700} fill={COL.user}>
                  {i + 1}
                </text>
              </g>
            ))}
            <Tag x={enclosingBox(truth.box).x1} y={enclosingBox(truth.box).y1} text={truth.cls} color={COL.truth} />
          </SceneView>
          <Legend
            items={[
              { color: COL.truth, label: "the object (its true rotated box)", thick: true },
              { color: COL.truth, label: "the upright box around it", dashed: true },
              { color: COL.user, label: "your box, corners numbered 1 to 4", thick: true },
            ]}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-foreground/80">Object to fit</span>
            <Tip text="Choose which object your box should fit. You can also click the object on the image.">
              <select value={sel} onChange={(e) => select(Number(e.target.value))} className="rounded-md border border-border bg-soft px-2 py-1.5 text-sm" data-object-select>
                {scene.objects.map((o, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {o.cls}
                  </option>
                ))}
              </select>
            </Tip>
          </label>
          <Segmented
            label="Your box"
            value={mode}
            options={[
              ["upright", "Upright"],
              ["oriented", "Oriented (can turn)"],
            ]}
            onChange={setMode}
            data="draw-mode"
            tips={{
              upright: "Your box keeps its sides horizontal and vertical, like a classic YOLO box.",
              oriented: "Your box can turn, like the boxes of aerial detectors (YOLO-OBB).",
            }}
          />
          {mode === "oriented" && (
            <Tip wrap className="block" text="Turns your box around its centre. Positive turns it clockwise; match the angle of the object to raise the IoU.">
              <Slider label="Turn your box (degrees)" value={Math.round(toDeg(box.angle))} min={-89} max={90} step={1} onChange={(v) => setBox({ ...box, angle: toRad(v) })} format={(v) => `${v}°`} />
            </Tip>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Stat label={mode === "oriented" ? "Your score: rotated IoU" : "Your score: upright IoU"} value={f3(score)} tone={score >= 0.5 ? "good" : "bad"} data={mode === "oriented" ? "riou" : "uiou"} />
            <Stat label={mode === "oriented" ? "Same boxes compared upright" : "Same boxes compared rotated"} value={f3(mode === "oriented" ? uIoU : rIoU)} data={mode === "oriented" ? "uiou" : "riou"} />
          </div>
          <Verdict tone={score >= 0.75 ? "good" : score >= 0.5 ? "info" : "warn"} title={score >= 0.75 ? "Tight fit." : score >= 0.5 ? "Counts as a match." : "Not a match yet."}>
            {score >= 0.5
              ? `IoU ${f3(score)} is at least 0.5, so a detector would count this box as finding the ${truth.cls}.`
              : `IoU ${f3(score)} is below 0.5: a detector would count this box as a miss. Move, resize${mode === "oriented" ? " or turn" : ""} it, or press "Fit it for me".`}
          </Verdict>
          <Verdict tone={wasted > 0.4 ? "warn" : "info"} title={`${pct(wasted)} of the upright box is background.`}>
            {wasted > 0.4
              ? `The ${truth.cls} is turned, so even a perfect upright box is mostly ${scene.id === "harbor" ? "water" : "background"}, and it overlaps its neighbours. That is why aerial detectors use oriented boxes.`
              : `This ${truth.cls} is almost upright, so an upright box fits it well.`}
          </Verdict>

          <details className="group rounded-lg border border-border">
            <Tip text="Open the numbers of your box: centre, size and angle (xywhr), and its lines in YOLO label files.">
            <summary className="cursor-pointer list-none px-3 py-2 text-sm font-medium hover:bg-soft">
              <span className="mr-1 inline-block transition group-open:rotate-90">›</span> Numbers behind your box: xywhr and the label lines
            </summary>
            </Tip>
            <div className="flex flex-col gap-2 border-t border-border p-3">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left font-mono text-xs" data-xywhr>
                  <caption className="sr-only">Your box as xywhr</caption>
                  <thead className="bg-soft font-sans text-foreground/75">
                    <tr>
                      <th className="px-2 py-1 font-medium">Form</th>
                      <th className="px-2 py-1 font-medium">x</th>
                      <th className="px-2 py-1 font-medium">y</th>
                      <th className="px-2 py-1 font-medium">w</th>
                      <th className="px-2 py-1 font-medium">h</th>
                      <th className="px-2 py-1 font-medium">r (rad)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        ["As drawn", box],
                        ["Canonical", canon],
                      ] as const
                    ).map(([l, b]) => (
                      <tr key={l} className="border-t border-border">
                        <td className="px-2 py-1 font-sans">{l}</td>
                        <td className="px-2 py-1">{b.cx.toFixed(1)}</td>
                        <td className="px-2 py-1">{b.cy.toFixed(1)}</td>
                        <td className="px-2 py-1">{b.w.toFixed(1)}</td>
                        <td className="px-2 py-1">{b.h.toFixed(1)}</td>
                        <td className="px-2 py-1" title={`${toDeg(b.angle).toFixed(1)} degrees`}>
                          {b.angle.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-foreground/65">
                x and y are the center, w and h the size in pixels, r the angle in radians. Canonical is the form Ultralytics stores for training: the long side as w, the angle in [-45, 135) degrees, here{" "}
                {toDeg(canon.angle).toFixed(1)}°.
              </p>
              <p className="text-xs text-foreground/70">Label lines for your box (normalized to the {SCENE_W} × {SCENE_H} scene, class {cls} = {truth.cls}):</p>
              <CopyLine label="YOLO (upright)" text={yoloLabelLine(cls, enclosingBox(box), SCENE_W, SCENE_H)} data="yolo-line" />
              <CopyLine label="YOLO-OBB (4 corners)" text={obbLabelLine(cls, box, SCENE_W, SCENE_H)} data="obb-line" />
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
