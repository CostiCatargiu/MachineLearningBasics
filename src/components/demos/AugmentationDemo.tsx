"use client";

import { useId, useState } from "react";
import { DemoFrame, Slider, Button, seeded } from "./ui";
import { Choice, ChoiceRow } from "./toolbox/Choice";
import { IMG_H, IMG_W, SCENES, SceneImage } from "./toolbox/augScenes";
import type { Box, SceneId } from "./toolbox/augScenes";

type Op = "hflip" | "vflip" | "rotate" | "crop" | "light" | "hue" | "blur" | "noise" | "cutout";
type Params = {
  rot: number;
  zoom: number;
  panX: number;
  panY: number;
  bright: number;
  contrast: number;
  hue: number;
  blur: number;
  noise: number;
  cutSize: number;
  cutX: number;
  cutY: number;
};

const OPS: { id: Op; label: string; geometric: boolean; lib: string }[] = [
  { id: "hflip", label: "Horizontal flip", geometric: true, lib: "HorizontalFlip" },
  { id: "vflip", label: "Vertical flip", geometric: true, lib: "VerticalFlip" },
  { id: "rotate", label: "Rotate", geometric: true, lib: "Rotate" },
  { id: "crop", label: "Crop and scale", geometric: true, lib: "RandomResizedCrop" },
  { id: "light", label: "Brightness and contrast", geometric: false, lib: "RandomBrightnessContrast" },
  { id: "hue", label: "Hue shift", geometric: false, lib: "HueSaturationValue" },
  { id: "blur", label: "Blur", geometric: false, lib: "GaussianBlur" },
  { id: "noise", label: "Noise", geometric: false, lib: "GaussNoise" },
  { id: "cutout", label: "Cutout", geometric: false, lib: "CoarseDropout" },
];

const START: Params = { rot: 15, zoom: 1.3, panX: 0, panY: 0.3, bright: 0.12, contrast: 1.25, hue: 120, blur: 1.5, noise: 0.25, cutSize: 0.28, cutX: 0.3, cutY: 0.68 };
const NONE: Record<Op, boolean> = { hflip: false, vflip: false, rotate: false, crop: false, light: false, hue: false, blur: false, noise: false, cutout: false };

// 2D affine maps in SVG order: x' = a x + c y + e, y' = b x + d y + f.
type M = [number, number, number, number, number, number];
const I: M = [1, 0, 0, 1, 0, 0];
const mul = (p: M, q: M): M => [
  p[0] * q[0] + p[2] * q[1],
  p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3],
  p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4],
  p[1] * q[4] + p[3] * q[5] + p[5],
];
const apply = (m: M, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });

function geometry(on: Record<Op, boolean>, p: Params): M {
  let m = I;
  if (on.hflip) m = mul([-1, 0, 0, 1, IMG_W, 0], m);
  if (on.vflip) m = mul([1, 0, 0, -1, 0, IMG_H], m);
  if (on.rotate) {
    const t = (p.rot * Math.PI) / 180;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const cx = IMG_W / 2;
    const cy = IMG_H / 2;
    m = mul([c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy], m);
  }
  if (on.crop) {
    const z = p.zoom;
    const wx = IMG_W / 2 + p.panX * (IMG_W / 2 - IMG_W / (2 * z));
    const wy = IMG_H / 2 + p.panY * (IMG_H / 2 - IMG_H / (2 * z));
    m = mul([z, 0, 0, z, IMG_W / 2 - z * wx, IMG_H / 2 - z * wy], m);
  }
  return m;
}

const area = (b: Box) => Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
const r0 = (v: number) => Math.round(v);

function moveBox(m: M, b: Box) {
  const pts = [apply(m, b.x1, b.y1), apply(m, b.x2, b.y1), apply(m, b.x2, b.y2), apply(m, b.x1, b.y2)];
  const raw: Box = {
    x1: Math.min(...pts.map((q) => q.x)),
    y1: Math.min(...pts.map((q) => q.y)),
    x2: Math.max(...pts.map((q) => q.x)),
    y2: Math.max(...pts.map((q) => q.y)),
  };
  const clipped: Box = {
    x1: Math.max(0, raw.x1),
    y1: Math.max(0, raw.y1),
    x2: Math.min(IMG_W, raw.x2),
    y2: Math.min(IMG_H, raw.y2),
  };
  return { pts, raw, clipped, visible: area(raw) > 0 ? area(clipped) / area(raw) : 0 };
}

function cutRect(p: Params): Box {
  const s = p.cutSize * IMG_H;
  const x = p.cutX * IMG_W - s / 2;
  const y = p.cutY * IMG_H - s / 2;
  return { x1: x, y1: y, x2: x + s, y2: y + s };
}

function overlap(a: Box, b: Box) {
  return area({ x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), x2: Math.min(a.x2, b.x2), y2: Math.min(a.y2, b.y2) });
}

type Warn = { level: "bad" | "care" | "ok"; text: string };

function warnings(scene: SceneId, on: Record<Op, boolean>, p: Params, visible: number, hidden: number): Warn[] {
  const w: Warn[] = [];
  const upside = on.vflip !== (on.rotate && Math.abs(p.rot) > 150);
  if (scene === "digit") {
    if (on.vflip && on.hflip) w.push({ level: "bad", text: "Flipped both ways, the 6 is a 6 turned upside down, which is a 9. The label \"6\" is now wrong." });
    else if (on.vflip) w.push({ level: "bad", text: "Upside down, a 6 looks like a mirrored 9. Never flip digits vertically: 6 and 9 swap meaning." });
    else if (on.hflip) w.push({ level: "bad", text: "A mirrored 6 is not a digit anyone writes. The model learns shapes it will never see." });
    if (on.rotate && Math.abs(p.rot) > 30) w.push({ level: "care", text: "Large rotations of digits make 6 and 9 hard to tell apart. Keep rotations small, about ±15 degrees." });
  }
  if (scene === "sign") {
    if (on.hflip || on.vflip) w.push({ level: "bad", text: "Flipped text no longer reads \"STOP\". For OCR, a flip breaks the label." });
    if (on.hue && Math.abs(p.hue) > 40) w.push({ level: "bad", text: "The red color is part of what a stop sign means. A large hue shift makes a sign that does not exist." });
  }
  if (scene === "street") {
    if (upside) w.push({ level: "care", text: "The label \"car\" still holds, but cars are never upside down in road images. Vertical flips waste training on impossible scenes." });
    if (on.hue && Math.abs(p.hue) > 40) w.push({ level: "ok", text: "A car of another color is still a car: a hue shift is safe here." });
  }
  if (on.rotate && Math.abs(p.rot) > 5 && Math.abs(p.rot) < 175)
    w.push({ level: "care", text: "After a rotation the new box is the smallest upright box around the rotated corners, so it fits the object more loosely." });
  if (visible < 0.999 && visible >= 0.3) w.push({ level: "care", text: `The crop cuts the object: ${Math.round(visible * 100)}% of its box is left. The box is clipped to the image.` });
  if (visible <= 0) w.push({ level: "bad", text: "The object is completely outside the crop. Its box is dropped, so the image no longer has this label." });
  else if (visible < 0.3)
    w.push({ level: "bad", text: `Only ${Math.round(visible * 100)}% of the box is left. A common rule drops boxes below 30%, so the image no longer has this label.` });
  if (hidden > 0.6) w.push({ level: "care", text: `The cutout hides ${Math.round(hidden * 100)}% of the object. A little occlusion is useful; hiding all of it removes the evidence for the label.` });
  return w;
}

export function AugmentationDemo() {
  const uid = useId().replace(/:/g, "");
  const [scene, setScene] = useState<SceneId>("street");
  const [on, setOn] = useState<Record<Op, boolean>>({ ...NONE, hflip: true });
  const [p, setP] = useState<Params>(START);
  const [seed, setSeed] = useState(0);
  const [showNaive, setShowNaive] = useState(false);

  const sc = SCENES.find((s) => s.id === scene)!;
  const m = geometry(on, p);
  const moved = moveBox(m, sc.box);
  const cut = cutRect(p);
  const hidden = on.cutout && area(moved.clipped) > 0 ? overlap(moved.clipped, cut) / area(moved.clipped) : 0;
  const warns = warnings(scene, on, p, moved.visible, hidden);
  const anyPixel = on.light || on.hue || on.blur || on.noise;
  const set = (k: keyof Params) => (v: number) => setP((q) => ({ ...q, [k]: v }));
  const toggle = (o: Op) => setOn((q) => ({ ...q, [o]: !q[o] }));

  const randomize = () => {
    const next = seed + 1;
    const rand = seeded(9001 + next * 7919);
    const pick = (prob: number) => rand() < prob;
    const between = (a: number, b: number) => a + (b - a) * rand();
    setSeed(next);
    setOn({
      hflip: pick(0.5),
      vflip: pick(0.2),
      rotate: pick(0.5),
      crop: pick(0.5),
      light: pick(0.6),
      hue: pick(0.3),
      blur: pick(0.3),
      noise: pick(0.3),
      cutout: pick(0.3),
    });
    setP({
      rot: Math.round(between(-25, 25)),
      zoom: Math.round(between(1.05, 1.7) * 100) / 100,
      panX: Math.round(between(-1, 1) * 100) / 100,
      panY: Math.round(between(-1, 1) * 100) / 100,
      bright: Math.round(between(-0.25, 0.25) * 100) / 100,
      contrast: Math.round(between(0.7, 1.4) * 100) / 100,
      hue: Math.round(between(-90, 90)),
      blur: Math.round(between(0.5, 3) * 10) / 10,
      noise: Math.round(between(0.1, 0.4) * 100) / 100,
      cutSize: Math.round(between(0.15, 0.35) * 100) / 100,
      cutX: Math.round(between(0.15, 0.85) * 100) / 100,
      cutY: Math.round(between(0.2, 0.8) * 100) / 100,
    });
  };

  const slope = on.light ? p.contrast : 1;
  const intercept = on.light ? 0.5 - 0.5 * p.contrast + p.bright : 0;
  const filterId = `${uid}-aug`;
  const clipId = `${uid}-clip`;
  const tag = (b: Box, color: string, text: string) => {
    const w = text.length * 7.4 + 10;
    const above = b.y1 >= 18;
    const tx = Math.min(Math.max(0, b.x1), IMG_W - w);
    return (
      <g pointerEvents="none">
        <rect x={tx} y={above ? b.y1 - 17 : b.y1} width={w} height={17} rx={3} fill={color} />
        <text x={tx + 5} y={above ? b.y1 - 4.5 : b.y1 + 12.5} fontSize={12} fontWeight={700} fill="#0b1020">
          {text}
        </text>
      </g>
    );
  };

  const boxLabel = (b: Box) => `(${r0(b.x1)}, ${r0(b.y1)}, ${r0(b.x2)}, ${r0(b.y2)})`;
  const active = OPS.filter((o) => on[o.id]);

  return (
    <DemoFrame
      title="Data augmentation"
      subtitle="Turn transforms on and off, or press Randomize. Geometric transforms move the bounding box with the image; color, blur and noise change only the pixels. The notes below say when a transform would break the label."
    >
      <div data-demo="augmentation" className="space-y-4">
        <ChoiceRow label="Image">
          {SCENES.map((s) => (
            <Choice key={s.id} active={scene === s.id} onClick={() => setScene(s.id)}>
              {s.label}
            </Choice>
          ))}
        </ChoiceRow>

        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="min-w-0">
            <svg viewBox={`0 0 ${IMG_W} ${IMG_H}`} className="block h-auto w-full rounded-lg border border-border" role="img" aria-label={`Original image with the ${sc.cls} box ${boxLabel(sc.box)}.`}>
              <SceneImage id={scene} idp={`${uid}-o`} />
              <rect x={sc.box.x1} y={sc.box.y1} width={sc.box.x2 - sc.box.x1} height={sc.box.y2 - sc.box.y1} fill="none" stroke="#fde047" strokeWidth={2.5} />
              {tag(sc.box, "#fde047", sc.cls)}
            </svg>
            <figcaption className="mt-1 text-xs text-foreground/60">
              Original, box <span className="font-mono">{boxLabel(sc.box)}</span>
            </figcaption>
          </figure>
          <figure className="min-w-0">
            <svg
              viewBox={`0 0 ${IMG_W} ${IMG_H}`}
              className="block h-auto w-full rounded-lg border border-accent/60"
              role="img"
              aria-label={`Augmented image with ${active.length ? active.map((o) => o.label.toLowerCase()).join(", ") : "no transforms"}; the box is now ${boxLabel(moved.clipped)}.`}
            >
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={0} width={IMG_W} height={IMG_H} />
                </clipPath>
                <filter id={filterId} x={0} y={0} width={IMG_W} height={IMG_H} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
                  <feComponentTransfer in="SourceGraphic" result="lit">
                    <feFuncR type="linear" slope={slope} intercept={intercept} />
                    <feFuncG type="linear" slope={slope} intercept={intercept} />
                    <feFuncB type="linear" slope={slope} intercept={intercept} />
                  </feComponentTransfer>
                  <feColorMatrix in="lit" type="hueRotate" values={String(on.hue ? p.hue : 0)} result="hued" />
                  <feGaussianBlur in="hued" stdDeviation={on.blur ? p.blur : 0} result="blurred" />
                  <feTurbulence type="fractalNoise" baseFrequency={0.8} numOctaves={1} seed={seed + 1} result="turb" />
                  <feColorMatrix in="turb" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 1" result="grain" />
                  <feComposite in="blurred" in2="grain" operator="arithmetic" k1={0} k2={1} k3={on.noise ? p.noise : 0} k4={on.noise ? -p.noise / 2 : 0} />
                </filter>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <rect x={0} y={0} width={IMG_W} height={IMG_H} fill="#000" />
                <g filter={anyPixel ? `url(#${filterId})` : undefined}>
                  <g transform={`matrix(${m.join(" ")})`}>
                    <SceneImage id={scene} idp={`${uid}-a`} />
                  </g>
                </g>
                {on.cutout && <rect x={cut.x1} y={cut.y1} width={cut.x2 - cut.x1} height={cut.y2 - cut.y1} fill="#6b7280" />}
                {showNaive && (
                  <rect
                    x={sc.box.x1}
                    y={sc.box.y1}
                    width={sc.box.x2 - sc.box.x1}
                    height={sc.box.y2 - sc.box.y1}
                    fill="none"
                    stroke="#f87171"
                    strokeWidth={2.5}
                    strokeDasharray="7 5"
                  />
                )}
                {on.rotate && moved.visible > 0 && (
                  <polygon points={moved.pts.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#fde047" strokeOpacity={0.6} strokeWidth={1.5} strokeDasharray="4 4" />
                )}
                {moved.visible > 0 && (
                  <>
                    <rect
                      x={moved.clipped.x1}
                      y={moved.clipped.y1}
                      width={moved.clipped.x2 - moved.clipped.x1}
                      height={moved.clipped.y2 - moved.clipped.y1}
                      fill="none"
                      stroke={moved.visible < 0.3 ? "#f87171" : "#34d399"}
                      strokeWidth={2.5}
                    />
                    {tag(moved.clipped, moved.visible < 0.3 ? "#f87171" : "#34d399", moved.visible < 0.3 ? `${sc.cls}: dropped` : sc.cls)}
                  </>
                )}
              </g>
            </svg>
            <figcaption className="mt-1 text-xs text-foreground/60">
              Augmented, box <span className="font-mono">{moved.visible > 0 ? boxLabel(moved.clipped) : "outside the image"}</span>
              {showNaive && <span className="text-red-400"> · dashed red: the old box, if you forget to move it</span>}
            </figcaption>
          </figure>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button primary onClick={randomize}>
            Randomize
          </Button>
          <Button onClick={() => setOn({ ...NONE })}>Clear all</Button>
          <label className="ml-1 flex items-center gap-2 text-sm text-foreground/80">
            <input type="checkbox" checked={showNaive} onChange={(e) => setShowNaive(e.target.checked)} />
            Show the box if you forget to move it
          </label>
          <span className="text-xs text-foreground/50">seed {seed}</span>
        </div>

        <div className="space-y-2" aria-live="polite">
          {warns.length === 0 ? (
            <p className="rounded-lg border border-emerald-400/30 bg-emerald-400/10 p-2 text-sm text-foreground/80">
              ✓ The label still holds: this is still a {sc.cls === "car" ? "car" : `"${sc.cls}"`}, and the box fits it.
            </p>
          ) : (
            warns.map((w) => (
              <p
                key={w.text}
                className={`rounded-lg border p-2 text-sm ${
                  w.level === "bad"
                    ? "border-red-400/40 bg-red-500/10 text-foreground/90"
                    : w.level === "care"
                      ? "border-amber-400/40 bg-amber-400/10 text-foreground/85"
                      : "border-emerald-400/30 bg-emerald-400/10 text-foreground/80"
                }`}
              >
                {w.level === "bad" ? "✗ " : w.level === "care" ? "⚠ " : "✓ "}
                {w.text}
              </p>
            ))
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OPS.map((o) => (
            <div key={o.id} className={`rounded-xl border p-3 ${on[o.id] ? "border-accent/60 bg-accent/5" : "border-border bg-soft"}`}>
              <label className="flex items-center justify-between gap-2 text-sm font-medium">
                <span className="flex items-center gap-2">
                  <input type="checkbox" checked={on[o.id]} onChange={() => toggle(o.id)} />
                  {o.label}
                </span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${o.geometric ? "bg-cyan-400/15 text-cyan-300" : "bg-pink-400/15 text-pink-300"}`}>
                  {o.geometric ? "moves box" : "pixels only"}
                </span>
              </label>
              {on[o.id] && (
                <div className="mt-2 space-y-2">
                  {o.id === "rotate" && <Slider label="angle" value={p.rot} min={-180} max={180} step={1} onChange={set("rot")} format={(v) => `${v}°`} />}
                  {o.id === "crop" && (
                    <>
                      <Slider label="zoom" value={p.zoom} min={1} max={2.5} step={0.05} onChange={set("zoom")} format={(v) => `${v.toFixed(2)}×`} />
                      <Slider label="window x" value={p.panX} min={-1} max={1} step={0.05} onChange={set("panX")} />
                      <Slider label="window y" value={p.panY} min={-1} max={1} step={0.05} onChange={set("panY")} />
                    </>
                  )}
                  {o.id === "light" && (
                    <>
                      <Slider label="brightness" value={p.bright} min={-0.4} max={0.4} step={0.01} onChange={set("bright")} format={(v) => (v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2))} />
                      <Slider label="contrast" value={p.contrast} min={0.4} max={1.8} step={0.05} onChange={set("contrast")} format={(v) => `${v.toFixed(2)}×`} />
                    </>
                  )}
                  {o.id === "hue" && <Slider label="hue" value={p.hue} min={-180} max={180} step={5} onChange={set("hue")} format={(v) => `${v}°`} />}
                  {o.id === "blur" && <Slider label="sigma" value={p.blur} min={0.5} max={5} step={0.1} onChange={set("blur")} format={(v) => `${v.toFixed(1)} px`} />}
                  {o.id === "noise" && <Slider label="strength" value={p.noise} min={0.05} max={0.8} step={0.05} onChange={set("noise")} />}
                  {o.id === "cutout" && (
                    <>
                      <Slider label="size" value={p.cutSize} min={0.1} max={0.6} step={0.01} onChange={set("cutSize")} />
                      <Slider label="x" value={p.cutX} min={0} max={1} step={0.01} onChange={set("cutX")} />
                      <Slider label="y" value={p.cutY} min={0} max={1} step={0.01} onChange={set("cutY")} />
                    </>
                  )}
                </div>
              )}
              <p className="mt-1 font-mono text-[11px] text-foreground/45">A.{o.lib}</p>
            </div>
          ))}
        </div>
      </div>
    </DemoFrame>
  );
}
