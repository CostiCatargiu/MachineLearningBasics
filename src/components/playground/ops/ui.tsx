"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { Segmented as BaseSegmented } from "../detlab/ui";
import { Slider as BaseSlider } from "../../demos/ui";
import { SEG_TIPS, sliderTip } from "./tips";
import { Tex } from "@/components/content/Tex";
import { getLesson, lessonNumber } from "@/content/lessons";
import { ImgCanvas } from "../../demos/opencv/ImgCanvas";
import type { Img } from "../../demos/opencv/imgproc";
import { CopyBlock } from "../detlab/CopyBlock";
import { runPython } from "@/lib/python";
import { KERNEL_PRESETS, fmt, gridSum, kernelSumText, randomGrid, sameGrid, sameKern } from "./grid";
import { Tip } from "../Tip";
import type { Grid, Kern } from "./grid";

export { chip } from "../imagelab/parts";
export { Verdict, Stat } from "../detlab/ui";
export { Tip };

/** The detection lab's Segmented, with the hover tips of ops/tips.ts. */
export function Segmented<T extends string>(p: ComponentProps<typeof BaseSegmented<T>>) {
  return <BaseSegmented<T> {...p} tips={p.tips ?? (SEG_TIPS[p.data ?? ""] as Partial<Record<T, string>> | undefined)} />;
}

/** The demos' Slider, with its hover tip from ops/tips.ts. */
export function Slider(p: ComponentProps<typeof BaseSlider>) {
  const tip = sliderTip(p.label);
  return tip ? (
    <Tip wrap className="block" text={tip}>
      <BaseSlider {...p} />
    </Tip>
  ) : (
    <BaseSlider {...p} />
  );
}

export type LessonRefT = { slug: string; anchor?: string; section?: string };

/** The group and the one-line summary of the open operation, set by the lab for the summary line of OpView. */
export const OpBlurb = createContext<string>("");

/** "Explained in lesson 12, Convolutions: The operation", linked to the heading. */
export function LessonLink({ refs }: { refs: LessonRefT[] }) {
  return (
    <p className="text-xs text-foreground/70" data-lesson-link>
      Explained in{" "}
      {refs.map((r, i) => (
        <span key={`${r.slug}-${r.anchor ?? ""}`}>
          {i > 0 ? (i === refs.length - 1 ? " and " : ", ") : ""}
          <Link href={`/lessons/${r.slug}${r.anchor ? `#${r.anchor}` : ""}`} className="font-medium text-accent-2 underline-offset-2 hover:underline">
            lesson {lessonNumber(r.slug)}, {getLesson(r.slug)?.title ?? r.slug}
            {r.section ? `: ${r.section}` : ""}
          </Link>
        </span>
      ))}
      .
    </p>
  );
}

export function Formula({ tex, block = true }: { tex: string; block?: boolean }) {
  return (
    <div className="max-w-full overflow-x-auto overflow-y-hidden text-sm [&_.katex-display]:my-1.5" data-formula>
      <Tex block={block}>{tex}</Tex>
    </div>
  );
}

function Part({ n, title, children, data, extra }: { n: number; title: string; children: ReactNode; data: string; extra?: Record<string, string> }) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-panel/70 p-2.5 sm:p-3" data-part={data} {...extra}>
      <h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-bold text-white" aria-hidden>
          {n}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * The same three parts for every operation: the operation step by step on a small grid of numbers, the
 * same operation on a real image, and the idea with its formula and code, folded until you open it.
 */
export function OpView({
  title,
  idea,
  formula,
  lessons,
  code,
  codeTitle = "Python",
  tryThis,
  numbers,
  image,
  live,
}: {
  title: string;
  idea: ReactNode;
  formula?: string;
  lessons: LessonRefT[];
  code: string;
  codeTitle?: string;
  tryThis: ReactNode;
  numbers: ReactNode;
  image?: ReactNode;
  /** The NumPy code of the grids with the current numbers, and the library line for the real image. */
  live?: { numpy: string; real?: string; realTitle?: string };
}) {
  const blurb = useContext(OpBlurb);
  return (
    <div className="flex min-w-0 flex-col gap-2.5" data-op-view>
      <details className="group min-w-0 rounded-xl border border-border bg-panel/70" data-part="idea">
        <Tip text="Open the idea behind this operation, its formula and its Python code.">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-1.5 text-sm font-semibold marker:hidden sm:px-3 [&::-webkit-details-marker]:hidden">
          <svg viewBox="0 0 10 10" aria-hidden className="h-2.5 w-2.5 shrink-0 text-foreground/70 transition group-open:rotate-90">
            <path d="M3.5 2 6.5 5 3.5 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="min-w-0 flex-1">
            The idea: {title}
            {blurb && <span className="ml-2 hidden text-xs font-normal text-foreground/70 sm:inline">{blurb}</span>}
          </span>
          <span className="shrink-0 text-xs font-normal text-foreground/70">formula and code</span>
        </summary>
        </Tip>
        <div className="grid min-w-0 gap-3 border-t border-border p-2.5 sm:p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-2 text-sm text-foreground/85">
            <div className="space-y-2">{idea}</div>
            <LessonLink refs={lessons} />
          </div>
          <div className="min-w-0 space-y-2">
            {formula && (
              <div className="rounded-lg border border-border bg-inset px-3 py-1">
                <Formula tex={formula} />
              </div>
            )}
            <CopyBlock title={codeTitle} text={code} maxH="max-h-40" data="op-code" />
          </div>
        </div>
      </details>
      <Part n={1} title="Step by step on numbers" data="numbers" extra={{ "data-step-grid": "" }}>
        <p className="mb-2 rounded-md border border-accent/30 bg-accent/5 px-2.5 py-1.5 text-sm leading-snug" data-try>
          <b>Try this:</b> {tryThis}
        </p>
        {numbers}
        {live && <CodePanel {...live} />}
      </Part>
      {image && (
        <Part n={2} title="On a real image" data="image">
          <AfterPaint>{image}</AfterPaint>
        </Part>
      )}
    </div>
  );
}

/** Renders its children one frame later, so the image work does not delay the first paint of the numbers. */
function AfterPaint({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setTimeout(() => setReady(true), 0));
    return () => cancelAnimationFrame(id);
  }, []);
  return ready ? <>{children}</> : <p className="py-8 text-center text-sm text-foreground/60">Preparing the image…</p>;
}

// ---------- the number grid ----------

export const WIN = "#f59e0b";
export const OUT = "#22c55e";

export type CellStyle = { ring?: string; dim?: boolean; pad?: boolean; bold?: boolean };

/** Makes the cells of a NumGrid editable: click a cell, type, Enter or Tab moves on, Escape cancels. */
export type EditSpec = { min: number; max: number; decimals?: number; onSet: (y: number, x: number, v: number) => void; can?: (y: number, x: number) => boolean };

/** Sets one cell of a grid, for EditSpec.onSet. */
export const setCell = (g: Grid, y: number, x: number, v: number): Grid => g.map((r, i) => (i === y ? r.map((c, j) => (j === x ? v : c)) : r));

/** Grey level of a value between lo and hi, with text that stays readable on it. */
function shadeStyle(v: number, lo: number, hi: number): CSSProperties {
  const t = hi > lo ? Math.min(1, Math.max(0, (v - lo) / (hi - lo))) : 0.5;
  const g = Math.round(30 + 200 * t);
  return { background: `rgb(${g},${g},${g})`, color: g > 140 ? "#111" : "#f5f5f5" };
}

/** Signed values: cyan for positive, pink for negative, dark grey for 0. */
function signedStyle(v: number, m: number): CSSProperties {
  const t = m > 0 ? Math.min(1, Math.abs(v) / m) : 0;
  const [r, g, b] = v >= 0 ? [34, 211, 238] : [244, 114, 182];
  const mix = (c: number) => Math.round(40 + (c - 40) * t);
  return { background: `rgb(${mix(r)},${mix(g)},${mix(b)})`, color: t > 0.55 ? "#111" : "#f5f5f5" };
}

/**
 * A grid of numbers drawn like pixels. Cells can be shaded as grey levels or as signed values, the window
 * is outlined, and cells that are not computed yet (null) show a dot.
 */
export function NumGrid({
  grid,
  label,
  shade = "gray",
  range,
  cell,
  digits = 2,
  size = "md",
  onCell,
  data,
  edit,
  cellTip,
}: {
  /** The hover tip of a grid whose cells can be clicked (onCell), when the default does not fit. */
  cellTip?: string;
  grid: (number | null)[][];
  label: string;
  shade?: "gray" | "signed" | "none";
  range?: [number, number];
  cell?: (y: number, x: number) => CellStyle | undefined;
  digits?: number;
  size?: "sm" | "md";
  onCell?: (y: number, x: number) => void;
  data?: string;
  edit?: EditSpec;
}) {
  const [editing, setEditing] = useState<{ y: number; x: number; text: string } | null>(null);
  const skipBlur = useRef(false);
  const vals = grid.flat().filter((v): v is number => v !== null);
  const lo = range ? range[0] : Math.min(0, ...vals);
  const hi = range ? range[1] : Math.max(1, ...vals);
  const m = Math.max(1e-9, ...vals.map(Math.abs));
  const w = grid[0]?.length ?? 0;
  const longest = Math.max(1, ...vals.map((v) => fmt(v, digits).length));
  const base = size === "sm" ? 1.85 : 2.35;
  const px = `${Math.max(base, 0.5 * longest + 0.5, edit ? 2.1 : 0)}rem`;
  const canEdit = (y: number, x: number) => !!edit && grid[y]?.[x] !== null && grid[y]?.[x] !== undefined && (edit.can?.(y, x) ?? true);
  const order: [number, number][] = [];
  if (edit) grid.forEach((r, y) => r.forEach((_, x) => canEdit(y, x) && order.push([y, x])));
  const startEdit = (y: number, x: number) => {
    const v = grid[y][x];
    setEditing({ y, x, text: v === null ? "" : String(Math.round(v * 1e4) / 1e4) });
  };
  const commit = (text: string, y: number, x: number) => {
    if (!edit) return;
    const n = Number(text.trim().replace("−", "-").replace(",", "."));
    if (text.trim() === "" || !Number.isFinite(n)) return;
    const p = 10 ** (edit.decimals ?? 0);
    edit.onSet(y, x, Math.min(edit.max, Math.max(edit.min, Math.round(n * p) / p)));
  };
  const focusCell = (root: HTMLElement | null, y: number, x: number) => {
    setTimeout(() => (root?.querySelector(`[data-cell="${y}-${x}"]`) as HTMLElement | null)?.focus(), 0);
  };
  const tip = edit
    ? `Click a number to change it (${fmt(edit.min)} to ${fmt(edit.max)}). Enter or Tab moves to the next cell, Escape cancels.`
    : onCell
      ? (cellTip ?? "Click a cell to see how its value is computed.")
      : undefined;
  const gridEl = (
      <div
        role="grid"
        aria-label={edit ? `${label}, editable` : label}
        className="inline-grid gap-px rounded-md border border-border bg-border p-px font-mono"
        style={{ gridTemplateColumns: `repeat(${w}, ${px})` }}
        data-grid={data}
        data-editable={edit ? "" : undefined}
      >
        {grid.map((row, y) =>
          row.map((v, x) => {
            const st = cell?.(y, x);
            const base: CSSProperties =
              v === null ? {} : shade === "gray" ? shadeStyle(v, lo, hi) : shade === "signed" ? signedStyle(v, m) : {};
            const style: CSSProperties = {
              ...base,
              height: px,
              boxShadow: st?.ring ? `inset 0 0 0 2.5px ${st.ring}` : undefined,
              opacity: st?.dim ? 0.45 : 1,
            };
            const text = v === null ? "·" : fmt(v, digits);
            const cls = `grid place-items-center overflow-hidden text-[11px] leading-none sm:text-xs ${v === null || shade === "none" ? "bg-inset text-foreground/80" : ""} ${
              st?.bold ? "font-bold" : ""
            } ${st?.pad ? "italic" : ""} ${onCell || canEdit(y, x) ? "cursor-pointer" : ""}`;
            if (editing && editing.y === y && editing.x === x) {
              const move = (root: HTMLElement | null, dir: 1 | -1 | 0) => {
                skipBlur.current = true;
                commit(editing.text, y, x);
                const k = order.findIndex(([a, b]) => a === y && b === x);
                const nxt = dir === 0 ? null : order[k + dir];
                if (nxt) startEdit(nxt[0], nxt[1]);
                else {
                  setEditing(null);
                  focusCell(root, y, x);
                }
              };
              return (
                <input
                  key={`${y}-${x}-edit`}
                  autoFocus
                  type="text"
                  inputMode={edit && edit.min < 0 ? "text" : edit?.decimals ? "decimal" : "numeric"}
                  value={editing.text}
                  aria-label={`${label}, row ${y + 1}, column ${x + 1}`}
                  className="min-w-0 border-0 bg-panel p-0 text-center text-[11px] leading-none text-foreground outline-2 -outline-offset-2 outline-accent sm:text-xs"
                  style={{ height: px, width: px }}
                  onFocus={(e) => {
                    skipBlur.current = false;
                    e.currentTarget.select();
                  }}
                  onChange={(e) => setEditing({ y, x, text: e.target.value })}
                  onKeyDown={(e) => {
                    const root = e.currentTarget.closest("[role=grid]") as HTMLElement | null;
                    if (e.key === "Enter") {
                      e.preventDefault();
                      move(root, 1);
                    } else if (e.key === "Tab") {
                      const k = order.findIndex(([a, b]) => a === y && b === x);
                      const nxt = order[k + (e.shiftKey ? -1 : 1)];
                      if (nxt) {
                        e.preventDefault();
                        move(root, e.shiftKey ? -1 : 1);
                      } else {
                        skipBlur.current = true;
                        commit(editing.text, y, x);
                        setEditing(null);
                      }
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      e.stopPropagation();
                      skipBlur.current = true;
                      setEditing(null);
                      focusCell(root, y, x);
                    }
                  }}
                  onBlur={() => {
                    if (!skipBlur.current) {
                      commit(editing.text, y, x);
                      setEditing(null);
                    }
                    skipBlur.current = false;
                  }}
                  data-cell-input={`${y}-${x}`}
                />
              );
            }
            if (canEdit(y, x))
              return (
                <button
                  key={`${y}-${x}`}
                  type="button"
                  role="gridcell"
                  className={`${cls} hover:outline-2 hover:-outline-offset-2 hover:outline-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent`}
                  style={style}
                  onClick={() => {
                    onCell?.(y, x);
                    startEdit(y, x);
                  }}
                  aria-label={`${label}, row ${y + 1}, column ${x + 1}: ${text}. Press to change.`}
                  data-cell={`${y}-${x}`}
                  data-value={v === null ? "" : String(Math.round(v * 1000) / 1000)}
                >
                  {text}
                </button>
              );
            return onCell ? (
              <button key={`${y}-${x}`} type="button" role="gridcell" className={cls} style={style} onClick={() => onCell(y, x)} aria-label={`row ${y + 1}, column ${x + 1}: ${text}`} data-cell={`${y}-${x}`}>
                {text}
              </button>
            ) : (
              <div key={`${y}-${x}`} role="gridcell" className={cls} style={style} data-cell={`${y}-${x}`} data-value={v === null ? "" : String(Math.round(v * 1000) / 1000)}>
                {text}
              </div>
            );
          }),
        )}
      </div>
  );
  return (
    <div className="max-w-full overflow-x-auto pb-1">
      {tip ? (
        <Tip wrap className="inline-flex" text={tip}>
          {gridEl}
        </Tip>
      ) : (
        gridEl
      )}
    </div>
  );
}

// ---------- editing the numbers ----------

/** A grid the student can edit, with the lesson's numbers as the default. Changing `def` drops the edits. */
export function useGridEdit(def: Grid, o: { min: number; max: number; randMin?: number; randMax?: number; decimals?: number }) {
  const [own, setOwn] = useState<{ base: Grid; g: Grid } | null>(null);
  const [seed, setSeed] = useState(1);
  const g = own && own.base === def ? own.g : def;
  return {
    g,
    edited: !sameGrid(g, def),
    seed,
    edit: { min: o.min, max: o.max, decimals: o.decimals, onSet: (y: number, x: number, v: number) => setOwn({ base: def, g: setCell(g, y, x, v) }) } as EditSpec,
    set: (n: Grid) => setOwn({ base: def, g: n }),
    reset: () => setOwn(null),
    random: (s: number) => {
      setSeed(s);
      setOwn({ base: def, g: randomGrid(def.length, def[0].length, o.randMin ?? o.min, o.randMax ?? o.max, s) });
    },
  };
}
export type GridEdit = ReturnType<typeof useGridEdit>;

/** A kernel the student can edit (weights and divisor), with the lesson's kernel as the default. */
export function useKernelEdit(def: Kern) {
  const [own, setOwn] = useState<{ base: Kern; k: Kern } | null>(null);
  const k = own && own.base === def ? own.k : def;
  return {
    k,
    edited: !sameKern(k, def),
    edit: { min: -99, max: 99, decimals: 2, onSet: (y: number, x: number, v: number) => setOwn({ base: def, k: { num: setCell(k.num, y, x, v), div: k.div } }) } as EditSpec,
    setDiv: (d: number) => setOwn({ base: def, k: { num: k.num, div: d } }),
    preset: (p: Kern) => setOwn({ base: def, k: p }),
    reset: () => setOwn(null),
  };
}
export type KernelEdit = ReturnType<typeof useKernelEdit>;

const toolBtn = "rounded-md border border-border bg-soft px-2 py-0.5 text-xs font-medium hover:bg-soft-strong disabled:opacity-40";

/** A small "edited" mark for a grid that differs from the lesson's example. */
export function EditedBadge({ on }: { on: boolean }) {
  if (!on) return null;
  return (
    <span className="ml-1.5 rounded bg-amber-400/20 px-1.5 py-px text-[10px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300" data-edited>
      edited
    </span>
  );
}

/** Reset and seeded Random under an editable input grid. */
export function GridTools({ e, label, data, random = true }: { e: GridEdit; label: string; data: string; random?: boolean }) {
  const resetTip = `Put the lesson's numbers back into the ${label}.`;
  const randTip = `Fill the ${label} with random numbers. The same seed always gives the same numbers.`;
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs" data-grid-tools={data}>
      <Tip wrap text={resetTip}>
        <button type="button" className={toolBtn} disabled={!e.edited} onClick={e.reset} data-reset={data}>
          Reset
        </button>
      </Tip>
      {random && (
        <>
          <Tip text={randTip}>
            <button type="button" className={toolBtn} onClick={() => e.random(e.seed + 1)} data-random={data}>
              Random
            </button>
          </Tip>
          <label className="flex items-center gap-1 text-foreground/70">
            seed
            <Tip text="Type a seed to get its random numbers again.">
            <input
              type="number"
              min={1}
              max={9999}
              value={e.seed}
              onChange={(ev) => {
                const s = Math.round(Number(ev.target.value));
                if (Number.isFinite(s) && s >= 1 && s <= 9999) e.random(s);
              }}
              className="w-14 rounded-md border border-border bg-inset px-1 py-0.5 font-mono text-xs"
              aria-label={`Seed of the random ${label}`}
              data-seed={data}
            />
            </Tip>
          </label>
        </>
      )}
    </div>
  );
}

/** The live sum of a kernel and what it does to a flat area. */
export function KernelSum({ k }: { k: Kern }) {
  const s = gridSum(k.num) / k.div;
  return (
    <p className="text-xs text-foreground/75" data-kernel-sum={fmt(s, 3)}>
      {kernelSumText(s)}
    </p>
  );
}

/** An editable kernel: the grid, the divisor, presets, Reset and the live sum. */
export function KernelBox({
  title,
  e,
  data,
  presets = KERNEL_PRESETS,
  note,
  divisor = true,
  size,
  sum = true,
}: {
  title: ReactNode;
  e: KernelEdit;
  data: string;
  presets?: { id: string; label: string; k: Kern }[] | null;
  note?: ReactNode;
  divisor?: boolean;
  size?: "sm" | "md";
  sum?: boolean;
}) {
  const resetTip = "Put the lesson's kernel back.";
  const cur = presets?.find((p) => sameKern(p.k, e.k))?.id ?? "";
  return (
    <figure className="min-w-0 max-w-full" data-kernel-box={data}>
      <figcaption className="mb-1 text-xs font-semibold text-foreground/80">
        {title}
        <EditedBadge on={e.edited} />
      </figcaption>
      <div className="flex items-center gap-1">
        {e.k.div !== 1 && <span className="font-mono text-xs">1/{fmt(e.k.div)} ×</span>}
        <NumGrid grid={e.k.num} label={typeof title === "string" ? title : "Kernel"} shade="none" size={size} edit={e.edit} data={`${data}-grid`} />
      </div>
      {note && <p className="mt-1 text-xs text-foreground/65">{note}</p>}
      <div className="mt-1 flex max-w-72 flex-wrap items-center gap-1.5 text-xs">
        {divisor && (
          <label className="flex items-center gap-1 text-foreground/75">
            divide by
            <Tip text="Every weight is divided by this number. Higher makes the output darker; the sum of the weights divided by it should be 1 to keep the brightness.">
            <input
              type="number"
              min={1}
              max={999}
              value={e.k.div}
              onChange={(ev) => {
                const d = Number(ev.target.value);
                if (Number.isFinite(d) && d >= 1 && d <= 999) e.setDiv(Math.round(d));
              }}
              className="w-14 rounded-md border border-border bg-inset px-1 py-0.5 font-mono text-xs"
              aria-label="Divisor of the kernel"
              data-kernel-div={data}
            />
            </Tip>
          </label>
        )}
        {presets && (
          <Tip text="Load a well-known kernel into the grid.">
          <select
            value={cur}
            onChange={(ev) => {
              const p = presets.find((x) => x.id === ev.target.value);
              if (p) e.preset(p.k);
            }}
            className="rounded-md border border-border bg-inset px-1 py-0.5 text-xs"
            aria-label="Load a kernel"
            data-kernel-preset={data}
          >
            <option value="" disabled>
              Load a kernel…
            </option>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          </Tip>
        )}
        <Tip wrap text={resetTip}>
          <button type="button" className={toolBtn} disabled={!e.edited} onClick={e.reset} data-reset={data}>
            Reset to the lesson&apos;s example
          </button>
        </Tip>
      </div>
      {sum && <KernelSum k={e.k} />}
    </figure>
  );
}

// ---------- the code of what the grids show ----------

/** A grid as a Python list of lists, one row per line. */
export function pyGrid(g: Grid, indent = "    "): string {
  const n = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 1e6) / 1e6));
  return `[\n${g.map((r) => `${indent}[${r.map(n).join(", ")}],`).join("\n")}\n]`;
}

/**
 * The NumPy code of exactly what the grids show, with the current numbers, and the library line for the
 * real image. Closed by default; Copy, and Run, which runs the NumPy code in the site's in-browser Python.
 */
export function CodePanel({ numpy, real, realTitle = "OpenCV, on the real image" }: { numpy: string; real?: string; realTitle?: string }) {
  const [out, setOut] = useState<{ code: string; text: string; busy: boolean } | null>(null);
  const run = () => {
    const code = numpy;
    setOut({ code, text: "Starting Python in your browser (the first run downloads about 10 MB)…", busy: true });
    let text = "";
    void runPython(code, {
      onStdout: (t) => {
        text += t;
      },
      onStderr: (t) => {
        text += t;
      },
    }).then((r) => setOut({ code, text: r.ok ? text || "(no output)" : `${text}${r.error ?? "Error"}`, busy: false }));
  };
  const runTip = "Run this NumPy code in Python inside your browser and compare its output with the grids.";
  return (
    <details className="group mt-3 min-w-0 rounded-lg border border-border" data-code-panel>
      <Tip text="Open the NumPy code that computes the grids above with your numbers, to copy it or run it here.">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-2.5 py-1.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 10 10" aria-hidden className="h-2.5 w-2.5 shrink-0 text-foreground/70 transition group-open:rotate-90">
          <path d="M3.5 2 6.5 5 3.5 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Code
        <span className="text-xs font-normal text-foreground/65">NumPy with the numbers above, always in sync</span>
      </summary>
      </Tip>
      <div className="space-y-2 border-t border-border p-2.5">
        <CopyBlock title="NumPy: the grids above" text={numpy} maxH="max-h-64" data="numpy-code" />
        <div className="flex flex-wrap items-center gap-2 text-xs text-foreground/70">
          <Tip wrap text={runTip}>
            <button type="button" className={toolBtn} onClick={run} disabled={out?.busy} data-run-code>
              {out?.busy ? "Running…" : "Run in Python"}
            </button>
          </Tip>
          <span>Or copy it and paste it into the Python tab or into Colab.</span>
        </div>
        {out && (
          <div className="rounded-md border border-border bg-inset" data-code-output={out.busy ? "busy" : out.code === numpy ? "fresh" : "stale"}>
            <p className="border-b border-border px-2 py-0.5 text-[11px] text-foreground/65">{out.code === numpy || out.busy ? "Output" : "Output of the earlier numbers (run again)"}</p>
            <pre className="max-h-56 overflow-auto px-2 py-1 font-mono text-xs text-foreground/90" data-code-out>
              {out.text}
            </pre>
          </div>
        )}
        {real && <CopyBlock title={realTitle} text={real} maxH="max-h-40" data="real-code" />}
      </div>
    </details>
  );
}

/** A labelled grid with a caption under it. */
export function GridBox({ title, children, note }: { title: ReactNode; children: ReactNode; note?: ReactNode }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 text-xs font-semibold text-foreground/80">{title}</figcaption>
      {children}
      {note && <p className="mt-1 text-xs text-foreground/65">{note}</p>}
    </figure>
  );
}

/** The arithmetic of the current position, in a box that wraps. */
export function Arithmetic({ children, data = "arith" }: { children: ReactNode; data?: string }) {
  return (
    <div className="rounded-lg border border-border bg-inset px-3 py-2 font-mono text-xs leading-relaxed break-words text-foreground/90 sm:text-[13px]" aria-live="polite" data-arith={data}>
      {children}
    </div>
  );
}

// ---------- stepping through positions ----------

/** Position i of count, with Prev, Next, Play and a slider. Play is never started automatically. */
export function useStepper(count: number, start = 0) {
  const [raw, setRaw] = useState(start);
  const [playing, setPlaying] = useState(false);
  const i = Math.min(Math.max(raw, 0), Math.max(0, count - 1));
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setRaw((r) => {
        const cur = Math.min(r, count - 1);
        if (cur >= count - 1) {
          setPlaying(false);
          return cur;
        }
        return cur + 1;
      });
    }, 900);
    return () => clearInterval(t);
  }, [playing, count]);
  return {
    i,
    count,
    playing,
    set: (v: number) => setRaw(Math.min(Math.max(v, 0), count - 1)),
    toggle: () => {
      if (!playing && i >= count - 1) setRaw(0);
      setPlaying(!playing);
    },
    stop: () => setPlaying(false),
  };
}

export type Stepper = ReturnType<typeof useStepper>;

export function StepControls({ st, label = "Position", describe }: { st: Stepper; label?: string; describe?: (i: number) => string }) {
  const btn = "rounded-md border border-border bg-soft px-2.5 py-1 text-xs font-medium hover:bg-soft-strong disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center gap-2" data-stepper>
      <Tip wrap text="Go back one step and show its arithmetic.">
        <button
          type="button"
          className={btn}
          disabled={st.i === 0}
          onClick={() => {
            st.stop();
            st.set(st.i - 1);
          }}
          data-step="prev"
        >
          Prev
        </button>
      </Tip>
      <Tip text={st.playing ? "Stop at the current step." : "Move through the steps on their own, one per second."}>
        <button type="button" className={`${btn} min-w-16 ${st.playing ? "border-accent text-accent" : ""}`} onClick={st.toggle} aria-pressed={st.playing} data-step="play">
          {st.playing ? "Pause" : "Play"}
        </button>
      </Tip>
      <Tip wrap text="Go to the next step and show its arithmetic.">
        <button
          type="button"
          className={btn}
          disabled={st.i >= st.count - 1}
          onClick={() => {
            st.stop();
            st.set(st.i + 1);
          }}
          data-step="next"
        >
          Next
        </button>
      </Tip>
      <label className="flex min-w-40 flex-1 items-center gap-2 text-xs text-foreground/75">
        <span className="shrink-0">
          {label} {st.i + 1} of {st.count}
        </span>
        <Tip text="Drag to jump to any step. Right moves forward; left moves back.">
        <input
          type="range"
          min={0}
          max={Math.max(0, st.count - 1)}
          value={st.i}
          onChange={(e) => {
            st.stop();
            st.set(Number(e.target.value));
          }}
          className="min-w-0 flex-1"
          aria-label={label}
          data-step="slider"
        />
        </Tip>
      </label>
      {describe && <span className="w-full text-xs text-foreground/65">{describe(st.i)}</span>}
    </div>
  );
}

// ---------- images ----------

/** Input and output side by side (stacked on phones), with a caption for each. */
export function ImagePair({
  input,
  output,
  inLabel = "Input",
  outLabel,
  middle,
  pixelatedOut = false,
  note,
}: {
  input: Img;
  output: Img;
  inLabel?: string;
  outLabel: string;
  middle?: ReactNode;
  pixelatedOut?: boolean;
  note?: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className={`grid min-w-0 items-center gap-3 ${middle ? "sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "sm:grid-cols-2"}`}>
        <figure className="min-w-0">
          <ImgCanvas img={input} label={inLabel} className="rounded-md border border-border" />
          <figcaption className="mt-1 text-xs text-foreground/70">
            {inLabel} ({input.w} × {input.h})
          </figcaption>
        </figure>
        {middle && <div className="flex justify-center">{middle}</div>}
        <figure className="min-w-0" data-out-canvas>
          <ImgCanvas img={output} label={outLabel} pixelated={pixelatedOut} className="rounded-md border border-border" />
          <figcaption className="mt-1 text-xs text-foreground/70">
            {outLabel} ({output.w} × {output.h})
          </figcaption>
        </figure>
      </div>
      {note && <p className="text-xs text-foreground/70">{note}</p>}
    </div>
  );
}

/** A small kernel shown as numbers, for the middle of an image pair. */
export function KernelBadge({ k, div = 1, title = "Kernel" }: { k: Grid; div?: number; title?: string }) {
  return (
    <div className="text-center">
      <p className="mb-1 text-[11px] text-foreground/65">{title}</p>
      <div className="flex items-center gap-1">
        {div !== 1 && <span className="font-mono text-xs">1/{div} ×</span>}
        <NumGrid grid={k} label={title} shade="none" size="sm" digits={2} />
      </div>
    </div>
  );
}

/** A simple bar chart in SVG, readable in both themes. */
export function Bars({
  values,
  labels,
  highlight,
  height = 90,
  label,
  data,
  color = "var(--accent)",
}: {
  values: number[];
  labels?: string[];
  highlight?: number;
  height?: number;
  label: string;
  data?: string;
  color?: string;
}) {
  const n = values.length;
  const max = Math.max(1e-9, ...values);
  const W = 300;
  const bw = W / n;
  return (
    <svg viewBox={`0 0 ${W} ${height + (labels ? 14 : 2)}`} className="block h-auto w-full max-w-md" role="img" aria-label={label} data-bars={data} data-n={n}>
      <line x1={0} y1={height} x2={W} y2={height} stroke="currentColor" strokeOpacity={0.4} />
      {values.map((v, i) => {
        const h = (v / max) * (height - 4);
        return (
          <rect
            key={i}
            x={i * bw + (n > 40 ? 0 : 1)}
            y={height - h}
            width={Math.max(0.6, bw - (n > 40 ? 0 : 2))}
            height={h}
            fill={i === highlight ? WIN : color}
            opacity={i === highlight || highlight === undefined ? 1 : 0.75}
          />
        );
      })}
      {labels?.map((l, i) =>
        l ? (
          <text key={i} x={i * bw + bw / 2} y={height + 11} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.75}>
            {l}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/** A row of labelled controls that wraps. */
export function Controls({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{children}</div>;
}
