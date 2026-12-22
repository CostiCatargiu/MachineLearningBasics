"use client";

import { useMemo, useState } from "react";
import { DemoFrame, Slider, Button } from "./ui";
import { Scene, SCENE_H, SCENE_W } from "./detection/Scene";
import { boxH, boxW } from "./detection/geometry";
import { type MatchRow, COCO_THRESHOLDS, ap11Point, apAllPoint, matchDetections } from "./metrics/ap";
import { type ClassName, CLASSES, DETECTIONS, GROUND_TRUTH, SCENE_OBJECTS } from "./metrics/apScenes";

const PINK = "#f472b6";
const CYAN = "#22d3ee";
const GREEN = "#34d399";
const RED = "#f87171";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";

type Interp = "all" | "eleven";

const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const thrKey = (v: number) => Math.round(v * 100);

function computeAp(rows: MatchRow[], interp: Interp) {
  return interp === "all" ? apAllPoint(rows).ap : ap11Point(rows).ap;
}

function evaluate(cls: ClassName, thr: number) {
  const gts = GROUND_TRUTH.filter((g) => g.cls === cls);
  const dets = DETECTIONS.filter((d) => d.cls === cls);
  return { gts, ...matchDetections(dets, gts, thr) };
}

function reasonText(r: MatchRow, thr: number, cls: ClassName) {
  if (r.reason === "match") return `matches ${r.gt?.id}`;
  if (r.reason === "duplicate") return `duplicate: ${r.gt?.id} already matched`;
  if (r.reason === "low-iou") return `IoU too low (below ${f2(thr)})`;
  return `no ${cls} here`;
}

function Toggle<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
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

/* ---------------------------------------------------------------- images */

function ImageView({
  img,
  rows,
  shown,
  current,
  hover,
  gts,
  done,
}: {
  img: number;
  rows: MatchRow[];
  shown: number;
  current: MatchRow | null;
  hover: number | null;
  gts: { id: string; img: number; box: { x1: number; y1: number; x2: number; y2: number } }[];
  done: boolean;
}) {
  const matchedNow = new Set(rows.slice(0, shown).filter((r) => r.tp).map((r) => r.gt?.id));
  const mine = rows.filter((r) => r.det.img === img);
  const active = current && current.det.img === img ? current : null;
  return (
    <figure className="min-w-0">
      <svg
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        className="w-full rounded-lg bg-inset text-foreground"
        role="img"
        aria-label={`Image ${img} with ground-truth boxes and predicted boxes`}
      >
        <Scene objects={SCENE_OBJECTS[img]} opacity={0.75} />
        {gts
          .filter((g) => g.img === img)
          .map((g) => {
            const matched = matchedNow.has(g.id);
            const missed = done && !matched;
            const hot = active?.gt?.id === g.id;
            return (
              <g key={g.id}>
                <rect
                  x={g.box.x1}
                  y={g.box.y1}
                  width={boxW(g.box)}
                  height={boxH(g.box)}
                  fill={hot ? CYAN : "none"}
                  fillOpacity={0.15}
                  stroke={CYAN}
                  strokeWidth={hot ? 3.5 : 2}
                  strokeDasharray={matched ? undefined : "5 3"}
                />
                <rect x={g.box.x2 - (missed ? 64 : 24)} y={g.box.y2 - 14} width={missed ? 64 : 24} height={14} fill={CYAN} />
                <text x={g.box.x2 - 3} y={g.box.y2 - 3.5} textAnchor="end" fontSize={10.5} fontWeight={700} fill="#0b1020">
                  {missed ? `${g.id} missed` : matched ? `${g.id}✓` : g.id}
                </text>
              </g>
            );
          })}
        {mine.map((r) => {
          const b = r.det.box;
          const revealed = r.rank <= shown;
          const isCur = active?.rank === r.rank || hover === r.rank;
          const tag = revealed ? (r.tp ? GREEN : RED) : PINK;
          return (
            <g key={r.det.id} opacity={revealed || isCur ? 1 : 0.55}>
              <rect
                x={b.x1}
                y={b.y1}
                width={boxW(b)}
                height={boxH(b)}
                fill={isCur ? PINK : "none"}
                fillOpacity={0.18}
                stroke={PINK}
                strokeWidth={isCur ? 3.5 : 2}
                strokeDasharray={revealed ? undefined : "6 4"}
              />
              <rect x={b.x1} y={b.y1 - 14} width={revealed ? 46 : 22} height={14} fill={tag} />
              <text x={b.x1 + 3} y={b.y1 - 3.5} fontSize={10.5} fontWeight={700} fill="#0b1020">
                {revealed ? `#${r.rank} ${r.tp ? "TP" : "FP"}` : `#${r.rank}`}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-foreground/60">Image {img}</figcaption>
    </figure>
  );
}

/* ---------------------------------------------------------------- PR chart */

const W = 300;
const H = 250;
const PL = 40;
const PT = 14;
const PW = 244;
const PH = 196;
const px = (v: number) => PL + v * PW;
const py = (v: number) => PT + PH - v * PH;

function PrChart({ rows, interp }: { rows: MatchRow[]; interp: Interp }) {
  const all = apAllPoint(rows);
  const eleven = ap11Point(rows);
  const zig = rows.map((r) => `${px(r.recall)},${py(r.precision)}`).join(" ");
  // Envelope as a staircase: from recall 0, at each recall step hold the interpolated precision.
  let env = "";
  if (all.terms.length) {
    env = `M${px(0)},${py(all.terms[0].p)}`;
    all.terms.forEach((t, i) => {
      env += ` L${px(t.r1)},${py(t.p)}`;
      const np = all.terms[i + 1]?.p;
      if (np !== undefined) env += ` L${px(t.r1)},${py(np)}`;
    });
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full text-foreground" role="img" aria-label="Precision-recall curve of the revealed detections, with the interpolated envelope and the AP area">
      <rect x={PL} y={PT} width={PW} height={PH} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
        <g key={v}>
          <line x1={px(v)} x2={px(v)} y1={PT} y2={PT + PH} stroke="currentColor" strokeOpacity={0.07} />
          <line x1={PL} x2={PL + PW} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={0.07} />
          <text x={px(v)} y={PT + PH + 13} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={0.6}>
            {v.toFixed(1)}
          </text>
          <text x={PL - 5} y={py(v) + 3} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.6}>
            {v.toFixed(1)}
          </text>
        </g>
      ))}
      <text x={PL + PW / 2} y={H - 4} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.8}>
        recall
      </text>
      <text x={12} y={PT + PH / 2} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.8} transform={`rotate(-90 12 ${PT + PH / 2})`}>
        precision
      </text>

      {interp === "all"
        ? all.terms.map((t, i) => (
            <rect
              key={i}
              x={px(t.r0)}
              y={py(t.p)}
              width={px(t.r1) - px(t.r0)}
              height={py(0) - py(t.p)}
              fill={VIOLET}
              fillOpacity={0.22}
              stroke={VIOLET}
              strokeOpacity={0.35}
            />
          ))
        : eleven.samples.map((s) => (
            <g key={s.r}>
              <rect x={px(s.r) - 4} y={py(s.p)} width={8} height={py(0) - py(s.p)} fill={VIOLET} fillOpacity={0.35} />
              <circle cx={px(s.r)} cy={py(s.p)} r={3.5} fill={AMBER} stroke="currentColor" strokeWidth={0.8} />
            </g>
          ))}
      {rows.length > 0 && <polyline points={zig} fill="none" stroke={PINK} strokeWidth={1.5} strokeOpacity={0.8} />}
      {env && <path d={env} fill="none" stroke={AMBER} strokeWidth={2.5} />}
      {rows.map((r) => (
        <circle key={r.rank} cx={px(r.recall)} cy={py(r.precision)} r={4} fill={r.tp ? GREEN : RED} stroke="currentColor" strokeWidth={0.8} />
      ))}
      {rows.length > 0 && (
        <text
          x={px(rows[rows.length - 1].recall) + (rows[rows.length - 1].recall > 0.85 ? -8 : 8)}
          y={py(rows[rows.length - 1].precision) - 8}
          textAnchor={rows[rows.length - 1].recall > 0.85 ? "end" : "start"}
          fontSize={11}
          fontWeight={700}
          fill="currentColor"
        >
          {`#${rows[rows.length - 1].rank}`}
        </text>
      )}
    </svg>
  );
}

/* ---------------------------------------------------------------- COCO panel */

function CocoPanel({ cls, thr, setThr, interp }: { cls: ClassName; thr: number; setThr: (v: number) => void; interp: Interp }) {
  const table = useMemo(
    () =>
      CLASSES.map((c) => ({
        cls: c,
        aps: COCO_THRESHOLDS.map((t) => computeAp(evaluate(c, t).rows, interp)),
      })),
    [interp],
  );
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const sel = table.find((r) => r.cls === cls) ?? table[0];
  const selMean = mean(sel.aps);
  const BW = 420;
  const BH = 170;
  const bl = 36;
  const bt = 12;
  const bw = BW - bl - 8;
  const bh = 120;
  const slot = bw / COCO_THRESHOLDS.length;
  const by = (v: number) => bt + bh - v * bh;
  const mapAt = (k: number) => mean(table.map((r) => r.aps[k]));
  const k50 = 0;
  const k75 = 5;

  return (
    <div className="rounded-xl border border-border bg-panel/60 p-4" data-coco>
      <h5 className="mb-1 font-semibold">COCO mode: sweep the IoU threshold</h5>
      <p className="mb-3 text-sm text-foreground/70">
        AP of the class &quot;{cls}&quot; at each of COCO&apos;s 10 IoU thresholds. Their mean is AP@[.5:.95]. Click a bar to use that threshold
        above.
      </p>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <svg viewBox={`0 0 ${BW} ${BH}`} className="w-full text-foreground" role="img" aria-label={`Bar chart of AP at IoU thresholds 0.50 to 0.95 for ${cls}`}>
          {[0, 0.5, 1].map((v) => (
            <g key={v}>
              <line x1={bl} x2={bl + bw} y1={by(v)} y2={by(v)} stroke="currentColor" strokeOpacity={0.12} />
              <text x={bl - 5} y={by(v) + 3} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.6}>
                {v.toFixed(1)}
              </text>
            </g>
          ))}
          {sel.aps.map((ap, k) => {
            const t = COCO_THRESHOLDS[k];
            const on = thrKey(t) === thrKey(thr);
            const x = bl + k * slot + 5;
            return (
              <g key={t} onClick={() => setThr(t)} className="cursor-pointer" data-bar={t.toFixed(2)}>
                <rect x={bl + k * slot} y={bt} width={slot} height={bh + 30} fill="transparent" />
                <rect
                  x={x}
                  y={by(ap)}
                  width={slot - 10}
                  height={Math.max(0, by(0) - by(ap))}
                  fill={on ? PINK : VIOLET}
                  fillOpacity={on ? 0.75 : 0.5}
                  stroke={on ? PINK : VIOLET}
                />
                <text x={x + (slot - 10) / 2} y={by(ap) - 4} textAnchor="middle" fontSize={10} fill="currentColor">
                  {f2(ap)}
                </text>
                <text x={x + (slot - 10) / 2} y={bt + bh + 14} textAnchor="middle" fontSize={10} fill="currentColor" fillOpacity={on ? 1 : 0.65} fontWeight={on ? 700 : 400}>
                  {t.toFixed(2)}
                </text>
              </g>
            );
          })}
          <line x1={bl} x2={bl + bw} y1={by(selMean)} y2={by(selMean)} stroke={AMBER} strokeWidth={2} strokeDasharray="6 4" />
          <text x={bl + bw} y={by(selMean) - 4} textAnchor="end" fontSize={11} fontWeight={700} fill={AMBER}>
            {`mean = ${f3(selMean)}`}
          </text>
          <text x={bl + bw / 2} y={BH - 2} textAnchor="middle" fontSize={11} fill="currentColor" fillOpacity={0.8}>
            IoU threshold
          </text>
        </svg>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-foreground/60">
              <tr>
                <th className="py-1 pr-2 font-medium">Class</th>
                <th className="py-1 pr-2 font-medium">AP50</th>
                <th className="py-1 pr-2 font-medium">AP75</th>
                <th className="py-1 font-medium">AP@[.5:.95]</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {table.map((r) => (
                <tr key={r.cls} className={`border-t border-border ${r.cls === cls ? "bg-soft" : ""}`}>
                  <td className="py-1 pr-2 font-sans">{r.cls}</td>
                  <td className="py-1 pr-2">{f3(r.aps[k50])}</td>
                  <td className="py-1 pr-2">{f3(r.aps[k75])}</td>
                  <td className="py-1">{f3(mean(r.aps))}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-border font-bold text-accent-2" data-map>
                <td className="py-1 pr-2 font-sans">mean (mAP)</td>
                <td className="py-1 pr-2">{f3(mapAt(k50))}</td>
                <td className="py-1 pr-2">{f3(mapAt(k75))}</td>
                <td className="py-1">{f3(mean(table.map((r) => mean(r.aps))))}</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-xs text-foreground/55">
            mAP is the mean of the class APs. AP50 is AP at IoU 0.50 (the PASCAL VOC metric), AP75 at IoU 0.75. Uses{" "}
            {interp === "all" ? "all-point" : "11-point"} interpolation; the real COCO tool samples 101 recall points.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- demo */

export function ApCalculatorDemo() {
  const [cls, setCls] = useState<ClassName>("car");
  const [thr, setThrRaw] = useState(0.5);
  const [shown, setShown] = useState(0);
  const [interp, setInterp] = useState<Interp>("all");
  const [hover, setHover] = useState<number | null>(null);

  const setThr = (v: number) => setThrRaw(Math.round(v * 100) / 100);
  const { gts, rows } = useMemo(() => evaluate(cls, thr), [cls, thr]);
  const n = rows.length;
  const s = Math.min(shown, n);
  const done = s >= n;
  const visible = rows.slice(0, s);
  const current = s > 0 ? rows[s - 1] : null;
  const allPt = apAllPoint(visible);
  const elevenPt = ap11Point(visible);
  const apNow = interp === "all" ? allPt.ap : elevenPt.ap;
  const nGt = gts.length;
  const missed = done ? nGt - (rows[n - 1]?.cumTp ?? 0) : 0;

  let caption: string;
  if (!current)
    caption = `${n} predicted ${cls} boxes, sorted by score. ${nGt} real ${cls}s in the images (cyan). Press Step to judge the predictions one by one, highest score first.`;
  else {
    const r = current;
    const what =
      r.reason === "match"
        ? `It overlaps ${r.gt?.id} with IoU ${f2(r.bestIou)} ≥ ${f2(thr)}, and ${r.gt?.id} is still free: a true positive. ${r.gt?.id} is now taken.`
        : r.reason === "duplicate"
          ? `It overlaps ${r.gt?.id} enough, but ${r.gt?.id} was already matched by a higher score: a duplicate, so a false positive.`
          : r.reason === "low-iou"
            ? `Its best IoU is ${f2(r.bestIou)}, below the threshold ${f2(thr)}: a false positive.`
            : `It overlaps no real ${cls}: a false positive.`;
    caption = `#${r.rank}, image ${r.det.img}, score ${f2(r.det.score)}. ${what} So far ${r.cumTp} TP and ${r.cumFp} FP: precision ${r.cumTp}/${r.rank} = ${f2(r.precision)}, recall ${r.cumTp}/${nGt} = ${f2(r.recall)}.`;
    if (done && missed > 0) caption += ` ${missed} ${cls}${missed === 1 ? " was" : "s were"} never found: false negatives.`;
  }

  const apFormula =
    interp === "all"
      ? allPt.terms.length
        ? `AP = (1/${nGt}) × (${allPt.terms.map((t) => f2(t.p)).join(" + ")}) = ${f3(apNow)}`
        : "AP = 0 (no true positive yet)"
      : `AP = (${elevenPt.samples.map((x) => f2(x.p)).join(" + ")}) / 11 = ${f3(apNow)}`;

  return (
    <DemoFrame
      title="Average precision, step by step"
      subtitle="Cyan boxes are the real objects (ground truth), pink boxes are the detector's predictions. Judge the predictions in order of score, then read precision, recall and AP."
    >
      <div data-demo="ap-calculator" className="space-y-4">
        <div className="grid items-end gap-3 md:grid-cols-[auto_1fr_auto]">
          <div>
            <div className="mb-1 text-sm text-foreground/80">Class</div>
            <Toggle<ClassName>
              options={[
                ["car", "Car (6 objects)"],
                ["person", "Person (3 objects)"],
              ]}
              value={cls}
              onChange={(v) => {
                setCls(v);
                setShown(0);
                setHover(null);
              }}
            />
          </div>
          <Slider label="IoU threshold for a match" value={thr} min={0.5} max={0.95} step={0.05} onChange={setThr} />
          <div>
            <div className="mb-1 text-sm text-foreground/80">Interpolation</div>
            <Toggle<Interp>
              options={[
                ["all", "All-point"],
                ["eleven", "11-point"],
              ]}
              value={interp}
              onChange={setInterp}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((img) => (
            <ImageView key={img} img={img} rows={rows} shown={s} current={current} hover={hover} gts={gts} done={done} />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button primary onClick={() => setShown(Math.min(n, s + 1))} disabled={done}>
            Step
          </Button>
          <Button onClick={() => setShown(n)} disabled={done}>
            Show all
          </Button>
          <Button onClick={() => setShown(0)}>Reset</Button>
          <span className="text-sm text-foreground/60">
            {s} of {n} predictions judged
          </span>
        </div>
        <div className="min-h-[3.5rem] rounded-lg bg-inset px-3 py-2 text-sm text-foreground/85" data-caption>
          {caption}
        </div>

        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="min-w-0 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm" data-ap-table>
              <thead className="bg-soft text-left text-xs text-foreground/60">
                <tr>
                  <th className="px-2 py-1 font-medium">#</th>
                  <th className="px-2 py-1 font-medium">Img</th>
                  <th className="px-2 py-1 font-medium">Score</th>
                  <th className="px-2 py-1 font-medium">IoU</th>
                  <th className="px-2 py-1 font-medium">Result</th>
                  <th className="px-2 py-1 font-medium">TP</th>
                  <th className="px-2 py-1 font-medium">FP</th>
                  <th className="px-2 py-1 font-medium">Precision</th>
                  <th className="px-2 py-1 font-medium">Recall</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {rows.map((r) => {
                  const on = r.rank <= s;
                  const cur = current?.rank === r.rank;
                  return (
                    <tr
                      key={r.det.id}
                      data-row={r.rank}
                      onMouseEnter={() => setHover(r.rank)}
                      onMouseLeave={() => setHover(null)}
                      className={`border-t border-border ${cur ? "bg-accent/15" : hover === r.rank ? "bg-soft-strong" : ""} ${on ? "" : "text-foreground/40"}`}
                    >
                      <td className="px-2 py-0.5">{r.rank}</td>
                      <td className="px-2 py-0.5">{r.det.img}</td>
                      <td className="px-2 py-0.5">{f2(r.det.score)}</td>
                      <td className="px-2 py-0.5">{on ? f2(r.bestIou) : ""}</td>
                      <td className="px-2 py-0.5 font-sans text-xs whitespace-nowrap">
                        {on && (
                          <>
                            <span className={`font-bold ${r.tp ? "text-emerald-300" : "text-red-300"}`}>{r.tp ? "TP" : "FP"}</span>{" "}
                            <span className="text-foreground/65">{reasonText(r, thr, cls)}</span>
                          </>
                        )}
                      </td>
                      <td className="px-2 py-0.5">{on ? r.cumTp : ""}</td>
                      <td className="px-2 py-0.5">{on ? r.cumFp : ""}</td>
                      <td className="px-2 py-0.5">{on ? f2(r.precision) : ""}</td>
                      <td className="px-2 py-0.5">{on ? f2(r.recall) : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="min-w-0 rounded-lg bg-inset p-3">
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-sm font-semibold">Precision-recall curve</span>
              <span className="font-mono text-lg font-bold text-accent-2" data-ap-value>
                AP = {f3(apNow)}
              </span>
            </div>
            <PrChart rows={visible} interp={interp} />
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-foreground/65">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4" style={{ background: PINK }} /> raw precision
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-1 w-4" style={{ background: AMBER }} /> interpolated (envelope)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: VIOLET, opacity: 0.6 }} />
                {interp === "all" ? "area = AP" : "11 samples, mean = AP"}
              </span>
            </div>
            <div className="mt-2 font-mono text-xs break-words text-foreground/75" data-ap-formula>
              {apFormula}
            </div>
          </div>
        </div>

        <CocoPanel cls={cls} thr={thr} setThr={setThr} interp={interp} />
      </div>
    </DemoFrame>
  );
}
