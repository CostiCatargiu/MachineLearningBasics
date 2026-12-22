"use client";

import { useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { type Item, type Outcome, countAt, curves, makeDataset, metrics, outcome } from "./metrics/binary";

const COLOR: Record<Outcome, string> = { tp: "#34d399", fp: "#f87171", fn: "#fbbf24", tn: "#38bdf8" };
const NAME: Record<Outcome, string> = {
  tp: "true positive",
  fp: "false positive",
  fn: "false negative",
  tn: "true negative",
};
const TEXT: Record<Outcome, string> = {
  tp: "text-emerald-300",
  fp: "text-red-300",
  fn: "text-amber-300",
  tn: "text-sky-300",
};
const ACCENT = "#7c5cff";

const f2 = (v: number) => v.toFixed(2);
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`;
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function Toggle({ options, value, onChange }: { options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-inset p-0.5">
      {options.map(([v, label]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`rounded-md px-2.5 py-1 text-sm ${value === v ? "bg-accent text-white" : "text-foreground/70 hover:bg-soft"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- strip plot */

const CHIP = 10;
const LANE = 21;
const TOP = 40;
const LEFT = 84;
const RIGHT = 16;

function layout(items: Item[], width: number) {
  const sx = (s: number) => LEFT + s * (width - LEFT - RIGHT);
  const rows = ([1, 0] as const).map((label) => {
    const lastX: number[] = [];
    const lane = new Map<number, number>();
    for (const it of items.filter((i) => i.label === label).sort((a, b) => a.score - b.score || a.id - b.id)) {
      const x = sx(it.score);
      let k = lastX.findIndex((lx) => x - lx >= 2 * CHIP + 1);
      if (k < 0) {
        k = lastX.length;
        lastX.push(x);
      } else lastX[k] = x;
      lane.set(it.id, k);
    }
    return { label, lane, lanes: Math.max(2, lastX.length) };
  });
  const h0 = rows[0].lanes * LANE + 14;
  const h1 = rows[1].lanes * LANE + 14;
  const y0 = TOP;
  const y1 = TOP + h0 + 8;
  const axisY = y1 + h1 + 4;
  return { sx, rows, y: [y0, y1], h: [h0, h1], axisY, height: axisY + 30 };
}

function StripPlot({
  items,
  t,
  setT,
  focus,
  width,
  className,
}: {
  items: Item[];
  t: number;
  setT: (v: number) => void;
  focus: Outcome | null;
  width: number;
  className: string;
}) {
  const [drag, setDrag] = useState(false);
  const L = useMemo(() => layout(items, width), [items, width]);
  const tx = L.sx(t);

  const fromEvent = (e: ReactPointerEvent<SVGSVGElement>) => {
    const ctm = e.currentTarget.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    setT(r2(clamp01((p.x - LEFT) / (width - LEFT - RIGHT))));
  };

  const rowLabels = ["cat", "not cat"];
  const counts = [items.filter((i) => i.label === 1).length, items.filter((i) => i.label === 0).length];

  return (
    <svg
      viewBox={`0 0 ${width} ${L.height}`}
      className={`w-full cursor-ew-resize touch-pan-y select-none rounded-lg bg-inset text-foreground ${className}`}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
        fromEvent(e);
      }}
      onPointerMove={(e) => drag && fromEvent(e)}
      onPointerUp={() => setDrag(false)}
      onPointerCancel={() => setDrag(false)}
      role="img"
      aria-label={`Strip plot of ${items.length} images by model score, cats in the top row and other animals in the bottom row, with the threshold at ${f2(t)}`}
    >
      <rect x={tx} y={TOP - 8} width={Math.max(0, width - RIGHT - tx)} height={L.axisY - TOP + 8} fill={ACCENT} fillOpacity={0.1} />
      <text x={tx - 8} y={16} textAnchor="end" fontSize={12} fill="currentColor" fillOpacity={0.7}>
        ← predicted: not cat
      </text>
      <text x={tx + 8} y={16} fontSize={12} fill="currentColor" fillOpacity={0.7}>
        predicted: cat →
      </text>

      {L.rows.map((row, r) => (
        <g key={row.label}>
          <rect x={4} y={L.y[r]} width={width - 8} height={L.h[r]} rx={8} fill="currentColor" fillOpacity={0.03} />
          <text x={10} y={L.y[r] + L.h[r] / 2 - 14} fontSize={11} fill="currentColor" fillOpacity={0.6}>
            actual:
          </text>
          <text x={10} y={L.y[r] + L.h[r] / 2 + 2} fontSize={13} fontWeight={700} fill="currentColor">
            {rowLabels[r]}
          </text>
          <text x={10} y={L.y[r] + L.h[r] / 2 + 18} fontSize={11} fill="currentColor" fillOpacity={0.6}>
            {counts[r]} images
          </text>
          {items
            .filter((i) => i.label === row.label)
            .map((it) => {
              const o = outcome(it, t);
              const dim = focus !== null && focus !== o;
              const cx = L.sx(it.score);
              const cy = L.y[r] + 7 + CHIP + (row.lane.get(it.id) ?? 0) * LANE;
              return (
                <g key={it.id} opacity={dim ? 0.15 : 1} style={{ transition: "opacity 200ms" }}>
                  <title>{`score ${f2(it.score)}, actually ${it.label ? "a cat" : "not a cat"}: ${NAME[o]}`}</title>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={CHIP}
                    fill={COLOR[o]}
                    fillOpacity={0.2}
                    stroke={COLOR[o]}
                    strokeWidth={focus === o ? 2.5 : 1.6}
                  />
                  <text x={cx} y={cy + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={11}>
                    {it.emoji}
                  </text>
                </g>
              );
            })}
        </g>
      ))}

      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
        <g key={v}>
          <line x1={L.sx(v)} x2={L.sx(v)} y1={L.axisY} y2={L.axisY + 5} stroke="currentColor" strokeOpacity={0.5} />
          <text x={L.sx(v)} y={L.axisY + 18} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.65}>
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      <line x1={LEFT} x2={width - RIGHT} y1={L.axisY} y2={L.axisY} stroke="currentColor" strokeOpacity={0.35} />
      <text x={10} y={L.axisY + 18} fontSize={11} fill="currentColor" fillOpacity={0.65}>
        score
      </text>

      <g data-threshold-handle>
        <line x1={tx} x2={tx} y1={24} y2={L.axisY} stroke={ACCENT} strokeWidth={2.5} />
        <rect x={tx - 26} y={22} width={52} height={16} rx={8} fill={ACCENT} />
        <text x={tx} y={30.5} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={700} fill="white">
          {`t = ${f2(t)}`}
        </text>
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- matrix and formulas */

function Cell({
  o,
  value,
  focus,
  setFocus,
  sub,
}: {
  o: Outcome;
  value: number;
  focus: Outcome | null;
  setFocus: (o: Outcome | null) => void;
  sub: string;
}) {
  return (
    <button
      onMouseEnter={() => setFocus(o)}
      onMouseLeave={() => setFocus(null)}
      onFocus={() => setFocus(o)}
      onBlur={() => setFocus(null)}
      data-cell={o}
      className="rounded-lg border-2 p-2 text-center transition"
      style={{
        borderColor: COLOR[o],
        background: `color-mix(in srgb, ${COLOR[o]} ${focus === o ? 30 : 14}%, transparent)`,
      }}
    >
      <div className="font-mono text-2xl font-bold">{value}</div>
      <div className={`text-xs font-semibold uppercase ${TEXT[o]}`}>{o}</div>
      <div className="text-[11px] leading-tight text-foreground/60">{sub}</div>
    </button>
  );
}

function MetricRow({ name, formula, value, color, note }: { name: string; formula: ReactNode; value: number; color: string; note?: string }) {
  return (
    <div className="py-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{name}</span>
        <span className="font-mono text-base font-bold text-accent-2">{f2(value)}</span>
      </div>
      <div className="font-mono text-xs text-foreground/65">
        {formula}
        {note && <span className="font-sans text-foreground/50"> {note}</span>}
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-soft">
        <div className="h-full rounded-full transition-all duration-300" style={{ width: `${value * 100}%`, background: color }} />
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- curves */

const CW = 340;
const CH = 292;
const PL = 46;
const PT = 30;
const PW = 280;
const PH = 214;
const cx = (v: number) => PL + v * PW;
const cy = (v: number) => PT + PH - v * PH;

function Curve({
  title,
  xLabel,
  yLabel,
  points,
  area,
  current,
  reference,
  referenceLabel,
  step,
}: {
  title: string;
  xLabel: string;
  yLabel: string;
  points: { x: number; y: number }[];
  area: string;
  current: { x: number; y: number } | null;
  reference: { x1: number; y1: number; x2: number; y2: number };
  referenceLabel: string;
  step: boolean;
}) {
  // PR: precision is a step function of recall; ROC: straight segments between points.
  let fill = "";
  if (step) {
    let prev = 0;
    fill = `M${cx(0)},${cy(0)}`;
    for (const p of points) {
      fill += ` L${cx(prev)},${cy(p.y)} L${cx(p.x)},${cy(p.y)}`;
      prev = p.x;
    }
    fill += ` L${cx(prev)},${cy(0)} Z`;
  } else fill = `M${cx(0)},${cy(0)} ${points.map((p) => `L${cx(p.x)},${cy(p.y)}`).join(" ")} L${cx(1)},${cy(0)} Z`;
  const line = (step ? [{ x: 0, y: points[0]?.y ?? 0 }, ...points] : points).map((p) => `${cx(p.x)},${cy(p.y)}`).join(" ");

  return (
    <div className="rounded-lg bg-inset p-2">
      <svg viewBox={`0 0 ${CW} ${CH}`} className="w-full text-foreground" role="img" aria-label={`${title}. ${area}`}>
        <text x={PL} y={16} fontSize={13} fontWeight={600} fill="currentColor">
          {title}
        </text>
        <text x={PL + PW} y={16} textAnchor="end" fontSize={13} fontWeight={700} fill={ACCENT}>
          {area}
        </text>
        <rect x={PL} y={PT} width={PW} height={PH} fill="none" stroke="currentColor" strokeOpacity={0.3} />
        {[0, 0.5, 1].map((v) => (
          <g key={v} fill="currentColor" fillOpacity={0.6} fontSize={11}>
            <text x={cx(v)} y={PT + PH + 15} textAnchor="middle">
              {v}
            </text>
            <text x={PL - 6} y={cy(v) + 4} textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        <text x={PL + PW / 2} y={CH - 8} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.8}>
          {xLabel}
        </text>
        <text x={14} y={PT + PH / 2} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.8} transform={`rotate(-90 14 ${PT + PH / 2})`}>
          {yLabel}
        </text>
        <path d={fill} fill={ACCENT} fillOpacity={0.16} />
        <line
          x1={cx(reference.x1)}
          y1={cy(reference.y1)}
          x2={cx(reference.x2)}
          y2={cy(reference.y2)}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="4 4"
        />
        <text
          x={cx(reference.x2) - 3}
          y={cy(reference.y2) + (reference.y2 > 0.85 ? 13 : -5)}
          textAnchor="end"
          fontSize={10}
          fill="currentColor"
          fillOpacity={0.6}
        >
          {referenceLabel}
        </text>
        <polyline points={line} fill="none" stroke={ACCENT} strokeWidth={2} strokeLinejoin="round" />
        {current && (
          <g>
            <circle cx={cx(current.x)} cy={cy(current.y)} r={6} fill="#f472b6" stroke="white" strokeWidth={1.5} />
          </g>
        )}
      </svg>
    </div>
  );
}

/* ---------------------------------------------------------------- demo */

export function ConfusionMatrixDemo() {
  const [balance, setBalance] = useState("balanced");
  const [model, setModel] = useState("better");
  const [t, setT] = useState(0.55);
  const [focus, setFocus] = useState<Outcome | null>(null);

  const rare = balance === "rare";
  const items = useMemo(() => makeDataset(rare, model === "better"), [rare, model]);
  const curve = useMemo(() => curves(items), [items]);
  const c = countAt(items, t);
  const m = metrics(c);
  const n = items.length;
  const nPos = c.tp + c.fn;
  const flagged = c.tp + c.fp;

  let message: string;
  if (flagged === 0)
    message = `The model says "no cat" for every image. Accuracy is still ${pct(m.accuracy)}, but recall is 0: it finds none of the ${nPos} cats.`;
  else if (c.fp === 0 && c.fn === 0) message = "Every image is on the right side of the threshold: precision and recall are both 1.";
  else if (rare && m.accuracy >= 0.85 && m.recall < 0.75)
    message = `Accuracy looks great (${pct(m.accuracy)}) because ${n - nPos} of the ${n} images are not cats. Recall shows that ${c.fn} of the ${nPos} cats are missed.`;
  else if (m.precision < 0.6)
    message = `Precision is low: ${c.fp} of the ${flagged} flagged images are not cats. Move the threshold right to flag fewer images.`;
  else if (m.recall < 0.6)
    message = `Recall is low: ${c.fn} of the ${nPos} cats score below the threshold. Move it left to find more of them.`;
  else message = "Move the threshold right: fewer images are flagged, so precision usually rises and recall falls.";

  return (
    <DemoFrame
      title="Threshold, confusion matrix and metrics"
      subtitle={`${n} test images, each with the model's score for "this is a cat". Images with a score at or above the threshold t are predicted "cat". Drag the threshold.`}
    >
      <div data-demo="confusion-matrix" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Toggle
            options={[
              ["balanced", "20 cats of 40"],
              ["rare", "Rare positives: 4 of 40"],
            ]}
            value={balance}
            onChange={setBalance}
          />
          <Toggle
            options={[
              ["better", "Better model"],
              ["weaker", "Weaker model"],
            ]}
            value={model}
            onChange={setModel}
          />
          <Button onClick={() => setT(1)}>Always say no</Button>
          <Button onClick={() => setT(0.5)}>t = 0.5</Button>
        </div>

        <StripPlot items={items} t={t} setT={setT} focus={focus} width={720} className="hidden sm:block" />
        <StripPlot items={items} t={t} setT={setT} focus={focus} width={420} className="sm:hidden" />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/65">
          {(["tp", "fp", "fn", "tn"] as Outcome[]).map((o) => (
            <span key={o} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-3 rounded-full border-2" style={{ borderColor: COLOR[o], background: `${COLOR[o]}33` }} />
              {NAME[o]}
            </span>
          ))}
          <span>Hover a cell of the matrix to find its images.</span>
        </div>

        <Slider label="Threshold t" value={t} min={0} max={1} step={0.01} onChange={(v) => setT(r2(v))} />

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-sm">
              <div />
              <div className="text-center text-xs font-medium text-foreground/70">predicted: cat</div>
              <div className="text-center text-xs font-medium text-foreground/70">predicted: not cat</div>
              <div className="self-center text-right text-xs font-medium text-foreground/70">
                actual:
                <br />
                cat
              </div>
              <Cell o="tp" value={c.tp} focus={focus} setFocus={setFocus} sub="cat, found" />
              <Cell o="fn" value={c.fn} focus={focus} setFocus={setFocus} sub="cat, missed" />
              <div className="self-center text-right text-xs font-medium text-foreground/70">
                actual:
                <br />
                not cat
              </div>
              <Cell o="fp" value={c.fp} focus={focus} setFocus={setFocus} sub="false alarm" />
              <Cell o="tn" value={c.tn} focus={focus} setFocus={setFocus} sub="correctly ignored" />
            </div>
            <div className="mt-3 rounded-lg bg-inset px-3 py-2 text-sm text-foreground/80" data-message>
              {message}
            </div>
          </div>

          <div className="rounded-lg bg-inset px-3 py-1">
            <MetricRow
              name="Accuracy"
              formula={`(TP + TN) / all = (${c.tp} + ${c.tn}) / ${n}`}
              value={m.accuracy}
              color="currentColor"
            />
            <MetricRow
              name="Precision"
              formula={`TP / (TP + FP) = ${c.tp} / (${c.tp} + ${c.fp})`}
              value={m.precision}
              color={COLOR.fp}
              note={flagged === 0 ? "is 0 / 0, counted as 0" : undefined}
            />
            <MetricRow
              name="Recall (sensitivity)"
              formula={`TP / (TP + FN) = ${c.tp} / (${c.tp} + ${c.fn})`}
              value={m.recall}
              color={COLOR.fn}
            />
            <MetricRow
              name="Specificity"
              formula={`TN / (TN + FP) = ${c.tn} / (${c.tn} + ${c.fp})`}
              value={m.specificity}
              color={COLOR.tn}
            />
            <MetricRow
              name="F1"
              formula={`2PR / (P + R) = 2 · ${f2(m.precision)} · ${f2(m.recall)} / (${f2(m.precision)} + ${f2(m.recall)})`}
              value={m.f1}
              color={COLOR.tp}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Curve
            title="Precision-recall curve"
            xLabel="recall"
            yLabel="precision"
            points={curve.pr}
            area={`AP = ${f2(curve.ap)}`}
            current={flagged > 0 ? { x: m.recall, y: m.precision } : null}
            reference={{ x1: 0, y1: nPos / n, x2: 1, y2: nPos / n }}
            referenceLabel={`random guess: ${f2(nPos / n)}`}
            step
          />
          <Curve
            title="ROC curve"
            xLabel="false-positive rate (1 − specificity)"
            yLabel="recall (true-positive rate)"
            points={curve.roc}
            area={`AUC = ${f2(curve.auc)}`}
            current={{ x: m.fpr, y: m.recall }}
            reference={{ x1: 0, y1: 0, x2: 1, y2: 1 }}
            referenceLabel="random guess"
            step={false}
          />
        </div>
        <p className="text-xs text-foreground/55">
          The pink dot is the current threshold. Each curve joins the points of every possible threshold. The shaded areas are the
          average precision (AP) and the area under the ROC curve (AUC).
        </p>
      </div>
    </DemoFrame>
  );
}
