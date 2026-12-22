"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The 10 test images of lesson 15, sorted by the model's cat score.
const ITEMS = [
  { name: "cat", cat: true, score: 0.95 },
  { name: "cat", cat: true, score: 0.85 },
  { name: "dog", cat: false, score: 0.7 },
  { name: "cat", cat: true, score: 0.6 },
  { name: "fox", cat: false, score: 0.45 },
  { name: "cat", cat: true, score: 0.35 },
  { name: "dog", cat: false, score: 0.3 },
  { name: "rabbit", cat: false, score: 0.2 },
  { name: "dog", cat: false, score: 0.15 },
  { name: "fox", cat: false, score: 0.05 },
];
const POS = ITEMS.filter((it) => it.cat).length;

// Step k flags the k images with the highest scores: the threshold sits at the k-th score.
const STATES = Array.from({ length: ITEMS.length + 1 }, (_, k) => {
  const flagged = ITEMS.slice(0, k);
  const tp = flagged.filter((it) => it.cat).length;
  const fp = k - tp;
  const fn = POS - tp;
  const tn = ITEMS.length - k - fn;
  const precision = k ? tp / k : null;
  const recall = tp / POS;
  const f1 = precision !== null && precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  return { k, tp, fp, fn, tn, precision, recall, f1 };
});
const BEST = STATES.reduce((b, st) => (st.f1 > b.f1 ? st : b));

const f2 = (v: number) => v.toFixed(2);

const steps: AnimStep[] = STATES.map((st) => {
  if (st.k === 0) return { label: `The threshold is above every score, so no image is flagged: TP 0, FN ${POS}. Recall is 0.`, ms: 2200 };
  const it = ITEMS[st.k - 1];
  const what = it.cat ? `a cat is found` : `the ${it.name} is a false alarm`;
  const best = st === BEST ? `, the highest F1` : "";
  return {
    label: (
      <>
        t = {f2(it.score)}: {what}. Precision {st.tp}/{st.k} = {f2(st.precision!)}, recall {st.tp}/{POS} = {f2(st.recall)}, F1 {f2(st.f1)}
        {best}.
      </>
    ),
    ms: st === BEST ? 2800 : 1700,
  };
});

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const COLOR = { tp: GREEN, fp: PINK, fn: AMBER, tn: "currentColor" };

const RH = 22;
const LY = 40;

/** The ranked list with the threshold line, 170 × 270. */
function List({ s }: { s: number }) {
  return (
    <g fontSize={13} fill="currentColor">
      <text x={0} y={14} fontWeight={600}>
        Images, by score
      </text>
      {ITEMS.map((it, i) => {
        const flagged = i < s;
        const kind = it.cat ? (flagged ? "tp" : "fn") : flagged ? "fp" : "tn";
        const y = LY + i * RH;
        return (
          <g key={i}>
            <rect x={0} y={y - 15} width={146} height={RH - 3} rx={4} fill={COLOR[kind]} fillOpacity={kind === "tn" ? 0.05 : 0.2} />
            <text x={8} y={y} fontWeight={it.cat ? 700 : 400}>
              {it.name}
            </text>
            <text x={86} y={y} textAnchor="end" opacity={0.85}>
              {f2(it.score)}
            </text>
            <text x={140} y={y} textAnchor="end" fontSize={13} fontWeight={600}>
              {kind.toUpperCase()}
            </text>
          </g>
        );
      })}
      <g style={{ transform: `translate(0px, ${s * RH}px)` }}>
        <line x1={-4} x2={150} y1={LY - 17} y2={LY - 17} stroke={VIOLET} strokeWidth={3} />
        <text x={153} y={LY - 12} fontSize={13} fontWeight={700} fill={VIOLET}>
          t
        </text>
      </g>
      <text x={0} y={LY + ITEMS.length * RH + 6} fontSize={13} opacity={0.7}>
        Above the line: &quot;cat&quot;
      </text>
    </g>
  );
}

/** The confusion matrix and the metrics, 176 × 250. */
function Matrix({ s }: { s: number }) {
  const st = STATES[s];
  const cells = [
    { k: "TP", v: st.tp, c: GREEN, x: 0, y: 0 },
    { k: "FN", v: st.fn, c: AMBER, x: 1, y: 0 },
    { k: "FP", v: st.fp, c: PINK, x: 0, y: 1 },
    { k: "TN", v: st.tn, c: "currentColor", x: 1, y: 1 },
  ];
  const W = 84;
  return (
    <g fill="currentColor">
      <g fontSize={13} opacity={0.75} textAnchor="middle">
        <text x={W} y={14} fontWeight={600}>
          predicted
        </text>
        <text x={W / 2 + 4} y={30}>
          cat
        </text>
        <text x={W * 1.5 + 4} y={30}>
          not cat
        </text>
      </g>
      {cells.map((c) => (
        <g key={c.k}>
          <rect x={4 + c.x * W} y={38 + c.y * 64} width={W - 4} height={60} rx={8} fill={c.c} fillOpacity={c.k === "TN" ? 0.06 : 0.2} stroke={c.c} strokeOpacity={c.k === "TN" ? 0.3 : 1} />
          <text x={4 + c.x * W + (W - 4) / 2} y={38 + c.y * 64 + 24} textAnchor="middle" fontSize={13} opacity={0.8}>
            {c.k}
          </text>
          <text x={4 + c.x * W + (W - 4) / 2} y={38 + c.y * 64 + 48} textAnchor="middle" fontSize={20} fontWeight={700}>
            {c.v}
          </text>
        </g>
      ))}
      <g fontSize={13}>
        <text x={4} y={192}>
          precision
          <tspan x={172} textAnchor="end" fontWeight={700}>
            {st.precision === null ? "none" : f2(st.precision)}
          </tspan>
        </text>
        <text x={4} y={214}>
          recall
          <tspan x={172} textAnchor="end" fontWeight={700}>
            {f2(st.recall)}
          </tspan>
        </text>
        <text x={4} y={236}>
          F1
          <tspan x={172} textAnchor="end" fontWeight={700}>
            {f2(st.f1)}
          </tspan>
        </text>
      </g>
    </g>
  );
}

const PW = 170;
const PH = 170;
const px = (v: number) => 40 + v * PW;
const py = (v: number) => 24 + PH - v * PH;

/** The precision-recall plot, 220 × 240. */
function Plot({ s }: { s: number }) {
  const pts = STATES.filter((st) => st.precision !== null);
  return (
    <g fill="currentColor" fontSize={13}>
      <text x={px(0)} y={12} fontSize={13} fontWeight={600}>
        Precision-recall curve
      </text>
      {[0, 0.5, 1].map((v) => (
        <g key={v}>
          <line x1={px(0)} x2={px(1)} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={0.1} />
          <line x1={px(v)} x2={px(v)} y1={py(0)} y2={py(1)} stroke="currentColor" strokeOpacity={0.1} />
          <text x={px(0) - 6} y={py(v) + 4} textAnchor="end" opacity={0.7}>
            {v}
          </text>
          <text x={px(v)} y={py(0) + 16} textAnchor="middle" opacity={v === 0 ? 0 : 0.7}>
            {v}
          </text>
        </g>
      ))}
      <rect x={px(0)} y={py(1)} width={PW} height={PH} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <text x={px(0.5)} y={py(0) + 32} textAnchor="middle" fontSize={13}>
        recall
      </text>
      <text x={7} y={py(0.5)} textAnchor="middle" fontSize={13} transform={`rotate(-90 7 ${py(0.5)})`} style={{ transformBox: "view-box" }}>
        precision
      </text>
      {pts.slice(1).map((st, i) => (
        <line key={st.k} x1={px(pts[i].recall)} y1={py(pts[i].precision!)} x2={px(st.recall)} y2={py(st.precision!)} stroke={VIOLET} strokeWidth={2} opacity={st.k <= s ? 0.8 : 0} />
      ))}
      {pts.map((st) => (
        <circle
          key={st.k}
          cx={px(st.recall)}
          cy={py(st.precision!)}
          r={st.k === s ? 7 : 4.5}
          fill={ITEMS[st.k - 1].cat ? GREEN : PINK}
          stroke="currentColor"
          strokeWidth={st.k === s ? 1.5 : 0.8}
          opacity={st.k <= s ? 1 : 0}
        />
      ))}
    </g>
  );
}

/** A threshold sweeping down the 10 ranked images, with the confusion matrix and the PR curve following it. */
export function ThresholdSweepAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Moving the threshold down, one image at a time"
      steps={steps}
      ariaLabel={`Animation: the 10 test images are sorted by cat score. A violet threshold line moves down one image per step. Images above it are flagged as cat. The confusion matrix counts and precision, recall and F1 update, and each threshold adds a point to the precision-recall curve. F1 is highest, ${f2(BEST.f1)}, when the threshold is at ${f2(ITEMS[BEST.k - 1].score)}.`}
      caption="Each position of the threshold is one point on the PR curve. Green points come from a found cat, pink points from a false alarm."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 640 272" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <List s={s} />
            <g transform="translate(184 10)">
              <Matrix s={s} />
            </g>
            <g transform="translate(400 14)">
              <Plot s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 342 530" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <List s={s} />
            <g transform="translate(166 10)">
              <Matrix s={s} />
            </g>
            <g transform="translate(50 280)">
              <Plot s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
