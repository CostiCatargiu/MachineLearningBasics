"use client";

import { useMemo, useState, type PointerEvent } from "react";
import { DemoFrame, Slider } from "./ui";
import {
  SIZE,
  NEIGHBOURS,
  QUADRANT_NAMES,
  makeTextureImage,
  lbpBits,
  bitsToCode,
  transitions,
  riuBin,
  lbpImage,
  quadrantHistogram,
  quadrantOf,
} from "./classic/lbp";

const BASE = makeTextureImage();
const BASE_CODES = lbpImage(BASE);
const PX = 8; // SVG units per pixel
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];
// Where each of the 8 bits sits in the 3 × 3 grid (row-major index), clockwise from the top-left.
const GRID_POS = NEIGHBOURS.map(([dr, dc]) => (dr + 1) * 3 + (dc + 1));

const fmt = (v: number) => String(+v.toFixed(1));
const gray = (v: number) => {
  const g = Math.round(Math.max(0, Math.min(255, v)));
  return `rgb(${g},${g},${g})`;
};

function cellFromEvent(e: PointerEvent<SVGSVGElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  const c = Math.floor(((e.clientX - box.left) / box.width) * SIZE);
  const r = Math.floor(((e.clientY - box.top) / box.height) * SIZE);
  return [Math.max(1, Math.min(SIZE - 2, r)), Math.max(1, Math.min(SIZE - 2, c))] as const;
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      <span className="text-foreground/70">Tone curve:</span>
      {[false, true].map((o) => (
        <button
          key={String(o)}
          onClick={() => onChange(o)}
          className={`rounded-md px-2.5 py-1 text-xs ${value === o ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
        >
          {o ? "bent (square root)" : "straight"}
        </button>
      ))}
    </div>
  );
}

/** Click a pixel to see its 8-neighbour LBP code; change brightness and contrast to see that the codes stay the same. */
export function LbpDemo() {
  const [sel, setSel] = useState<readonly [number, number]>([5, 5]);
  const [offset, setOffset] = useState(0);
  const [gain, setGain] = useState(1);
  const [bent, setBent] = useState(false);

  const img = useMemo(
    () =>
      BASE.map((row) =>
        row.map((v) => {
          const lin = gain * (v - 120) + 120 + offset;
          return bent ? 255 * Math.sqrt(lin / 255) : lin;
        }),
      ),
    [gain, offset, bent],
  );
  const codes = useMemo(() => lbpImage(img), [img]);
  const changed = useMemo(() => {
    let n = 0;
    for (let r = 1; r < SIZE - 1; r++) for (let c = 1; c < SIZE - 1; c++) if (codes[r][c] !== BASE_CODES[r][c]) n++;
    return n;
  }, [codes]);

  const [r, c] = sel;
  const q = quadrantOf(r, c);
  const hist = useMemo(() => quadrantHistogram(img, q), [img, q]);
  const hmax = Math.max(...hist);
  const bits = lbpBits(img, r, c);
  const code = bitsToCode(bits);
  const t = transitions(bits);
  const bin = riuBin(bits);
  const terms = bits.map((b, i) => (b ? WEIGHTS[i] : 0)).filter((w) => w > 0);
  const window3 = [-1, 0, 1].flatMap((dr) => [-1, 0, 1].map((dc) => img[r + dr][c + dc]));

  const pick = (e: PointerEvent<SVGSVGElement>) => setSel(cellFromEvent(e));
  const qx = (q % 2) * 16 * PX;
  const qy = Math.floor(q / 2) * 16 * PX;

  return (
    <DemoFrame
      title="Local binary patterns"
      subtitle="Click or drag on the image to pick a pixel. Each neighbour that is at least as bright as the centre gives a 1. Then change the brightness and contrast."
    >
      <div data-demo="lbp" className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Slider label="Brightness (added)" value={offset} min={-30} max={30} step={1} onChange={setOffset} format={(v) => (v > 0 ? `+${v}` : `${v}`)} />
          <Slider label="Contrast (multiplied)" value={gain} min={0.5} max={1.5} step={0.05} onChange={setGain} format={(v) => `× ${v.toFixed(2)}`} />
          <Toggle value={bent} onChange={setBent} />
        </div>

        <div className="grid items-start gap-5 md:grid-cols-2">
          <figure className="space-y-1">
            <svg
              viewBox={`0 0 ${SIZE * PX} ${SIZE * PX}`}
              className="mx-auto block w-full max-w-[300px] cursor-crosshair touch-none select-none rounded-md border border-border"
              role="img"
              aria-label="Grayscale texture image with four regions: vertical stripes, diagonal stripes, dots and noise"
              onPointerDown={pick}
              onPointerMove={(e) => {
                if (e.buttons === 1) pick(e);
              }}
            >
              {img.map((row, i) =>
                row.map((v, j) => <rect key={`${i}-${j}`} x={j * PX} y={i * PX} width={PX + 0.5} height={PX + 0.5} fill={gray(v)} />),
              )}
              <rect x={qx + 1} y={qy + 1} width={16 * PX - 2} height={16 * PX - 2} fill="none" stroke={CYAN} strokeWidth={2} strokeDasharray="5 4" />
              <rect x={(c - 1) * PX} y={(r - 1) * PX} width={3 * PX} height={3 * PX} fill="none" stroke={PINK} strokeWidth={2.5} />
            </svg>
            <figcaption className="text-center text-xs text-foreground/60">
              Image, 32 × 32. Pixel row {r}, column {c}, in the {QUADRANT_NAMES[q]}.
            </figcaption>
          </figure>

          <div className="space-y-3 text-sm">
            <div className="flex items-start justify-center gap-3 sm:gap-4">
              <div>
                <div className="mb-1 text-center text-xs text-foreground/60">Gray values</div>
                <div className="grid grid-cols-3 gap-1">
                  {window3.map((v, i) => (
                    <div
                      key={i}
                      className={`flex h-11 w-12 items-center justify-center rounded font-mono text-xs sm:w-14 ${i === 4 ? "ring-2 ring-[#f472b6]" : ""}`}
                      style={{ background: gray(v), color: v > 140 ? "#000" : "#fff" }}
                    >
                      {fmt(v)}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1 text-center text-xs text-foreground/60">Bits (order)</div>
                <div className="grid grid-cols-3 gap-1">
                  {Array.from({ length: 9 }, (_, i) => {
                    const k = GRID_POS.indexOf(i);
                    return (
                      <div
                        key={i}
                        className="flex h-11 w-10 flex-col items-center justify-center rounded border border-border font-mono sm:w-11"
                        style={{ background: k < 0 ? "transparent" : bits[k] ? "rgba(34,211,238,0.25)" : "rgba(124,92,255,0.08)" }}
                      >
                        {k < 0 ? (
                          <span className="text-lg text-foreground/50">•</span>
                        ) : (
                          <>
                            <span className="text-base font-bold">{bits[k]}</span>
                            <span className="text-[10px] text-foreground/60">{k + 1}</span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-soft p-3 text-center">
              <div className="font-mono text-lg tracking-widest">
                {bits.map((b, i) => (
                  <span key={i} style={{ color: b ? CYAN : undefined }}>
                    {b}
                  </span>
                ))}
                <sub className="text-xs">2</sub>
              </div>
              <div className="mt-1 font-mono text-sm" data-lbp-code={code}>
                {terms.length ? `${terms.join(" + ")} = ` : ""}
                <b>{code}</b>
              </div>
              <div className="mt-1 text-xs text-foreground/70">
                Read clockwise from the top-left neighbour (bit 1, worth 128). {t} change{t === 1 ? "" : "s"} between 0 and 1 around the circle:{" "}
                {t <= 2 ? `uniform, ${bin} ones, bin ${bin}` : "not uniform, bin 9"}.
              </div>
            </div>
          </div>

          <div className="contents">
            <figure className="space-y-1">
              <svg viewBox={`0 0 ${SIZE * PX} ${SIZE * PX}`} className="mx-auto block w-full max-w-[300px] rounded-md border border-border" role="img" aria-label="The LBP code of every pixel, shown as a gray value from 0 to 255">
                {codes.map((row, i) =>
                  row.map((v, j) => (
                    <rect key={`${i}-${j}`} x={j * PX} y={i * PX} width={PX + 0.5} height={PX + 0.5} fill={v < 0 ? "transparent" : gray(v)} />
                  )),
                )}
                <rect x={c * PX - PX / 2} y={r * PX - PX / 2} width={2 * PX} height={2 * PX} fill="none" stroke={PINK} strokeWidth={2} />
              </svg>
              <figcaption className="text-center text-xs text-foreground/60">LBP code of every pixel (0 black, 255 white)</figcaption>
            </figure>
            <figure>
              <svg viewBox="0 0 300 130" className="mx-auto h-auto w-full max-w-[380px]" role="img" aria-label={`Histogram of the 10 rotation-invariant uniform bins in the ${QUADRANT_NAMES[q]} region: ${hist.join(", ")}`}>
                {hist.map((v, b) => {
                  const h = hmax ? (v / hmax) * 80 : 0;
                  const x = 8 + b * 29;
                  return (
                    <g key={b}>
                      <rect x={x} y={98 - h} width={22} height={h} fill={b === bin ? PINK : b === 9 ? AMBER : VIOLET} fillOpacity={0.55} />
                      <text x={x + 11} y={93 - h} textAnchor="middle" fontSize={11} fill="currentColor">
                        {v}
                      </text>
                      <text x={x + 11} y={113} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
                        {b}
                      </text>
                    </g>
                  );
                })}
                <text x={150} y={128} textAnchor="middle" fontSize={11} fill="currentColor" opacity={0.6}>
                  bins 0 to 8: uniform codes by number of 1s; bin 9: the rest
                </text>
              </svg>
              <figcaption className="text-center text-xs text-foreground/60">Histogram of the {QUADRANT_NAMES[q]} region (225 pixels)</figcaption>
            </figure>
          </div>
        </div>

        <p className="rounded-lg border border-border px-3 py-2 text-sm" data-lbp-changed={changed}>
          Codes that differ from the original image: <b>{changed}</b> of 900. Brightness, contrast and the bent curve never change which
          neighbour is brighter, so the codes stay the same.
        </p>
      </div>
    </DemoFrame>
  );
}
