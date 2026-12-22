"use client";

import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { Slider } from "../../demos/ui";
import { ImgCanvas, downloadPng } from "../../demos/opencv/ImgCanvas";
import type { Img } from "../../demos/opencv/imgproc";
import { histogram, toGray } from "../../demos/opencv/imgproc";
import type { ParamSpec, Params } from "../../demos/opencv/pipeline";
import { lessonNumber } from "@/content/lessons";
import type { LessonSlug } from "./filters";
import { paramTip } from "./tips";
import { Tip } from "../Tip";

export const chip = (active: boolean) =>
  `rounded-md px-2.5 py-1 text-xs transition ${active ? "bg-accent text-white" : "bg-soft text-foreground/80 hover:bg-soft-strong"}`;

const decimals = (step: number) => (step >= 1 ? 0 : step >= 0.1 ? 1 : 2);

/** Sliders and choice buttons for the parameters of an operation. */
export function ParamControls({ specs, params, onChange }: { specs: ParamSpec[]; params: Params; onChange: (key: string, v: number) => void }) {
  const shown = specs.filter((p) => !p.when || p.when(params));
  if (!shown.length) return null;
  return (
    <div className="flex flex-col gap-3">
      {shown.map((p) =>
        p.names ? (
          <div key={p.key} role="group" aria-label={p.label} className="flex flex-wrap items-center gap-1 text-xs">
            <span className="mr-1 text-sm text-foreground/80">{p.label}:</span>
            {p.names.map((n, v) => (
              <Tip key={n} text={`Use "${n}". ${paramTip(p.label)}`}>
                <button type="button" aria-pressed={params[p.key] === v} onClick={() => onChange(p.key, v)} className={chip(params[p.key] === v)}>
                  {n}
                </button>
              </Tip>
            ))}
          </div>
        ) : (
          <Tip key={p.key} wrap className="block" text={paramTip(p.label)}>
            <Slider
              label={p.label}
              value={params[p.key]}
              min={p.min}
              max={p.max}
              step={p.step}
              format={(v) => v.toFixed(decimals(p.step))}
              onChange={(v) => onChange(p.key, v)}
            />
          </Tip>
        ),
      )}
    </div>
  );
}

const SHORT_TITLES: Record<LessonSlug, string> = {
  convolutions: "Convolutions",
  "filters-and-features": "Filters and features",
  "opencv-image-processing": "Image processing with OpenCV",
};

export function LessonLink({ slug }: { slug: LessonSlug }) {
  return (
    <Link href={`/lessons/${slug}`} className="text-accent-2 underline-offset-2 hover:underline">
      Lesson {lessonNumber(slug)}, {SHORT_TITLES[slug]}
    </Link>
  );
}

/** Python code with "Copy" and "Download PNG" buttons; with `folded`, the code shows after "Show code". */
export function CodePanel({
  code,
  title,
  copyLabel = "Copy Python code",
  downloads = [],
  folded = false,
}: {
  code: string;
  title: string;
  copyLabel?: string;
  downloads?: { label: string; img: Img; name: string }[];
  folded?: boolean;
}) {
  const [open, setOpen] = useState(!folded);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copy = () => {
    navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1500);
      },
      () => setCopied(false),
    );
  };
  return (
    <div className="min-w-0 rounded-lg border border-border bg-inset">
      <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs ${open ? "border-b border-border" : ""}`}>
        <span className="text-foreground/75">{title}</span>
        <div className="flex flex-wrap gap-2">
          {folded && (
            <Tip text={open ? "Fold the Python code away." : "Show the Python code that does the same thing with OpenCV."}>
              <button
                type="button"
                data-show-code
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium text-foreground/90 hover:bg-soft-strong"
              >
                {open ? "Hide code" : "Show code"}
              </button>
            </Tip>
          )}
          {downloads.map((d) => (
            <Tip key={d.label} text={`Save ${d.name} to your device, to run the code on the same picture.`}>
              <button
                type="button"
                data-download={d.name}
                onClick={() => downloadPng(d.img, d.name)}
                className="rounded-lg border border-border bg-soft px-3 py-1.5 text-sm font-medium text-foreground/90 hover:bg-soft-strong"
              >
                {d.label}
              </button>
            </Tip>
          ))}
          <Tip text="Put the whole script on the clipboard, ready to paste into Google Colab or a .py file.">
            <button
              type="button"
              data-copy
              onClick={copy}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:brightness-110"
            >
              {copied ? "Copied" : copyLabel}
            </button>
          </Tip>
        </div>
      </div>
      <pre data-code hidden={!open} className="max-h-96 overflow-auto px-3 py-2 font-mono text-xs leading-relaxed text-foreground/85">
        {code}
      </pre>
    </div>
  );
}

/** Gray-level histogram as bars, with an optional threshold marker. */
export function Histogram({ img, label, mark }: { img: Img; label: string; mark?: number }) {
  const path = useMemo(() => {
    const h = histogram(toGray(img));
    // the square root keeps small bins visible next to one tall bin
    let max = 1;
    for (let i = 0; i < 256; i++) max = Math.max(max, Math.sqrt(h[i]));
    let d = "M0 64";
    for (let i = 0; i < 256; i++) {
      const y = 64 - (60 * Math.sqrt(h[i])) / max;
      d += ` L${i} ${y.toFixed(1)} L${i + 1} ${y.toFixed(1)}`;
    }
    return d + " L256 64 Z";
  }, [img]);
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 text-xs text-foreground/65">{label}</figcaption>
      <svg viewBox="0 0 256 70" preserveAspectRatio="none" className="h-16 w-full rounded-md bg-soft" role="img" aria-label={`${label}: how many pixels have each gray value from 0 (left) to 255 (right)`}>
        <path d={path} className="fill-accent-2/70" />
        {mark !== undefined && <line x1={mark + 0.5} x2={mark + 0.5} y1={0} y2={70} className="stroke-accent" strokeWidth={2} vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="mt-0.5 flex justify-between font-mono text-[11px] text-foreground/70">
        <span>0</span>
        {mark !== undefined && <span className="text-accent">threshold {mark}</span>}
        <span>255</span>
      </div>
    </figure>
  );
}

/** Input and output stacked, with a handle to drag: the input shows on the left of the handle. */
export function SplitView({ input, output, label }: { input: Img; output: Img; label: string }) {
  const [split, setSplit] = useState(0.5);
  const dragging = useRef(false);
  const fromEvent = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSplit(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
  };
  return (
    <div className="min-w-0">
      <div className="mb-1 flex justify-between text-xs text-foreground/65">
        <span>Input</span>
        <span>Output</span>
      </div>
      <div
        className="relative cursor-ew-resize touch-none overflow-hidden rounded-lg border border-border bg-black"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          fromEvent(e);
        }}
        onPointerMove={(e) => dragging.current && fromEvent(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <ImgCanvas img={output} label={label} />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - split) * 100}% 0 0)` }}>
          <ImgCanvas img={input} label="Input" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]" style={{ left: `${split * 100}%` }} aria-hidden="true" />
      </div>
      <Tip wrap className="mt-2 block" text="Moves the dividing line. Higher shows more of the input; lower shows more of the output. You can also drag on the picture.">
        <Slider label="Split: input on the left, output on the right" value={split} min={0} max={1} step={0.01} onChange={setSplit} format={(v) => `${Math.round(v * 100)} %`} />
      </Tip>
    </div>
  );
}
