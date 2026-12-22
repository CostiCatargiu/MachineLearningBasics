"use client";

import { useState } from "react";
import { DemoFrame, Slider } from "./ui";

const fmt = (v: number) => Math.round(v).toLocaleString("en-US");
const KS = [1, 3, 5, 7];

function Block({ label, sub, color }: { label: string; sub: string; color: string }) {
  return (
    <div className="flex min-w-[92px] flex-col items-center rounded-lg border px-2 py-1.5 text-center" style={{ borderColor: color, background: `${color}22` }}>
      <span className="font-mono text-xs font-semibold">{label}</span>
      <span className="text-[11px] text-foreground/70">{sub}</span>
    </div>
  );
}

function Arrow({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center px-1 text-[11px] text-foreground/70">
      <span className="max-w-[120px] text-center leading-tight">{text}</span>
      <span aria-hidden className="text-base leading-none">→</span>
    </div>
  );
}

/** Standard vs depthwise separable convolution: multiplications, weights and their ratio for a chosen layer. */
export function SeparableConvDemo() {
  const [k, setK] = useState(3);
  const [C, setC] = useState(64);
  const [K, setKout] = useState(64);
  const [size, setSize] = useState(56);
  const HW = size * size;

  const stdMults = k * k * C * K * HW;
  const dwMults = k * k * C * HW;
  const pwMults = C * K * HW;
  const sepMults = dwMults + pwMults;
  const stdW = k * k * C * K;
  const sepW = k * k * C + C * K;
  const ratio = sepMults / stdMults;

  return (
    <DemoFrame
      title="Depthwise separable convolution"
      subtitle="A standard layer mixes space and channels in one big filter. A depthwise separable layer first filters each channel on its own, then mixes the channels with 1 × 1 filters. Change the layer and compare the work."
    >
      <div data-demo="separable" className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="text-sm">
            <div className="mb-1 text-foreground/80">Kernel size k</div>
            <div className="flex gap-1.5">
              {KS.map((v) => (
                <button
                  key={v}
                  onClick={() => setK(v)}
                  className={`rounded-md px-3 py-1 text-xs ${k === v ? "bg-accent text-white" : "bg-soft text-foreground/70 hover:bg-soft-strong"}`}
                >
                  {v} × {v}
                </button>
              ))}
            </div>
          </div>
          <Slider label="Feature map size H × W" value={size} min={7} max={224} step={1} onChange={setSize} format={(v) => `${v} × ${v}`} />
          <Slider label="Input channels C" value={C} min={1} max={512} step={1} onChange={setC} format={(v) => String(v)} />
          <Slider label="Output channels K" value={K} min={1} max={512} step={1} onChange={setKout} format={(v) => String(v)} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-border p-3">
            <div className="mb-2 font-semibold">Standard convolution</div>
            <div className="flex flex-wrap items-center gap-1">
              <Block label={`${size}×${size}×${C}`} sub="input" color="#7c5cff" />
              <Arrow text={`${K} filter${K === 1 ? "" : "s"} of ${k}×${k}×${C}`} />
              <Block label={`${size}×${size}×${K}`} sub="output" color="#22d3ee" />
            </div>
            <div className="mt-3 space-y-1 font-mono text-xs">
              <div>
                k²·C·K·H·W = {k * k}·{C}·{K}·{HW} = <b data-standard={stdMults}>{fmt(stdMults)}</b> multiplications
              </div>
              <div>weights: k²·C·K = {fmt(stdW)}</div>
            </div>
          </div>
          <div className="rounded-xl border border-border p-3">
            <div className="mb-2 font-semibold">Depthwise, then pointwise</div>
            <div className="flex flex-wrap items-center gap-1">
              <Block label={`${size}×${size}×${C}`} sub="input" color="#7c5cff" />
              <Arrow text={`${C} filter${C === 1 ? "" : "s"} of ${k}×${k}, one per channel`} />
              <Block label={`${size}×${size}×${C}`} sub="filtered" color="#fbbf24" />
              <Arrow text={`${K} filter${K === 1 ? "" : "s"} of 1×1×${C}`} />
              <Block label={`${size}×${size}×${K}`} sub="output" color="#22d3ee" />
            </div>
            <div className="mt-3 space-y-1 font-mono text-xs">
              <div>depthwise k²·C·H·W = {fmt(dwMults)}</div>
              <div>pointwise C·K·H·W = {fmt(pwMults)}</div>
              <div>
                total = <b data-separable={sepMults}>{fmt(sepMults)}</b> multiplications
              </div>
              <div>weights: k²·C + C·K = {fmt(sepW)}</div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {[
            { name: "standard", v: stdMults, color: "#7c5cff" },
            { name: "separable", v: sepMults, color: "#34d399" },
          ].map((b) => (
            <div key={b.name} className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 text-foreground/70">{b.name}</span>
              <div className="h-4 flex-1 rounded bg-soft">
                <div className="h-4 rounded" style={{ width: `${Math.max(0.5, (100 * b.v) / Math.max(stdMults, sepMults))}%`, background: b.color }} />
              </div>
            </div>
          ))}
        </div>

        <p className="rounded-lg bg-soft px-3 py-2 text-sm" data-ratio={ratio.toFixed(4)}>
          separable ÷ standard = 1/K + 1/k² = 1/{K} + 1/{k * k} = <b>{ratio.toFixed(4)}</b>.{" "}
          {ratio < 1 ? (
            <>
              The separable layer needs <b>{(1 / ratio).toFixed(2)} times</b> fewer multiplications.
            </>
          ) : (
            <>With these settings the separable layer is not cheaper. It only pays off with kernels larger than 1 × 1 and several output channels.</>
          )}{" "}
          The size H × W cancels out of the ratio.
        </p>
      </div>
    </DemoFrame>
  );
}
