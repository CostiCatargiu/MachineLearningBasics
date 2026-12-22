"use client";

import { useState } from "react";
import { DemoFrame, Slider } from "./ui";
import { corners, enclosingBox, obbLabelLine, ultralyticsCanonical, wastedShare, yoloLabelLine, type RBox } from "@/lib/rotated";
import { DEG, fmt, planeShape, pointsAttr, r1, shipShape, toDeg } from "./obb23/shapes";

const IMG = 640;
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const VIOLET = "#7c5cff";

type Shape = "ship" | "plane";

export function OrientedBoxDemo() {
  const [deg, setDeg] = useState(30);
  const [w, setW] = useState(240);
  const [h, setH] = useState(60);
  const [shape, setShape] = useState<Shape>("ship");

  const box: RBox = { cx: 320, cy: 320, w, h, angle: deg * DEG };
  const pts = corners(box);
  const up = enclosingBox(box);
  const upW = up.x2 - up.x1;
  const upH = up.y2 - up.y1;
  const waste = wastedShare(box);
  const canon = ultralyticsCanonical(box);
  const canonDeg = toDeg(canon.angle);
  const nearSeam = canonDeg < -40 || canonDeg > 130;
  const swapped = w < h;
  const outline = shape === "ship" ? shipShape(box) : planeShape(box);

  // angle arc from the +x axis to the w edge direction, radius 60
  const arcR = 60;
  const a = deg * DEG;
  const ex = 320 + arcR * Math.cos(a);
  const ey = 320 + arcR * Math.sin(a);
  const large = Math.abs(deg) > 180 ? 1 : 0;
  const sweep = deg >= 0 ? 1 : 0;
  const tip = [320 + (w / 2) * Math.cos(a), 320 + (w / 2) * Math.sin(a)];

  return (
    <DemoFrame
      title="An oriented box, its upright box and its labels"
      subtitle="Turn and resize the object in a 640 × 640 image. Corners are numbered in the order Ultralytics uses; the dashed box is what an upright detector would draw."
    >
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <svg viewBox="0 0 640 640" className="mx-auto h-auto w-full max-w-md rounded-xl border border-border bg-soft text-foreground" role="img" aria-label={`A ${shape} at ${deg} degrees with its rotated box and its upright box`}>
            {[160, 320, 480].map((g) => (
              <g key={g} stroke="currentColor" strokeOpacity={0.08}>
                <line x1={g} y1={0} x2={g} y2={640} />
                <line x1={0} y1={g} x2={640} y2={g} />
              </g>
            ))}
            <rect x={r1(up.x1)} y={r1(up.y1)} width={r1(upW)} height={r1(upH)} fill={PINK} fillOpacity={0.08} stroke={PINK} strokeWidth={3} strokeDasharray="12 8" />
            <polygon points={pointsAttr(outline)} fill="currentColor" fillOpacity={0.35} stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
            <polygon points={pointsAttr(pts)} fill={CYAN} fillOpacity={0.12} stroke={CYAN} strokeWidth={4} />
            <line x1={320} y1={320} x2={400} y2={320} stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
            <line x1={320} y1={320} x2={r1(tip[0])} y2={r1(tip[1])} stroke={VIOLET} strokeWidth={3} />
            {deg !== 0 && (
              <path d={`M ${320 + arcR} 320 A ${arcR} ${arcR} 0 ${large} ${sweep} ${r1(ex)} ${r1(ey)}`} stroke={VIOLET} strokeWidth={3} fill="none" />
            )}
            <circle cx={320} cy={320} r={6} fill={VIOLET} />
            {pts.map(([x, y], i) => (
              <g key={i}>
                <circle cx={r1(x)} cy={r1(y)} r={20} fill="currentColor" fillOpacity={0.12} stroke={CYAN} strokeWidth={3} />
                <text x={r1(x)} y={r1(y) + 9} textAnchor="middle" fontSize={26} fontWeight={700} fill="currentColor">
                  {i + 1}
                </text>
              </g>
            ))}
            <text x={16} y={36} fontSize={26} fill="currentColor">
              θ = {deg}°
            </text>
            <text x={16} y={624} fontSize={24} fill="currentColor" opacity={0.75}>
              upright box {fmt(upW)} × {fmt(upH)}
            </text>
          </svg>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
            {(["ship", "plane"] as Shape[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setShape(s)}
                aria-pressed={shape === s}
                className={`rounded-lg border px-3 py-1 ${shape === s ? "border-accent bg-accent/20 font-semibold" : "border-border bg-soft hover:bg-soft-strong"}`}
              >
                {s === "ship" ? "Ship" : "Plane"}
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <div className="space-y-3">
            <Slider label="Angle θ (degrees)" value={deg} min={-90} max={180} step={1} onChange={setDeg} format={(v) => `${v}°`} />
            <Slider label="Width w (pixels)" value={w} min={20} max={400} step={2} onChange={setW} format={(v) => `${v}`} />
            <Slider label="Height h (pixels)" value={h} min={10} max={200} step={2} onChange={setH} format={(v) => `${v}`} />
          </div>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg border border-border bg-soft p-2.5">
              <div className="text-xs text-foreground/60">Object area w · h</div>
              <div className="font-mono">{(w * h).toLocaleString("en-US")} px²</div>
            </div>
            <div className="rounded-lg border border-border bg-soft p-2.5">
              <div className="text-xs text-foreground/60">Upright box area</div>
              <div className="font-mono">{Math.round(upW * upH).toLocaleString("en-US")} px²</div>
            </div>
            <div className="col-span-2 rounded-lg border border-border bg-soft p-2.5">
              <div className="text-xs text-foreground/60">Background inside the upright box</div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg font-semibold" data-testid="obb-waste">
                  {fmt(100 * waste)} %
                </span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10">
                  <span className="block h-full rounded-full bg-pink-400" style={{ width: `${Math.max(0, Math.min(100, 100 * waste))}%` }} />
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-foreground/60">
                  <th className="py-1 pr-2 font-medium" />
                  <th className="py-1 pr-2 font-medium">w</th>
                  <th className="py-1 pr-2 font-medium">h</th>
                  <th className="py-1 font-medium">angle</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                <tr className="border-t border-border">
                  <td className="py-1.5 pr-2 font-sans text-foreground/80">As set</td>
                  <td className="pr-2">{w}</td>
                  <td className="pr-2">{h}</td>
                  <td>
                    {deg}° = {fmt(deg * DEG, 3)} rad
                  </td>
                </tr>
                <tr className="border-t border-border" data-testid="obb-canon">
                  <td className="py-1.5 pr-2 font-sans text-foreground/80">Canonical</td>
                  <td className="pr-2">{canon.w}</td>
                  <td className="pr-2">{canon.h}</td>
                  <td className={nearSeam ? "font-semibold text-amber-600 dark:text-amber-300" : ""}>
                    {fmt(canonDeg, 0)}° = {fmt(canon.angle, 3)} rad
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-foreground/70">
            Canonical form: the longer side is w and the angle lies in [-45°, 135°).
            {swapped && " Here h is longer, so the canonical form swaps w and h and adds 90°."}
          </p>
          {nearSeam && (
            <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm" data-testid="obb-seam">
              Near the seam: one more degree past 135° makes the canonical angle jump to -45°, although the box barely moves.
            </p>
          )}

          <div className="space-y-2 text-sm">
            <div>
              <div className="text-xs text-foreground/60">OBB label line (class 0, 4 corners, normalized by 640)</div>
              <code className="block rounded-md bg-soft px-2 py-1.5 font-mono text-xs break-all" data-testid="obb-line">
                {obbLabelLine(0, box, IMG, IMG)}
              </code>
            </div>
            <div>
              <div className="text-xs text-foreground/60">Upright YOLO label line (class, center, width, height)</div>
              <code className="block rounded-md bg-soft px-2 py-1.5 font-mono text-xs break-all">{yoloLabelLine(0, up, IMG, IMG)}</code>
            </div>
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
