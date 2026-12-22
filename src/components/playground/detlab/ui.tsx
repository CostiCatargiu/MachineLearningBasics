"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { corners, enclosingBox } from "@/lib/rotated";
import type { RBox } from "@/lib/rotated";
import { lessonNumber } from "@/content/lessons";
import { SCENE_H, SCENE_W } from "./scenes";
import type { Scene } from "./scenes";
import { Tip } from "../Tip";

export { chip } from "../imagelab/parts";

const SHORT: Record<string, string> = {
  "object-detection": "Object detection",
  "detection-metrics": "Detection metrics",
  "small-object-detection": "Small object detection",
  "oriented-object-detection": "Oriented boxes and aerial detection",
};

export type DetLesson = keyof typeof SHORT;

export function LessonRef({ slug }: { slug: DetLesson }) {
  return (
    <Link href={`/lessons/${slug}`} className="text-accent-2 underline-offset-2 hover:underline">
      Lesson {lessonNumber(slug)}, {SHORT[slug]}
    </Link>
  );
}

/** One sentence on what the panel shows, and where it is explained. */
export function About({ children, lessons }: { children: ReactNode; lessons: DetLesson[] }) {
  return (
    <p className="text-sm text-foreground/80">
      {children}{" "}
      <span className="text-foreground/65">
        Explained in{" "}
        {lessons.map((l, i) => (
          <span key={l}>
            {i > 0 ? (i === lessons.length - 1 ? " and " : ", ") : ""}
            <LessonRef slug={l} />
          </span>
        ))}
        .
      </span>
    </p>
  );
}

/**
 * The guide at the top of each tool: the question the tool answers, then numbered steps to follow.
 * A step can carry a button that does it for you.
 */
export function Guide({
  question,
  steps,
  lessons,
}: {
  question: ReactNode;
  steps: { text: ReactNode; action?: { label: string; onClick: () => void; tip: string } }[];
  lessons: DetLesson[];
}) {
  return (
    <div className="rounded-xl border border-accent/30 bg-accent/5 p-3 sm:p-4" data-guide>
      <p className="text-sm font-semibold">{question}</p>
      <ol className="mt-2 grid gap-2 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2.5 rounded-lg border border-border bg-panel/70 p-2.5 text-sm">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-white" aria-hidden>
              {i + 1}
            </span>
            <span className="min-w-0 text-foreground/85">
              {s.text}
              {s.action && (
                <Tip text={s.action.tip}>
                  <button
                    type="button"
                    onClick={s.action.onClick}
                    className="mt-1.5 block rounded-md border border-accent/50 px-2 py-0.5 text-xs font-medium text-accent hover:bg-accent/10"
                  >
                    {s.action.label}
                  </button>
                </Tip>
              )}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-foreground/65">
        Explained in{" "}
        {lessons.map((l, i) => (
          <span key={l}>
            {i > 0 ? (i === lessons.length - 1 ? " and " : ", ") : ""}
            <LessonRef slug={l} />
          </span>
        ))}
        .
      </p>
    </div>
  );
}

/** A result in words: what the numbers mean right now. Green when good, amber when there is a lesson in it. */
export function Verdict({ tone, title, children }: { tone: "good" | "warn" | "info"; title: string; children: ReactNode }) {
  const cls =
    tone === "good"
      ? "border-emerald-400/40 bg-emerald-400/10"
      : tone === "warn"
        ? "border-amber-400/50 bg-amber-400/10"
        : "border-border bg-soft";
  const icon = tone === "good" ? "✓" : tone === "warn" ? "!" : "i";
  const iconCls = tone === "good" ? "bg-emerald-500 text-white" : tone === "warn" ? "bg-amber-500 text-black" : "bg-soft-strong text-foreground";
  return (
    <div className={`flex gap-2.5 rounded-lg border p-2.5 text-sm ${cls}`} aria-live="polite" data-verdict={tone}>
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${iconCls}`} aria-hidden>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="font-semibold">{title}</span> <span className="text-foreground/85">{children}</span>
      </span>
    </div>
  );
}

/** A short colour key for the overlay, shown right under the scene. */
export function Legend({ items }: { items: { color: string; label: string; dashed?: boolean; thick?: boolean }[] }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/75" aria-label="Colour key">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1">
          <svg width="20" height="10" aria-hidden="true">
            <line x1="1" y1="5" x2="19" y2="5" stroke="rgba(0,0,0,0.6)" strokeWidth={it.thick ? 5 : 4} />
            <line x1="1" y1="5" x2="19" y2="5" stroke={it.color} strokeWidth={it.thick ? 3 : 2.5} strokeDasharray={it.dashed ? "4 2" : undefined} />
          </svg>
          {it.label}
        </span>
      ))}
    </div>
  );
}

/** A row of buttons where one is on. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  data,
  tips,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
  data?: string;
  /** The hover tip of each option. */
  tips?: Partial<Record<T, string>>;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1 text-xs">
      <span className="mr-1 text-sm text-foreground/80">{label}:</span>
      {options.map(([v, l]) => {
        const button = (
          <button
            key={v}
            type="button"
            aria-pressed={value === v}
            data-choice={data ? `${data}-${v}` : undefined}
            onClick={() => onChange(v)}
            className={`rounded-md px-2.5 py-1 text-xs transition ${value === v ? "bg-accent text-white" : "bg-soft text-foreground/80 hover:bg-soft-strong"}`}
          >
            {l}
          </button>
        );
        const tip = tips?.[v];
        return tip ? (
          <Tip key={v} text={tip}>
            {button}
          </Tip>
        ) : (
          button
        );
      })}
    </div>
  );
}

export function Stat({ label, value, tone, data }: { label: string; value: ReactNode; tone?: "good" | "bad" | "warn"; data?: string }) {
  const color = tone === "good" ? "text-emerald-300" : tone === "bad" ? "text-red-300" : tone === "warn" ? "text-amber-300" : "text-foreground";
  return (
    <div className="min-w-0 rounded-lg border border-border bg-inset px-2.5 py-1.5" data-stat={data}>
      <p className="text-[11px] leading-tight text-foreground/65">{label}</p>
      <p className={`font-mono text-lg font-semibold leading-tight ${color}`}>{value}</p>
    </div>
  );
}

// Overlay colours: chosen to read on the drawn scenes in both themes (the scene image itself does not change with the theme).
export const COL = {
  truth: "#ffd60a",
  user: "#2ee6ff",
  tp: "#22e07a",
  dup: "#ff9f1a",
  fp: "#ff4d4d",
  removed: "#e2e8f0",
  current: "#ff4fd8",
};

/** The polygon of a box: its 4 corners when oriented, its enclosing upright box otherwise. */
export function polyPoints(b: RBox, oriented: boolean): string {
  if (oriented) return corners(b).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const e = enclosingBox(b);
  return `${e.x1.toFixed(1)},${e.y1.toFixed(1)} ${e.x2.toFixed(1)},${e.y1.toFixed(1)} ${e.x2.toFixed(1)},${e.y2.toFixed(1)} ${e.x1.toFixed(1)},${e.y2.toFixed(1)}`;
}

/** A box outline with a dark halo underneath, so it reads on light and dark parts of the scene. */
export function Outline({ points, color, width = 2, dash, opacity = 1, data }: { points: string; color: string; width?: number; dash?: string; opacity?: number; data?: string }) {
  return (
    <g opacity={opacity} data-box={data}>
      <polygon points={points} fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth={width + 2} strokeLinejoin="round" />
      <polygon points={points} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash} strokeLinejoin="round" />
    </g>
  );
}

/** Text on the scene with a dark background pill. */
export function Tag({ x, y, text, color }: { x: number; y: number; text: string; color: string }) {
  const w = text.length * 6.4 + 8;
  const left = Math.min(Math.max(x, 0), SCENE_W - w);
  const top = Math.min(Math.max(y - 15, 0), SCENE_H - 15);
  return (
    <g pointerEvents="none">
      <rect x={left} y={top} width={w} height={15} rx={3} fill="rgba(0,0,0,0.72)" />
      <text x={left + 4} y={top + 11} fontSize={11} fontFamily="ui-monospace, monospace" fill={color}>
        {text}
      </text>
    </g>
  );
}

/** Paints a scene into a canvas; the canvas has a fixed pixel size and is scaled by CSS. */
export function SceneCanvas({ scene, scale, label, className = "" }: { scene: Scene; scale: number; label: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    scene.draw(ctx);
  }, [scene, scale]);
  return <canvas ref={ref} width={Math.round(SCENE_W * scale)} height={Math.round(SCENE_H * scale)} role="img" aria-label={label} className={`block h-auto w-full ${className}`} />;
}

/** The scene with an SVG overlay in scene coordinates (640 × 480). Pointer handlers get scene coordinates. */
export function SceneView({
  scene,
  children,
  onDown,
  onMove,
  onUp,
  cursor = "default",
  data,
}: {
  scene: Scene;
  children?: ReactNode;
  onDown?: (p: [number, number], e: ReactPointerEvent<SVGSVGElement>) => void;
  onMove?: (p: [number, number], e: ReactPointerEvent<SVGSVGElement>) => void;
  onUp?: (p: [number, number], e: ReactPointerEvent<SVGSVGElement>) => void;
  cursor?: string;
  data?: string;
}) {
  const at = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SCENE_W, ((e.clientY - r.top) / r.height) * SCENE_H];
  };
  const interactive = !!onDown;
  return (
    <div className="relative overflow-hidden rounded-lg border border-border bg-black" data-scene-view={data}>
      <SceneCanvas scene={scene} scale={1.5} label={`Scene: ${scene.about}`} />
      <svg
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        className={`absolute inset-0 h-full w-full ${interactive ? "touch-none select-none" : ""}`}
        style={{ cursor }}
        onPointerDown={
          onDown
            ? (e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onDown(at(e), e);
              }
            : undefined
        }
        onPointerMove={onMove ? (e) => onMove(at(e), e) : undefined}
        onPointerUp={onUp ? (e) => onUp(at(e), e) : undefined}
        onPointerCancel={onUp ? (e) => onUp(at(e), e) : undefined}
      >
        {children}
      </svg>
    </div>
  );
}

export const pct = (v: number) => `${Math.round(v * 100)} %`;
export const f3 = (v: number) => v.toFixed(3);
