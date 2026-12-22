"use client";

import { useState } from "react";
import { DemoFrame } from "./ui";
import { COCO, FAMILIES, VOC, type CocoBar, type Family, type VocPoint } from "./choose/data";

const LOG_MIN = Math.log10(0.05);
const LOG_MAX = Math.log10(300);
const Y_MIN = 30;
const Y_MAX = 80;
const X_TICKS = [0.1, 1, 10, 30, 100];
const RCNN_FPS = VOC.find((p) => p.id === "rcnn")!.fps;

// Where each label sits relative to its point on the wide chart.
const LABEL: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {
  dpm: { dx: 10, dy: 4, anchor: "start" },
  rcnn: { dx: 10, dy: 4, anchor: "start" },
  fast: { dx: 10, dy: 4, anchor: "start" },
  "faster-vgg": { dx: -10, dy: -8, anchor: "end" },
  "faster-zf": { dx: 10, dy: 4, anchor: "start" },
  yolo: { dx: -10, dy: 4, anchor: "end" },
  "fast-yolo": { dx: -10, dy: 4, anchor: "end" },
  ssd300: { dx: -10, dy: 4, anchor: "end" },
  yolov2: { dx: -6, dy: -11, anchor: "end" },
};

const fmtFps = (f: number) => (f < 1 ? f.toFixed(2) : f.toFixed(0));
const fmtMs = (f: number) => {
  const ms = 1000 / f;
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)} s` : `${ms < 100 ? ms.toFixed(1) : ms.toFixed(0)} ms`;
};

function VocChart({ w, h, shown, sel, onSel, labels }: { w: number; h: number; shown: VocPoint[]; sel: string; onSel: (id: string) => void; labels: boolean }) {
  const L = 46;
  const R = 12;
  const T = 14;
  const B = 40;
  const px = (fps: number) => L + ((Math.log10(fps) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * (w - L - R);
  const py = (m: number) => T + (1 - (m - Y_MIN) / (Y_MAX - Y_MIN)) * (h - T - B);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label="Scatter plot of mAP on PASCAL VOC 2007 against frames per second on a log scale, with a real-time band from 30 FPS">
      <rect x={px(30)} y={T} width={w - R - px(30)} height={h - T - B} fill="#34d399" fillOpacity={0.12} />
      <text x={w - R - 4} y={h - B - 8} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.8}>
        real time: 30+ FPS
      </text>
      {[30, 40, 50, 60, 70, 80].map((m) => (
        <g key={m}>
          <line x1={L} x2={w - R} y1={py(m)} y2={py(m)} stroke="currentColor" strokeOpacity={0.1} />
          <text x={L - 6} y={py(m) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
            {m}
          </text>
        </g>
      ))}
      {X_TICKS.map((f) => (
        <g key={f}>
          <line x1={px(f)} x2={px(f)} y1={T} y2={h - B} stroke="currentColor" strokeOpacity={f === 30 ? 0.35 : 0.1} strokeDasharray={f === 30 ? "4 3" : undefined} />
          <text x={px(f)} y={h - B + 16} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
            {f}
          </text>
        </g>
      ))}
      <text x={(L + w - R) / 2} y={h - 6} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
        frames per second (log scale)
      </text>
      <text x={12} y={(T + h - B) / 2} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8} transform={`rotate(-90 12 ${(T + h - B) / 2})`}>
        mAP on VOC 2007 (%)
      </text>
      {shown.map((p) => {
        const x = px(p.fps);
        const y = py(p.map);
        const on = p.id === sel;
        const lb = LABEL[p.id];
        return (
          <g key={p.id} className="cursor-pointer" onClick={() => onSel(p.id)} onMouseEnter={() => onSel(p.id)} data-point={p.id}>
            <circle cx={x} cy={y} r={on ? 9 : 7} fill={FAMILIES[p.family].color} fillOpacity={on ? 0.9 : 0.6} stroke="currentColor" strokeWidth={on ? 2.5 : 1} />
            {(labels || on) && (
              <text x={x + lb.dx} y={y + lb.dy} textAnchor={lb.anchor} fontSize={12} fontWeight={on ? 700 : 500} fill="currentColor">
                {p.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function T4Chart({ sel, onSel }: { sel: string; onSel: (id: string) => void }) {
  const pts = COCO.filter((c) => c.t4ms !== undefined);
  const w = 360;
  const h = 220;
  const L = 40;
  const R = 14;
  const T = 12;
  const B = 36;
  const px = (ms: number) => L + (ms / 14) * (w - L - R);
  const py = (ap: number) => T + (1 - (ap - 35) / 25) * (h - T - B);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full max-w-md" role="img" aria-label="COCO AP against milliseconds per image on an NVIDIA T4 GPU for four models measured on the same GPU">
      {[35, 40, 45, 50, 55, 60].map((a) => (
        <g key={a}>
          <line x1={L} x2={w - R} y1={py(a)} y2={py(a)} stroke="currentColor" strokeOpacity={0.1} />
          <text x={L - 6} y={py(a) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
            {a}
          </text>
        </g>
      ))}
      {[0, 4, 8, 12].map((m) => (
        <text key={m} x={px(m)} y={h - B + 16} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.7}>
          {m}
        </text>
      ))}
      <text x={(L + w - R) / 2} y={h - 4} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.8}>
        ms per image on a T4 GPU
      </text>
      {pts.map((p) => {
        const on = p.id === sel;
        const x = px(p.t4ms!);
        const y = py(p.ap);
        const right = p.t4ms! < 6;
        return (
          <g key={p.id} className="cursor-pointer" onClick={() => onSel(p.id)} onMouseEnter={() => onSel(p.id)}>
            <circle cx={x} cy={y} r={on ? 8 : 6} fill={FAMILIES[p.family].color} fillOpacity={0.75} stroke="currentColor" strokeWidth={on ? 2.5 : 1} />
            <text x={right ? x + 10 : x - 10} y={p.id === "yolo26-n" ? y - 8 : p.id === "yolov12-n" ? y + 14 : y + 4} textAnchor={right ? "start" : "end"} fontSize={12} fill="currentColor" fontWeight={on ? 700 : 500}>
              {p.name}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Badge({ family }: { family: Family }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-xs">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FAMILIES[family].color }} />
      {FAMILIES[family].label}
    </span>
  );
}

export function SpeedAccuracyExplorer() {
  const [tab, setTab] = useState<"voc" | "coco">("voc");
  const [hidden, setHidden] = useState<Family[]>([]);
  const [sel, setSel] = useState("faster-vgg");
  const [cocoSel, setCocoSel] = useState("retinanet");
  const [order, setOrder] = useState<"ap" | "family">("ap");

  const shown = VOC.filter((p) => !hidden.includes(p.family));
  const p = VOC.find((v) => v.id === sel)!;
  const c = COCO.find((v) => v.id === cocoSel)!;
  const famOrder: Family[] = ["two", "one", "detr"];
  const bars: CocoBar[] = [...COCO].sort((a, b) => (order === "ap" ? b.ap - a.ap : famOrder.indexOf(a.family) - famOrder.indexOf(b.family) || b.ap - a.ap));
  const tabBtn = (id: "voc" | "coco", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${tab === id ? "bg-accent text-white" : "border border-border bg-soft text-foreground/85 hover:bg-soft-strong"}`}
    >
      {label}
    </button>
  );

  return (
    <DemoFrame
      title="Speed against accuracy, with published numbers"
      subtitle="Hover or tap a model to see its numbers, the setting and the source. The papers used different GPUs and training data, so read the chart as a trend, not a race."
    >
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Benchmark">
        {tabBtn("voc", "PASCAL VOC 2007: mAP and FPS")}
        {tabBtn("coco", "COCO: AP (not directly comparable)")}
      </div>

      {tab === "voc" ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <div className="hidden sm:block">
              <VocChart w={520} h={340} shown={shown} sel={sel} onSel={setSel} labels />
            </div>
            <div className="sm:hidden">
              <VocChart w={360} h={320} shown={shown} sel={sel} onSel={setSel} labels={false} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {(["classic", "two", "one"] as Family[]).map((f) => {
                const off = hidden.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={!off}
                    onClick={() => setHidden(off ? hidden.filter((x) => x !== f) : [...hidden, f])}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition ${off ? "border-border opacity-50" : "border-accent/50 bg-accent/10"}`}
                  >
                    <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FAMILIES[f].color }} />
                    {FAMILIES[f].label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {shown.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSel(v.id)}
                  className={`rounded-md border px-2 py-0.5 text-xs transition ${v.id === sel ? "border-accent bg-accent/20 font-semibold" : "border-border hover:bg-soft-strong"}`}
                >
                  {v.name}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-border bg-background/40 p-4" aria-live="polite" data-detail>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{p.name}</p>
                <Badge family={p.family} />
              </div>
              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-soft p-2">
                  <dt className="text-xs text-foreground/60">mAP</dt>
                  <dd className="font-mono text-lg">{p.map.toFixed(1)}%</dd>
                </div>
                <div className="rounded-lg bg-soft p-2">
                  <dt className="text-xs text-foreground/60">FPS</dt>
                  <dd className="font-mono text-lg" data-fps>
                    {fmtFps(p.fps)}
                  </dd>
                </div>
                <div className="rounded-lg bg-soft p-2">
                  <dt className="text-xs text-foreground/60">per image</dt>
                  <dd className="font-mono text-lg">{fmtMs(p.fps)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-sm text-foreground/80">{p.setting}</p>
              <p className="mt-2 text-sm text-foreground/80">
                {p.id === "rcnn" ? "The reference for the speed-ups below." : `${(p.fps / RCNN_FPS).toFixed(p.fps / RCNN_FPS < 10 ? 1 : 0)} times as many images per second as R-CNN.`}{" "}
                {p.fps >= 30 ? "Fast enough for a 30 FPS camera." : `A 30 FPS camera needs ${(30 / p.fps).toFixed(p.fps < 1 ? 0 : 1)} times this speed.`}
              </p>
              <p className="mt-2 text-xs text-foreground/60">Source: {p.source}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-foreground/85">
            Not directly comparable. Faster R-CNN, RetinaNet and YOLOv3 are measured on COCO test-dev with ResNet-101 or Darknet backbones; the others on val2017 at 640 × 640. COCO AP averages
            IoU 0.50 to 0.95 (lesson 20), so it is lower than VOC mAP for the same model.
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-foreground/70">Order:</span>
                {(["ap", "family"] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={order === o}
                    onClick={() => setOrder(o)}
                    className={`rounded-md border px-2 py-0.5 transition ${order === o ? "border-accent bg-accent/20" : "border-border hover:bg-soft-strong"}`}
                  >
                    {o === "ap" ? "by AP" : "by family"}
                  </button>
                ))}
              </div>
              <ul className="space-y-1" data-bars>
                {bars.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => setCocoSel(b.id)}
                      onMouseEnter={() => setCocoSel(b.id)}
                      className={`grid w-full grid-cols-[7.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded-md px-1 py-0.5 text-left text-xs sm:grid-cols-[10rem_minmax(0,1fr)_3.5rem] sm:text-sm ${b.id === cocoSel ? "bg-accent/15" : "hover:bg-soft"}`}
                    >
                      <span className="truncate">{b.name}</span>
                      <span className="relative h-3.5 rounded-sm bg-foreground/5">
                        <span
                          className="absolute inset-y-0 left-0 rounded-sm"
                          style={{ width: `${(b.ap / 60) * 100}%`, background: FAMILIES[b.family].color, opacity: b.split === "test-dev" ? 0.55 : 0.85 }}
                        />
                      </span>
                      <span className="text-right font-mono">{b.ap.toFixed(1)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["two", "one", "detr"] as Family[]).map((f) => (
                  <Badge key={f} family={f} />
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-background/40 p-4" aria-live="polite">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{c.name}</p>
                  <Badge family={c.family} />
                </div>
                <p className="font-mono text-lg">
                  {c.ap.toFixed(1)}% AP <span className="text-sm text-foreground/60">COCO {c.split}</span>
                </p>
                <p className="mt-2 text-sm text-foreground/80">{c.setting}</p>
              </div>
              <div className="rounded-xl border border-border p-3">
                <p className="mb-1 text-sm font-semibold">Same GPU, same split: four models timed on a T4</p>
                <T4Chart sel={cocoSel} onSel={setCocoSel} />
              </div>
            </div>
          </div>
        </div>
      )}
    </DemoFrame>
  );
}
