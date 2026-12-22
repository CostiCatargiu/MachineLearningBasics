"use client";

import { useEffect, useMemo, useState } from "react";
import { DemoFrame, Button } from "./ui";

const images: Record<string, number[][]> = {
  Square: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  Cross: [
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
  ],
  Diagonal: [
    [1, 0, 0, 0, 0, 0, 0, 0],
    [1, 1, 0, 0, 0, 0, 0, 0],
    [0, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 1, 1],
  ],
  "Digit 7": [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 0],
    [0, 0, 0, 0, 0, 1, 1, 0],
    [0, 0, 0, 0, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
};

const kernels: Record<string, number[][]> = {
  "Vertical edges": [
    [-1, 0, 1],
    [-1, 0, 1],
    [-1, 0, 1],
  ],
  "Horizontal edges": [
    [-1, -1, -1],
    [0, 0, 0],
    [1, 1, 1],
  ],
  Blur: [
    [0.11, 0.11, 0.11],
    [0.11, 0.11, 0.11],
    [0.11, 0.11, 0.11],
  ],
  Sharpen: [
    [0, -1, 0],
    [-1, 5, -1],
    [0, -1, 0],
  ],
  Identity: [
    [0, 0, 0],
    [0, 1, 0],
    [0, 0, 0],
  ],
};

const N = 8;
const K = 3;
const OUT = N - K + 1;

function convolve(img: number[][], k: number[][]) {
  const out: number[][] = [];
  for (let i = 0; i < OUT; i++) {
    out.push([]);
    for (let j = 0; j < OUT; j++) {
      let s = 0;
      for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) s += img[i + a][j + b] * k[a][b];
      out[i].push(s);
    }
  }
  return out;
}

function outColor(v: number, maxAbs: number) {
  const t = maxAbs ? Math.max(-1, Math.min(1, v / maxAbs)) : 0;
  return t >= 0 ? `rgba(34,211,238,${0.1 + 0.85 * t})` : `rgba(244,114,182,${0.1 + 0.85 * -t})`;
}

export function ConvolutionDemo() {
  const [imgName, setImgName] = useState("Square");
  const [img, setImg] = useState(images.Square);
  const [kernel, setKernel] = useState(kernels["Vertical edges"]);
  const [kName, setKName] = useState("Vertical edges");
  const [pos, setPos] = useState(0); // number of output cells computed so far
  const [playing, setPlaying] = useState(false);

  const out = useMemo(() => convolve(img, kernel), [img, kernel]);
  const maxAbs = useMemo(() => Math.max(...out.flat().map(Math.abs), 1e-9), [out]);
  const total = OUT * OUT;
  const cur = Math.min(pos, total - 1);
  const ci = Math.floor(cur / OUT);
  const cj = cur % OUT;

  const inWindow = (i: number, j: number) => pos < total && i >= ci && i < ci + K && j >= cj && j < cj + K;
  const running = playing && pos < total;

  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setPos((p) => p + 1), 260);
    return () => clearTimeout(id);
  }, [running, pos]);

  const toggle = (i: number, j: number) => {
    setImgName("Custom");
    setImg((m) => m.map((row, a) => row.map((v, b) => (a === i && b === j ? 1 - v : v))));
  };

  const setK = (a: number, b: number, v: number) => {
    setKName("Custom");
    setKernel((k) => k.map((row, x) => row.map((c, y) => (x === a && y === b ? v : c))));
  };

  const products = [];
  for (let a = 0; a < K; a++) for (let b = 0; b < K; b++) products.push({ x: img[ci + a][cj + b], k: kernel[a][b] });

  return (
    <DemoFrame
      title="Convolution: slide a kernel over an image"
      subtitle="Click pixels to draw, edit the kernel numbers, then press Play. Each output number is the sum of the 9 products under the yellow window."
    >
      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-foreground/60">Image:</span>
          {Object.keys(images).map((k) => (
            <button
              key={k}
              onClick={() => {
                setImgName(k);
                setImg(images[k]);
                setPos(0);
              }}
              className={`rounded-md px-2.5 py-1 text-xs ${imgName === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-foreground/60">Kernel:</span>
          {Object.keys(kernels).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKName(k);
                setKernel(kernels[k]);
                setPos(0);
              }}
              className={`rounded-md px-2.5 py-1 text-xs ${kName === k ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-center gap-6">
        <div>
          <p className="mb-1 text-center text-xs text-foreground/60">Input 8×8</p>
          <div className="grid grid-cols-8 gap-0.5 rounded-lg bg-inset p-1">
            {img.map((row, i) =>
              row.map((v, j) => (
                <button
                  key={`${i}-${j}`}
                  onClick={() => toggle(i, j)}
                  className={`h-8 w-8 rounded-sm text-[10px] font-mono transition ${
                    inWindow(i, j) ? "ring-2 ring-amber-300" : ""
                  } ${v ? "text-[#0b1020]" : "text-[#5b6785] light:text-[#a3adc2]"}`}
                  style={{ background: v ? "#e6e9f2" : "#1c2438" }}
                >
                  {v}
                </button>
              )),
            )}
          </div>
        </div>

        <div className="self-center text-2xl text-foreground/50">∗</div>

        <div>
          <p className="mb-1 text-center text-xs text-foreground/60">Kernel 3×3</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-inset p-1">
            {kernel.map((row, a) =>
              row.map((v, b) => (
                <input
                  key={`${a}-${b}`}
                  type="number"
                  step={0.1}
                  value={v}
                  onChange={(e) => {
                    setK(a, b, parseFloat(e.target.value) || 0);
                    setPos(0);
                  }}
                  className="h-11 w-14 rounded bg-amber-300/15 text-center font-mono text-sm text-amber-200 outline-none focus:ring-2 focus:ring-amber-300"
                />
              )),
            )}
          </div>
        </div>

        <div className="self-center text-2xl text-foreground/50">=</div>

        <div>
          <p className="mb-1 text-center text-xs text-foreground/60">Feature map 6×6</p>
          <div className="grid grid-cols-6 gap-0.5 rounded-lg bg-inset p-1">
            {out.map((row, i) =>
              row.map((v, j) => {
                const idx = i * OUT + j;
                const active = idx === cur && pos < total;
                const shown = idx < pos || active;
                return (
                  <div
                    key={`${i}-${j}`}
                    className={`grid h-10 w-10 place-items-center rounded-sm font-mono text-[11px] transition ${active ? "ring-2 ring-amber-300" : ""} ${shown ? "" : "bg-[#1c2438] light:bg-foreground/10"}`}
                    style={shown ? { background: outColor(v, maxAbs) } : undefined}
                  >
                    {shown ? +v.toFixed(1) : ""}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button primary onClick={() => (pos >= total ? (setPos(0), setPlaying(true)) : setPlaying(!running))}>
          {running ? "❚❚ Pause" : pos >= total ? "↺ Replay" : "▶ Play"}
        </Button>
        <Button onClick={() => setPos((p) => Math.min(total, p + 1))} disabled={running || pos >= total}>
          Step
        </Button>
        <Button onClick={() => (setPlaying(false), setPos(total))}>Show all</Button>
        <Button onClick={() => (setPlaying(false), setPos(0))}>Clear</Button>
        {pos < total && (
          <div className="min-w-0 flex-1 overflow-x-auto rounded-lg bg-inset px-3 py-2 font-mono text-xs text-foreground/80">
            out[{ci},{cj}] ={" "}
            {products.map((p, i) => (
              <span key={i}>
                {i > 0 && " + "}
                <span className="text-foreground">{p.x}</span>·<span className="text-amber-200">{p.k}</span>
              </span>
            ))}{" "}
            = <span className="font-bold text-accent-2">{+out[ci][cj].toFixed(2)}</span>
          </div>
        )}
      </div>
    </DemoFrame>
  );
}
