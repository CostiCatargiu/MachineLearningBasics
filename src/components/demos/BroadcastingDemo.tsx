"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { DemoFrame } from "./ui";
import { Choice, ChoiceRow, shapeText } from "./toolbox/Choice";

type Preset = { a: number[]; b: number[]; op: "+" | "-"; title: string; story: string };

const PRESETS: Preset[] = [
  { a: [3, 4], b: [4], op: "+", title: "(3, 4) + (4,)", story: "Add one bias per column to every row of a table." },
  { a: [3, 1], b: [1, 4], op: "+", title: "(3, 1) + (1, 4)", story: "A column plus a row: both are stretched, into a 3 × 4 grid of all sums." },
  { a: [4, 4, 3], b: [3], op: "-", title: "(4, 4, 3) - (3,)", story: "Subtract a per-channel mean from every pixel of a color image." },
  { a: [3, 4], b: [3], op: "+", title: "(3, 4) + (3,)", story: "One number per row, written as shape (3,). Does it work?" },
  { a: [3, 4], b: [3, 1], op: "+", title: "(3, 4) + (3, 1)", story: "The fix: make it a column with b.reshape(3, 1) or b[:, None]." },
];

const A_COLOR = "#7c5cff";
const B_COLOR = "#22d3ee";
const R_COLOR = "#34d399";
const RED = "#f87171";

type Row = { a: number | null; b: number | null; out: number | null; ok: boolean; note: string };

function analyse(a: number[], b: number[]) {
  const n = Math.max(a.length, b.length);
  const rows: Row[] = [];
  for (let k = 0; k < n; k++) {
    // k counts from the right
    const da = k < a.length ? a[a.length - 1 - k] : null;
    const db = k < b.length ? b[b.length - 1 - k] : null;
    let ok = true;
    let out: number | null = null;
    let note = "";
    if (da === null) {
      out = db;
      note = "missing in A: treated as 1, stretched";
    } else if (db === null) {
      out = da;
      note = "missing in B: treated as 1, stretched";
    } else if (da === db) {
      out = da;
      note = "equal";
    } else if (da === 1) {
      out = db;
      note = `A has 1: stretched to ${db}`;
    } else if (db === 1) {
      out = da;
      note = `B has 1: stretched to ${da}`;
    } else {
      ok = false;
      note = `${da} and ${db}: not equal, and neither is 1`;
    }
    rows.unshift({ a: da, b: db, out, ok, note });
  }
  const ok = rows.every((r) => r.ok);
  return { rows, ok, result: ok ? rows.map((r) => r.out as number) : null };
}

/** Pad a shape on the left with 1s up to n axes. */
const pad = (s: number[], n: number) => [...Array(n - s.length).fill(1), ...s];

/** How a shape is drawn: (blocks, rows, columns). An (H, W, C) image becomes one H x W block per channel. */
function layout3(s: number[]): [number, number, number] {
  if (s.length === 3) return [s[2], s[0], s[1]];
  if (s.length === 2) return [1, s[0], s[1]];
  return [1, 1, s[0]];
}

/** Draws an array of up to 3 axes as a grid (3 axes: small grids side by side). */
function Grid({
  shape,
  target,
  color,
  x,
  y,
  cell,
  label,
  values,
}: {
  shape: number[];
  target: number[];
  color: string;
  x: number;
  y: number;
  cell: number;
  label: string;
  values?: (idx: number[]) => string;
}) {
  const n = target.length;
  const s = pad(shape, n);
  const [D, R, Cc] = layout3(target);
  const [sd, sr, sc] = layout3(s);
  const items: ReactNode[] = [];
  const gap = cell * 0.6;
  for (let d = 0; d < D; d++) {
    const ox = x + d * (Cc * cell + gap);
    for (let r = 0; r < R; r++)
      for (let c = 0; c < Cc; c++) {
        const real = d < sd && r < sr && c < sc;
        const src = [sd === 1 ? 0 : d, sr === 1 ? 0 : r, sc === 1 ? 0 : c];
        // drawing order (block, row, column) back to array order
        const idx = n === 3 ? [src[1], src[2], src[0]] : n === 2 ? src.slice(1) : src.slice(2);
        items.push(
          <g key={`${d}-${r}-${c}`}>
            <rect
              x={ox + c * cell}
              y={y + r * cell}
              width={cell - 2}
              height={cell - 2}
              rx={3}
              fill={color}
              fillOpacity={real ? 0.5 : 0.12}
              stroke={color}
              strokeOpacity={real ? 1 : 0.45}
              strokeDasharray={real ? undefined : "3 2"}
            />
            {values && (
              <text
                x={ox + c * cell + (cell - 2) / 2}
                y={y + r * cell + (cell - 2) / 2 + 4}
                textAnchor="middle"
                fontSize={Math.min(12, cell * 0.38)}
                fill="currentColor"
                opacity={real ? 0.95 : 0.45}
              >
                {values(idx)}
              </text>
            )}
          </g>,
        );
      }
  }
  return (
    <g>
      <text x={x} y={y - 8} fontSize={13} fontWeight={600} fill="currentColor">
        {label}
      </text>
      {items}
    </g>
  );
}

const gridWidth = (target: number[], cell: number) => {
  const [D, , Cc] = layout3(target);
  return D * Cc * cell + (D - 1) * cell * 0.6;
};
const gridHeight = (target: number[], cell: number) => layout3(target)[1] * cell;

/** Small example values: A counts up, B is a short pattern, so the sums are easy to check. */
const valA = (shape: number[]) => (idx: number[]) => {
  const s = pad(shape, idx.length);
  let flat = 0;
  for (let i = 0; i < idx.length; i++) flat = flat * s[i] + idx[i];
  return String(flat);
};
const valB = (shape: number[], channel: boolean) => (idx: number[]) => {
  const s = pad(shape, idx.length);
  let flat = 0;
  for (let i = 0; i < idx.length; i++) flat = flat * s[i] + idx[i];
  return channel ? String(flat + 1) : String((flat + 1) * 10);
};

export function BroadcastingDemo() {
  const [p, setP] = useState(0);
  const [ghosts, setGhosts] = useState(true);
  const preset = PRESETS[p];
  const { rows, ok, result } = analyse(preset.a, preset.b);
  const n = rows.length;
  const target = result ?? rows.map((r) => Math.max(r.a ?? 1, r.b ?? 1));
  const isImage = n === 3;
  const cell = isImage ? 30 : 38;

  const aGhost = ghosts && ok ? target : pad(preset.a, n);
  const bGhost = ghosts && ok ? target : pad(preset.b, n);
  const wA = gridWidth(aGhost, cell);
  const wB = gridWidth(bGhost, cell);
  const wR = ok ? gridWidth(target, cell) : 0;
  const hA = gridHeight(aGhost, cell);
  const hB = gridHeight(bGhost, cell);
  const hR = ok ? gridHeight(target, cell) : 0;
  const opGap = 44;
  // Images (3 axes) are wide, so A, B and the result are stacked from top to bottom; 2D arrays sit side by side.
  const stacked = isImage;
  const h = Math.max(hA, hB, hR);
  const rowGap = 64;
  const pos = stacked
    ? {
        a: { x: 10, y: 30 },
        b: { x: 10, y: 30 + hA + rowGap },
        r: { x: 10, y: 30 + hA + rowGap + hB + rowGap },
        op: { x: 10 + Math.max(wA, wB) / 2, y: 30 + hA + 36 },
        eq: { x: 10 + Math.max(wB, wR) / 2, y: 30 + hA + rowGap + hB + 36 },
      }
    : {
        a: { x: 10, y: 30 },
        b: { x: 10 + wA + opGap, y: 30 },
        r: { x: 10 + wA + opGap + wB + opGap, y: 30 },
        op: { x: 10 + wA + opGap / 2, y: 30 + h / 2 + 6 },
        eq: { x: 10 + wA + opGap + wB + opGap / 2, y: 30 + h / 2 + 6 },
      };
  const vbW = stacked ? 20 + Math.max(wA, wB, wR) : 10 + wA + opGap + wB + (ok ? opGap + wR : 0) + 10;
  const vbH = stacked ? 30 + hA + rowGap + hB + (ok ? rowGap + hR : 0) + 14 : h + 44;

  const aVals = valA(preset.a);
  const bVals = valB(preset.b, isImage);
  const rVals = (idx: number[]) => {
    const a = Number(aVals(idx.map((v, i) => (pad(preset.a, n)[i] === 1 ? 0 : v))));
    const b = Number(bVals(idx.map((v, i) => (pad(preset.b, n)[i] === 1 ? 0 : v))));
    return String(preset.op === "+" ? a + b : a - b);
  };

  return (
    <DemoFrame
      title="Broadcasting"
      subtitle="Pick two shapes. NumPy lines them up from the right and compares one axis at a time. Dashed cells are the stretched copies: NumPy acts as if they were there, without copying any memory."
    >
      <div data-demo="broadcasting" className="space-y-4">
        <ChoiceRow label="Shapes">
          {PRESETS.map((pr, i) => (
            <Choice key={pr.title} active={p === i} onClick={() => setP(i)}>
              <span className="font-mono">{pr.title}</span>
            </Choice>
          ))}
        </ChoiceRow>
        <p className="text-sm text-foreground/75">{preset.story}</p>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <div className="min-w-0">
            <div className="overflow-x-auto rounded-xl border border-border bg-inset p-3">
              <table className="w-full font-mono text-sm">
                <thead>
                  <tr className="text-left text-xs text-foreground/60">
                    <th className="py-1 pr-2 font-normal">axis</th>
                    <th className="py-1 pr-2 font-normal" style={{ color: A_COLOR }}>
                      A {shapeText(preset.a)}
                    </th>
                    <th className="py-1 pr-2 font-normal" style={{ color: B_COLOR }}>
                      B {shapeText(preset.b)}
                    </th>
                    <th className="py-1 font-normal">result</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={`border-t border-border ${r.ok ? "" : "bg-red-500/10"}`}>
                      <td className="py-1.5 pr-2 text-foreground/60">{i - n}</td>
                      <td className="py-1.5 pr-2">{r.a ?? <span className="text-foreground/40">·</span>}</td>
                      <td className="py-1.5 pr-2">{r.b ?? <span className="text-foreground/40">·</span>}</td>
                      <td className={`py-1.5 ${r.ok ? "" : "text-red-400"}`}>{r.ok ? r.out : "✗"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <ul className="mt-2 space-y-0.5 text-xs text-foreground/70">
                {rows.map((r, i) => (
                  <li key={i} className={r.ok ? "" : "text-red-400"}>
                    axis {i - n}: {r.note}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-foreground/55">Axis -1 is the last axis. Shapes are compared from the right; a missing axis counts as 1.</p>
            </div>
            <div className="mt-3 text-sm" aria-live="polite">
              {ok ? (
                <p>
                  Result shape: <b className="font-mono text-emerald-300">{shapeText(result as number[])}</b>
                </p>
              ) : (
                <p className="rounded-lg border border-red-400/40 bg-red-500/10 p-2 font-mono text-xs text-red-300">
                  ValueError: operands could not be broadcast together with shapes {shapeText(preset.a)} {shapeText(preset.b)}
                </p>
              )}
              {!ok && (
                <p className="mt-2 text-foreground/75">
                  The last axis fails: A has {preset.a[preset.a.length - 1]} columns, B has {preset.b[preset.b.length - 1]} numbers. NumPy never guesses
                  that B was meant for the rows. Try the next preset for the fix.
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <div className="overflow-x-auto rounded-xl border border-border bg-inset p-3">
              <svg
                viewBox={`0 0 ${vbW} ${vbH}`}
                className="mx-auto block h-auto w-full text-foreground"
                style={{ maxWidth: vbW * (stacked ? 1.1 : 1.25) }}
                role="img"
                aria-label={`A with shape ${shapeText(preset.a)} ${preset.op} B with shape ${shapeText(preset.b)}${
                  ok ? ` gives shape ${shapeText(result as number[])}; dashed cells are stretched copies` : ": the shapes are not compatible"
                }.`}
              >
                <Grid shape={preset.a} target={aGhost} color={A_COLOR} x={pos.a.x} y={pos.a.y} cell={cell} label={`A ${shapeText(preset.a)}`} values={aVals} />
                <text x={pos.op.x} y={pos.op.y} textAnchor="middle" fontSize={22} fill="currentColor">
                  {preset.op}
                </text>
                <Grid shape={preset.b} target={bGhost} color={B_COLOR} x={pos.b.x} y={pos.b.y} cell={cell} label={`B ${shapeText(preset.b)}`} values={bVals} />
                {ok ? (
                  <>
                    <text x={pos.eq.x} y={pos.eq.y} textAnchor="middle" fontSize={22} fill="currentColor">
                      =
                    </text>
                    <Grid shape={target} target={target} color={R_COLOR} x={pos.r.x} y={pos.r.y} cell={cell} label={`result ${shapeText(target)}`} values={rVals} />
                  </>
                ) : (
                  <text x={vbW - 12} y={20} textAnchor="end" fontSize={13} fill={RED}>
                    ✗ no match
                  </text>
                )}
              </svg>
            </div>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input type="checkbox" checked={ghosts} onChange={(e) => setGhosts(e.target.checked)} />
              Show the stretched copies
            </label>
            {isImage && (
              <p className="text-xs text-foreground/60">
                A 4 × 4 image with 3 channels, drawn as one 4 × 4 plane per channel. B holds one value per channel; each is stretched over all 16 pixels of its plane.
              </p>
            )}
          </div>
        </div>
      </div>
    </DemoFrame>
  );
}
