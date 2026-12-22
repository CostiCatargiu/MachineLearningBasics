"use client";

import { useId, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";

const CYAN = "#22d3ee";
const PINK = "#f472b6";
const GREEN = "#34d399";
const AMBER = "#fbbf24";

const W = 480;
const H = 300;
const ML = 46;
const MR = 14;
const MT = 14;
const MB = 40;
const PW = W - ML - MR;
const PH = H - MT - MB;
const LIN_MAX = 4;
const LOG_MIN = -5;
const LOG_MAX = 1;

const ce = (pt: number) => -Math.log(pt);
const fl = (pt: number, gamma: number, alphaT: number) => alphaT * (1 - pt) ** gamma * ce(pt);

function num(v: number) {
  if (v === 0) return "0";
  if (v >= 100) return Math.round(v).toLocaleString("en-US");
  if (v >= 1) return v.toFixed(2);
  if (v >= 0.001) return v.toFixed(4);
  if (v >= 0.0001) return v.toPrecision(2);
  return v.toExponential(1);
}

const pct = (v: number) => (v > 0 && v < 0.01 ? "under 1%" : v < 1 && v > 0.99 ? "over 99%" : `${Math.round(v * 100)}%`);

export function FocalLossDemo() {
  const [gamma, setGamma] = useState(2);
  const [alpha, setAlpha] = useState(0.25);
  const [easyPt, setEasyPt] = useState(0.9);
  const [hardPt, setHardPt] = useState(0.1);
  const [logScale, setLogScale] = useState(false);
  const [easyExp, setEasyExp] = useState(4);
  const [hardN, setHardN] = useState(50);

  const clipId = `fl-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const easyN = Math.round(10 ** easyExp / 100) * 100;
  const aObj = alpha;
  const aBg = 1 - alpha;

  const sx = (pt: number) => ML + pt * PW;
  const sy = (v: number) => {
    if (logScale) {
      const l = Math.max(Math.log10(Math.max(v, 1e-12)), LOG_MIN - 1);
      return MT + PH * (1 - (l - LOG_MIN) / (LOG_MAX - LOG_MIN));
    }
    return MT + PH * (1 - Math.min(v, LIN_MAX * 1.5) / LIN_MAX);
  };
  const path = (f: (pt: number) => number) =>
    Array.from({ length: 199 }, (_, i) => 0.005 + (i / 198) * 0.99)
      .map((pt, i) => `${i ? "L" : "M"}${sx(pt).toFixed(1)} ${sy(f(pt)).toFixed(1)}`)
      .join(" ");

  const ceE = ce(easyPt);
  const ceH = ce(hardPt);
  const flE = fl(easyPt, gamma, aBg);
  const flH = fl(hardPt, gamma, aObj);

  const ceEasyTot = easyN * ceE;
  const ceHardTot = hardN * ceH;
  const flEasyTot = easyN * flE;
  const flHardTot = hardN * flH;
  const ceShare = ceEasyTot / (ceEasyTot + ceHardTot);
  const flShare = flEasyTot / (flEasyTot + flHardTot);

  const yTicks = logScale ? [-5, -4, -3, -2, -1, 0, 1] : [0, 1, 2, 3, 4];

  const markers = [
    { pt: easyPt, ceV: ceE, flV: flE, label: "easy" },
    { pt: hardPt, ceV: ceH, flV: flH, label: "hard" },
  ];

  const bars = [
    { name: "Cross-entropy", easy: ceEasyTot, hard: ceHardTot, share: ceShare },
    { name: `Focal loss (γ = ${gamma.toFixed(1)}, α = ${alpha.toFixed(2)})`, easy: flEasyTot, hard: flHardTot, share: flShare },
  ];

  return (
    <DemoFrame
      title="Focal loss vs cross-entropy"
      subtitle="p_t is the probability the network gives to the correct answer. The focal loss multiplies cross-entropy by α_t (1 − p_t)^γ, which is tiny for examples the network already gets right."
    >
      <div data-demo="focal-loss" className="space-y-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg bg-inset text-foreground" role="img" aria-label="Loss against p_t for cross-entropy and focal loss, with an easy and a hard example marked">
              {yTicks.map((t) => {
                const y = logScale ? sy(10 ** t) : sy(t);
                return (
                  <g key={t}>
                    <line x1={ML} x2={W - MR} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.1} />
                    <text x={ML - 6} y={y + 4} textAnchor="end" fontSize={11} fill="currentColor" fillOpacity={0.6}>
                      {logScale ? (t === 0 ? "1" : t === 1 ? "10" : `1e${t}`) : t}
                    </text>
                  </g>
                );
              })}
              {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => (
                <g key={t}>
                  <line x1={sx(t)} x2={sx(t)} y1={MT} y2={MT + PH} stroke="currentColor" strokeOpacity={0.08} />
                  <text x={sx(t)} y={MT + PH + 15} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.6}>
                    {t}
                  </text>
                </g>
              ))}
              <text x={ML + PW / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.8}>
                p_t, the probability of the correct answer
              </text>
              <text x={12} y={MT + PH / 2} textAnchor="middle" fontSize={12} fill="currentColor" fillOpacity={0.8} transform={`rotate(-90 12 ${MT + PH / 2})`}>
                loss{logScale ? " (log scale)" : ""}
              </text>
              <line x1={ML} x2={ML} y1={MT} y2={MT + PH} stroke="currentColor" strokeOpacity={0.4} />
              <line x1={ML} x2={W - MR} y1={MT + PH} y2={MT + PH} stroke="currentColor" strokeOpacity={0.4} />

              <defs>
                <clipPath id={clipId}>
                  <rect x={ML} y={MT} width={PW} height={PH} />
                </clipPath>
              </defs>
              <g fill="none" strokeWidth={2.5} clipPath={`url(#${clipId})`}>
                <path d={path(ce)} stroke={CYAN} />
                <path d={path((p) => fl(p, gamma, aObj))} stroke={PINK} />
                <path d={path((p) => fl(p, gamma, aBg))} stroke={PINK} strokeDasharray="6 4" strokeOpacity={0.75} />
              </g>

              {markers.map((m) => (
                <g key={m.label}>
                  <line x1={sx(m.pt)} x2={sx(m.pt)} y1={MT} y2={MT + PH} stroke={m.label === "easy" ? GREEN : AMBER} strokeDasharray="3 3" strokeOpacity={0.8} />
                  <circle cx={sx(m.pt)} cy={Math.min(MT + PH, sy(m.ceV))} r={5} fill={CYAN} stroke="#0b1020" strokeWidth={1.2} />
                  <circle
                    cx={sx(m.pt)}
                    cy={Math.min(MT + PH, sy(m.flV))}
                    r={5}
                    fill={sy(m.flV) > MT + PH + 0.5 ? "none" : PINK}
                    stroke={sy(m.flV) > MT + PH + 0.5 ? PINK : "#0b1020"}
                    strokeWidth={sy(m.flV) > MT + PH + 0.5 ? 2 : 1.2}
                  />
                  <text
                    x={sx(m.pt) + (m.label === "easy" ? -6 : 6)}
                    y={MT + 12}
                    textAnchor={m.label === "easy" ? "end" : "start"}
                    fontSize={12}
                    fontWeight={600}
                    fill={m.label === "easy" ? GREEN : AMBER}
                  >
                    {m.label} ({m.pt.toFixed(2)})
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground/70">
              <span>
                <span style={{ color: CYAN }}>━</span> cross-entropy −ln p_t
              </span>
              <span>
                <span style={{ color: PINK }}>━</span> focal loss, object example (α_t = α)
              </span>
              <span>
                <span style={{ color: PINK }}>╍</span> focal loss, background example (α_t = 1 − α)
              </span>
              <label className="ml-auto flex items-center gap-1.5">
                <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} />
                log scale
              </label>
            </div>
          </div>

          <div className="min-w-0 space-y-3">
            <Slider label="γ (focusing)" value={gamma} min={0} max={5} step={0.1} onChange={setGamma} format={(v) => v.toFixed(1)} />
            <Slider label="α (weight of object examples)" value={alpha} min={0.05} max={0.95} step={0.05} onChange={setAlpha} />
            <Slider label={<span style={{ color: GREEN }}>Easy background example: p_t</span>} value={easyPt} min={0.6} max={0.99} step={0.01} onChange={setEasyPt} />
            <Slider label={<span style={{ color: AMBER }}>Hard object example: p_t</span>} value={hardPt} min={0.02} max={0.5} step={0.01} onChange={setHardPt} />
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => (setGamma(2), setAlpha(0.25))} primary={gamma === 2 && alpha === 0.25}>
                Paper: γ = 2, α = 0.25
              </Button>
              <Button onClick={() => (setGamma(0), setAlpha(0.5))} primary={gamma === 0 && alpha === 0.5}>
                γ = 0, α = 0.5
              </Button>
            </div>
            <div className="overflow-x-auto rounded-lg bg-inset p-3">
              <table className="w-full text-right font-mono text-xs">
                <thead className="text-foreground/55">
                  <tr>
                    <th className="text-left font-sans font-medium" />
                    <th className="px-1 font-sans font-medium" style={{ color: CYAN }}>
                      CE
                    </th>
                    <th className="pl-1 font-sans font-medium" style={{ color: PINK }}>
                      focal
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border">
                    <td className="py-1 text-left font-sans" style={{ color: GREEN }}>
                      easy, p_t {easyPt.toFixed(2)}
                    </td>
                    <td className="px-1">{num(ceE)}</td>
                    <td className="pl-1">{num(flE)}</td>
                  </tr>
                  <tr className="border-t border-border">
                    <td className="py-1 text-left font-sans" style={{ color: AMBER }}>
                      hard, p_t {hardPt.toFixed(2)}
                    </td>
                    <td className="px-1">{num(ceH)}</td>
                    <td className="pl-1">{num(flH)}</td>
                  </tr>
                  <tr className="border-t border-border">
                    <td className="py-1 text-left font-sans">hard ÷ easy</td>
                    <td className="px-1">{num(ceH / ceE)}×</td>
                    <td className="pl-1 font-bold text-accent-2">{flE > 0 ? `${num(flH / flE)}×` : "∞"}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-2 text-xs text-foreground/60">
                Focal factor for the easy example: (1 − {easyPt.toFixed(2)})^{gamma.toFixed(1)} = {num((1 - easyPt) ** gamma)}. For the hard one:
                (1 − {hardPt.toFixed(2)})^{gamma.toFixed(1)} = {num((1 - hardPt) ** gamma)}.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border p-4">
          <h5 className="mb-1 font-semibold">A whole batch: who contributes the loss?</h5>
          <p className="mb-3 text-sm text-foreground/70">
            One image gives a one-stage detector tens of thousands of candidate boxes. Almost all are easy background. Each easy example
            uses the green p_t above, each hard object example the amber one.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <Slider
              label={<span style={{ color: GREEN }}>Easy background examples</span>}
              value={easyExp}
              min={2}
              max={5}
              step={0.05}
              onChange={setEasyExp}
              format={() => easyN.toLocaleString("en-US")}
            />
            <Slider
              label={<span style={{ color: AMBER }}>Hard object examples</span>}
              value={hardN}
              min={5}
              max={500}
              step={5}
              onChange={(v) => setHardN(Math.round(v))}
              format={(v) => String(Math.round(v))}
            />
          </div>
          <div className="mt-4 space-y-4">
            {bars.map((b) => (
              <div key={b.name}>
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="font-medium">{b.name}</span>
                  <span className="font-mono text-xs text-foreground/70">total {num(b.easy + b.hard)}</span>
                </div>
                <div className="flex h-7 w-full overflow-hidden rounded-md bg-soft text-xs font-semibold text-[#0b1020]">
                  <div className="flex items-center justify-center overflow-hidden whitespace-nowrap transition-all" style={{ width: `${b.share * 100}%`, background: GREEN }}>
                    {b.share > 0.12 ? `easy ${pct(b.share)}` : ""}
                  </div>
                  <div className="flex items-center justify-center overflow-hidden whitespace-nowrap transition-all" style={{ width: `${(1 - b.share) * 100}%`, background: AMBER }}>
                    {1 - b.share > 0.12 ? `hard ${pct(1 - b.share)}` : ""}
                  </div>
                </div>
                <div className="mt-1 flex flex-wrap justify-between gap-x-3 font-mono text-xs text-foreground/65">
                  <span>
                    easy: {easyN.toLocaleString("en-US")} × {num(b.easy / easyN)} = {num(b.easy)}
                  </span>
                  <span>
                    hard: {hardN} × {num(b.hard / hardN)} = {num(b.hard)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-lg bg-inset px-3 py-2 text-sm" aria-live="polite">
            With cross-entropy, the easy background makes up <strong>{pct(ceShare)}</strong> of the loss, so the gradient mostly says
            &quot;background is background&quot;. With the focal loss it makes up <strong>{pct(flShare)}</strong>, and training focuses on
            the {hardN} hard examples.
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
