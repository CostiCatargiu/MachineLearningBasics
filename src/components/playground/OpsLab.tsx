"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ConvOp } from "./ops/ConvOp";
import type { ConvSettings } from "./ops/ConvOp";
import { OPS, GROUPS } from "./ops/catalog";
import { OpBlurb, Tip } from "./ops/ui";
import type { OpId } from "./ops/catalog";
import { FilterOp, MedianOp, GradientOp } from "./ops/FilterOps";
import { PoolOp } from "./ops/PoolOp";
import { FeatureMapsOp, ReceptiveOp } from "./ops/CnnOps";
import { CannyOp, HarrisOp } from "./ops/EdgeOps";
import { HogOp, LbpOp, IntegralOp } from "./ops/FeatureOps";
import { SlidingOp } from "./ops/SlidingOp";
import { HistOp, ThresholdOp, MorphOp, ResizeOp } from "./ops/OtherOps";

export type { OpId } from "./ops/catalog";

/** What a mission loads: an operation, and optionally its example, a choice and the window position. */
export type OpsPreset = { n: number; op: OpId; conv?: ConvSettings; choice?: string; pos?: number };

function renderOp(op: OpId, p: { conv?: ConvSettings; choice?: string; pos?: number }): ReactNode {
  switch (op) {
    case "conv":
      return <ConvOp variant="basic" init={p.conv} />;
    case "padstride":
      return <ConvOp variant="padstride" init={p.conv} />;
    case "kernels":
      return <FilterOp choice={p.choice} pos={p.pos} />;
    case "gradient":
      return <GradientOp pos={p.pos} />;
    case "median":
      return <MedianOp choice={p.choice} pos={p.pos} />;
    case "pooling":
      return <PoolOp choice={p.choice} pos={p.pos} />;
    case "featuremaps":
      return <FeatureMapsOp />;
    case "receptive":
      return <ReceptiveOp />;
    case "canny":
      return <CannyOp choice={p.choice} />;
    case "harris":
      return <HarrisOp choice={p.choice} />;
    case "hog":
      return <HogOp pos={p.pos} />;
    case "lbp":
      return <LbpOp pos={p.pos} />;
    case "integral":
      return <IntegralOp />;
    case "sliding":
      return <SlidingOp choice={p.choice} pos={p.pos} />;
    case "histogram":
      return <HistOp />;
    case "threshold":
      return <ThresholdOp />;
    case "morphology":
      return <MorphOp choice={p.choice} />;
    case "resize":
      return <ResizeOp />;
  }
}

/**
 * The Image operations lab: a list of operations grouped by topic, and for the chosen one the same three parts:
 * the idea with its formula, the operation step by step on a small grid of numbers, and the operation on a real image.
 */
export function OpsLab({ preset }: { preset?: OpsPreset | null } = {}) {
  const [op, setOp] = useState<OpId>(preset?.op ?? "conv");
  const [seen, setSeen] = useState<number | undefined>(preset?.n);
  const [loaded, setLoaded] = useState<{ n: number; conv?: ConvSettings; choice?: string; pos?: number }>(
    preset ? { n: preset.n, conv: preset.conv, choice: preset.choice, pos: preset.pos } : { n: 0 },
  );
  if (preset && preset.n !== seen) {
    setSeen(preset.n);
    setOp(preset.op);
    setLoaded({ n: preset.n, conv: preset.conv, choice: preset.choice, pos: preset.pos });
  }
  const pick = (id: OpId) => {
    setOp(id);
    setLoaded({ n: loaded.n });
  };
  const cur = OPS.find((o) => o.id === op)!;

  return (
    <div className="space-y-3" data-ops-lab>
      <div className="grid min-w-0 gap-3 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label="Operations" className="min-w-0 lg:sticky lg:top-[calc(var(--pg-sticky,100px)+0.5rem)] lg:max-h-[calc(100vh-var(--pg-sticky,100px)-1rem)] lg:self-start lg:overflow-y-auto" data-ops-nav>
          {/* phones and tablets: one row of chips per group, scrolling inside its own box */}
          <div className="space-y-1.5 lg:hidden">
            {GROUPS.map((g) => (
              <div key={g.id} className="flex min-w-0 items-center gap-2">
                <span className="w-20 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-foreground/60">{g.short}</span>
                <div className="flex min-w-0 gap-1 overflow-x-auto pb-0.5">
                  {OPS.filter((o) => o.group === g.id).map((o) => (
                    <Tip key={o.id} text={`Open ${o.label}: ${o.blurb}.`}>
                    <button
                      type="button"
                      aria-pressed={op === o.id}
                      onClick={() => pick(o.id)}
                      className={`shrink-0 rounded-md px-2.5 py-1 text-xs whitespace-nowrap transition ${op === o.id ? "bg-accent text-white" : "bg-soft text-foreground/85 hover:bg-soft-strong"}`}
                      data-op-chip={o.id}
                    >
                      {o.label}
                    </button>
                    </Tip>
                  ))}
                </div>
              </div>
            ))}
          </div>
          {/* wide screens: a list on the left */}
          <div className="hidden rounded-xl border border-border bg-panel/70 p-2 lg:block">
            {GROUPS.map((g) => (
              <div key={g.id} className="mb-2 last:mb-0">
                <p className="px-2 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wide text-foreground/60">{g.label}</p>
                <ul>
                  {OPS.filter((o) => o.group === g.id).map((o) => (
                    <li key={o.id}>
                      <Tip text={`Open ${o.label}: ${o.blurb}.`}>
                      <button
                        type="button"
                        aria-current={op === o.id ? "true" : undefined}
                        onClick={() => pick(o.id)}
                        className={`w-full rounded-md px-2 py-1 text-left text-sm transition ${op === o.id ? "bg-accent font-medium text-white" : "text-foreground/85 hover:bg-soft-strong"}`}
                        data-op={o.id}
                      >
                        {o.label}
                      </button>
                      </Tip>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
        <div className="min-w-0" data-op-current={op}>
          <OpBlurb.Provider value={`${GROUPS.find((g) => g.id === cur.group)?.label}: ${cur.blurb}`}>
            <div key={`${op}-${loaded.n}`}>{renderOp(op, loaded)}</div>
          </OpBlurb.Provider>
        </div>
      </div>
    </div>
  );
}
