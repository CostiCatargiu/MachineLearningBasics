"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { DemoFrame, Button, seeded } from "./ui";

const ROWS = 6;
const COLS = 8;
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";

function makeImage(seed: number) {
  const rand = seeded(seed);
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => Math.floor(rand() * 10)));
}

function integral(img: number[][]) {
  const S = img.map((row) => row.map(() => 0));
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      S[r][c] = img[r][c] + (r > 0 ? S[r - 1][c] : 0) + (c > 0 ? S[r][c - 1] : 0) - (r > 0 && c > 0 ? S[r - 1][c - 1] : 0);
  return S;
}

type Cell = { r: number; c: number };

function cellAt(x: number, y: number): Cell | null {
  const el = document.elementFromPoint(x, y)?.closest("[data-ii-cell]");
  if (!el) return null;
  const [r, c] = (el.getAttribute("data-ii-cell") ?? "").split(",").map(Number);
  return { r, c };
}

/** Drag a rectangle over a grid of numbers: its sum computed pixel by pixel and with four look-ups in the integral image. */
export function IntegralImageDemo() {
  const [seed, setSeed] = useState(3);
  const [a, setA] = useState<Cell>({ r: 1, c: 2 });
  const [b, setB] = useState<Cell>({ r: 3, c: 5 });
  const [drag, setDrag] = useState(false);

  const img = useMemo(() => makeImage(seed), [seed]);
  const S = useMemo(() => integral(img), [img]);

  const r0 = Math.min(a.r, b.r);
  const r1 = Math.max(a.r, b.r);
  const c0 = Math.min(a.c, b.c);
  const c1 = Math.max(a.c, b.c);
  const inside = (r: number, c: number) => r >= r0 && r <= r1 && c >= c0 && c <= c1;

  const vals: number[] = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) vals.push(img[r][c]);
  const direct = vals.reduce((x, y) => x + y, 0);
  const at = (r: number, c: number) => (r < 0 || c < 0 ? 0 : S[r][c]);
  const look = {
    D: { r: r1, c: c1, v: at(r1, c1) },
    B: { r: r0 - 1, c: c1, v: at(r0 - 1, c1) },
    C: { r: r1, c: c0 - 1, v: at(r1, c0 - 1) },
    A: { r: r0 - 1, c: c0 - 1, v: at(r0 - 1, c0 - 1) },
  };
  const viaLookups = look.D.v - look.B.v - look.C.v + look.A.v;
  const tag = (r: number, c: number) => (Object.keys(look) as (keyof typeof look)[]).find((k) => look[k].r === r && look[k].c === c);
  const tagColor = { D: CYAN, B: PINK, C: PINK, A: AMBER };
  const outside = (Object.keys(look) as (keyof typeof look)[]).filter((k) => look[k].r < 0 || look[k].c < 0);

  const start = (e: PointerEvent<HTMLDivElement>) => {
    const cell = cellAt(e.clientX, e.clientY);
    if (!cell) return;
    setA(cell);
    setB(cell);
    setDrag(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const cell = cellAt(e.clientX, e.clientY);
    if (cell && (cell.r !== b.r || cell.c !== b.c)) setB(cell);
  };

  const shown = vals.length <= 12 ? vals.join(" + ") : `${vals.slice(0, 6).join(" + ")} + … + ${vals.slice(-2).join(" + ")}`;

  return (
    <DemoFrame
      title="Rectangle sums with an integral image"
      subtitle="Drag across the left grid to draw a rectangle. Its sum needs one addition per pixel, or four look-ups in the integral image on the right, whatever its size."
    >
      <div data-demo="integral-image" className="space-y-4">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <div className="mb-1 text-sm font-semibold">Image</div>
            <div
              className="grid w-fit touch-none select-none grid-cols-8 gap-1"
              onPointerDown={start}
              onPointerMove={move}
              onPointerUp={() => setDrag(false)}
              onPointerCancel={() => setDrag(false)}
              onPointerLeave={() => setDrag(false)}
            >
              {img.map((row, r) =>
                row.map((v, c) => (
                  <div
                    key={`${r}-${c}`}
                    data-ii-cell={`${r},${c}`}
                    className="flex h-8 w-8 cursor-crosshair items-center justify-center rounded font-mono text-sm sm:h-9 sm:w-9"
                    style={{
                      background: inside(r, c) ? "rgba(124,92,255,0.35)" : "rgba(124,92,255,0.06)",
                      outline: inside(r, c) ? `1.5px solid ${VIOLET}` : undefined,
                    }}
                  >
                    {v}
                  </div>
                )),
              )}
            </div>
          </div>
          <div>
            <div className="mb-1 text-sm font-semibold">Integral image S: the sum of everything above and to the left</div>
            <div className="grid w-fit grid-cols-8 gap-1">
              {S.map((row, r) =>
                row.map((v, c) => {
                  const t = tag(r, c);
                  return (
                    <div
                      key={`${r}-${c}`}
                      className="relative flex h-8 w-8 items-center justify-center rounded font-mono text-xs sm:h-9 sm:w-9"
                      style={{
                        background: t ? `${tagColor[t]}40` : "rgba(124,92,255,0.06)",
                        outline: t ? `2px solid ${tagColor[t]}` : undefined,
                      }}
                    >
                      {v}
                      {t && <span className="absolute left-0.5 top-0 text-[10px] font-bold leading-none">{t}</span>}
                    </div>
                  );
                }),
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-3 text-sm md:grid-cols-2">
          <div className="rounded-lg bg-soft p-3">
            <div className="font-semibold">Pixel by pixel</div>
            <div className="mt-1 break-words font-mono text-xs">
              {shown} = <b data-direct-sum={direct}>{direct}</b>
            </div>
            <div className="mt-1 text-xs text-foreground/70">
              {r1 - r0 + 1} × {c1 - c0 + 1} = {vals.length} pixels, {vals.length - 1} additions
            </div>
          </div>
          <div className="rounded-lg bg-soft p-3">
            <div className="font-semibold">Four look-ups</div>
            <div className="mt-1 font-mono text-xs">
              S(D) − S(B) − S(C) + S(A) = {look.D.v} − {look.B.v} − {look.C.v} + {look.A.v} = <b data-lookup-sum={viaLookups}>{viaLookups}</b>
            </div>
            <div className="mt-1 text-xs text-foreground/70">
              {outside.length
                ? `${outside.join(" and ")} ${outside.length === 1 ? "lies" : "lie"} outside the image and count${outside.length === 1 ? "s" : ""} as 0.`
                : "3 additions or subtractions, for a rectangle of any size."}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className={`rounded-md px-2 py-1 font-semibold ${direct === viaLookups ? "bg-emerald-500/15 text-emerald-500 light:text-emerald-700" : "bg-red-500/15 text-red-500 light:text-red-700"}`}>
            {direct === viaLookups ? `Both give ${direct}` : "Mismatch"}
          </span>
          <Button onClick={() => setSeed((s) => s + 1)}>New numbers</Button>
          <Button onClick={() => { setA({ r: 2, c: 3 }); setB({ r: 2, c: 4 }); }}>2 pixels</Button>
          <Button onClick={() => { setA({ r: 0, c: 0 }); setB({ r: ROWS - 1, c: COLS - 1 }); }}>Whole image</Button>
          <span className="text-xs text-foreground/60">
            D: bottom-right of the rectangle. B: just above its top-right. C: just left of its bottom-left. A: diagonally outside its top-left.
          </span>
        </div>
      </div>
    </DemoFrame>
  );
}
