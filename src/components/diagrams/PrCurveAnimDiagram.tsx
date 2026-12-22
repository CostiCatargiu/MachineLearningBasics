"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The worked example of lesson 20: 8 car predictions sorted by score, 5 real cars.
const PREDS = [
  { score: 0.95, tp: true, why: "IoU 0.86 with car A" },
  { score: 0.9, tp: true, why: "IoU 0.84 with car C" },
  { score: 0.8, tp: false, why: "a duplicate on car A" },
  { score: 0.7, tp: true, why: "IoU 0.63 with car D" },
  { score: 0.6, tp: false, why: "no car there" },
  { score: 0.5, tp: false, why: "IoU 0.38 with car B is too low" },
  { score: 0.4, tp: true, why: "IoU 0.57 with car E" },
  { score: 0.3, tp: false, why: "no car there" },
];
const N_GT = 5;
const ROWS = (() => {
  let tp = 0;
  return PREDS.map((p, i) => {
    tp += p.tp ? 1 : 0;
    return { ...p, rank: i + 1, nTp: tp, precision: tp / (i + 1), recall: tp / N_GT };
  });
})();
const ENV = ROWS.map((_, i) => Math.max(...ROWS.slice(i).map((r) => r.precision)));
const RECTS = ROWS.flatMap((r, i) => (r.tp ? [{ r0: i === 0 ? 0 : ROWS[i - 1].recall, r1: r.recall, p: ENV[i] }] : []));
const AP = RECTS.reduce((s, t) => s + (t.r1 - t.r0) * t.p, 0);
const R = ROWS.length;

const f3 = (v: number) => v.toFixed(3);
const f1 = (v: number) => v.toFixed(1);

const steps: AnimStep[] = [
  ...ROWS.map((r) => ({
    label: (
      <>
        Rank {r.rank}, score {r.score.toFixed(2)}: {r.why}, so <b className="text-foreground">{r.tp ? "TP" : "FP"}</b>. Precision {r.nTp}/{r.rank} ={" "}
        {f3(r.precision)}, recall {r.nTp}/{N_GT} = {f1(r.recall)}.
      </>
    ),
    ms: r.rank <= 3 ? 2400 : 1900,
  })),
  {
    label: `The envelope: at each recall, the highest precision at that recall or higher. At the four TPs it is ${RECTS.map((t) => (t.p === 1 ? "1" : f3(t.p))).join(", ")}.`,
    ms: 2800,
  },
  {
    label: (
      <>
        AP is the area under the envelope: {RECTS.length} rectangles of width 0.2, so AP = 0.2 × ({RECTS.map((t) => (t.p === 1 ? "1" : f3(t.p))).join(" + ")}) ={" "}
        <b className="text-foreground">{f3(AP)}</b>.
      </>
    ),
    ms: 3400,
  },
];

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";

const PW = 290;
const PH = 190;
const px = (v: number) => 50 + v * PW;
const py = (v: number) => 26 + PH - v * PH;

/** The plot. Its frame is 350 wide and 240 high. */
function Plot({ s }: { s: number }) {
  const shown = Math.min(s + 1, R);
  const env = s >= R;
  const area = s >= R + 1;
  let envPath = `M${px(0)},${py(RECTS[0].p)}`;
  RECTS.forEach((t, i) => {
    envPath += ` L${px(t.r1)},${py(t.p)}`;
    if (RECTS[i + 1]) envPath += ` L${px(t.r1)},${py(RECTS[i + 1].p)}`;
  });
  envPath += ` L${px(RECTS[RECTS.length - 1].r1)},${py(0)}`;
  return (
    <g fontSize={13} fill="currentColor">
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
        <g key={v}>
          <line x1={px(v)} x2={px(v)} y1={py(0)} y2={py(1)} stroke="currentColor" strokeOpacity={0.08} />
          <line x1={px(0)} x2={px(1)} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={0.08} />
          <text x={px(v)} y={py(0) + 18} textAnchor="middle" opacity={v === 0 ? 0 : 0.7}>
            {f1(v)}
          </text>
          <text x={px(0) - 8} y={py(v) + 4} textAnchor="end" opacity={0.7}>
            {f1(v)}
          </text>
        </g>
      ))}
      <rect x={px(0)} y={py(1)} width={PW} height={PH} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      <text x={px(0.5)} y={py(0) + 36} textAnchor="middle" fontSize={14}>
        recall
      </text>
      <text x={15} y={py(0.5)} textAnchor="middle" fontSize={14} transform={`rotate(-90 15 ${py(0.5)})`} style={{ transformBox: "view-box" }}>
        precision
      </text>

      {RECTS.map((t) => (
        <rect key={t.r1} x={px(t.r0)} y={py(t.p)} width={px(t.r1) - px(t.r0)} height={py(0) - py(t.p)} fill={VIOLET} opacity={area ? 0.3 : 0} />
      ))}
      <path d={envPath} fill="none" stroke={AMBER} strokeWidth={3.5} strokeLinejoin="round" opacity={env ? 1 : 0} />
      {ROWS.slice(1).map((r, i) => (
        <line
          key={r.rank}
          x1={px(ROWS[i].recall)}
          y1={py(ROWS[i].precision)}
          x2={px(r.recall)}
          y2={py(r.precision)}
          stroke={PINK}
          strokeWidth={2}
          opacity={r.rank <= shown ? (env ? 0.55 : 1) : 0}
        />
      ))}
      {ROWS.map((r) => (
        <g key={r.rank} opacity={r.rank <= shown ? 1 : 0}>
          <circle cx={px(r.recall)} cy={py(r.precision)} r={r.rank === shown && !env ? 8 : 5.5} fill={r.tp ? GREEN : PINK} stroke="currentColor" strokeWidth={1} />
          <text x={px(r.recall) + (r.tp ? -9 : 9)} y={py(r.precision) + (r.tp ? -9 : 17)} textAnchor={r.tp ? "end" : "start"} fontSize={13} opacity={0.85}>
            {r.rank}
          </text>
        </g>
      ))}
      <g opacity={area ? 1 : 0}>
        <rect x={px(0.5) - 62} y={py(0.3) - 18} width={124} height={26} rx={6} fill={VIOLET} fillOpacity={0.25} stroke={VIOLET} />
        <text x={px(0.5)} y={py(0.3)} textAnchor="middle" fontSize={15} fontWeight={700}>
          {`AP = ${f3(AP)}`}
        </text>
      </g>
    </g>
  );
}

const COLS = [10, 86, 100, 222, 292];

/** The ranking table. It is 320 wide and 236 high. */
function Table({ s }: { s: number }) {
  const shown = Math.min(s + 1, R);
  return (
    <g fontSize={13} fill="currentColor">
      <g fontWeight={600} opacity={0.75}>
        <text x={COLS[0]} y={14}>
          Rank
        </text>
        <text x={COLS[1]} y={14} textAnchor="end">
          Score
        </text>
        <text x={COLS[2]} y={14}>
          Result
        </text>
        <text x={COLS[3]} y={14} textAnchor="end">
          Precision
        </text>
        <text x={COLS[4]} y={14} textAnchor="end">
          Recall
        </text>
      </g>
      {ROWS.map((r, i) => {
        const y = 40 + i * 25;
        const on = r.rank <= shown;
        const now = r.rank === shown && s < R;
        return (
          <g key={r.rank} opacity={on ? 1 : 0.35}>
            <rect x={0} y={y - 17} width={300} height={22} rx={5} fill={r.tp ? GREEN : PINK} fillOpacity={now ? 0.3 : on ? 0.08 : 0} />
            <text x={COLS[0] + 6} y={y}>
              {r.rank}
            </text>
            <text x={COLS[1]} y={y} textAnchor="end">
              {r.score.toFixed(2)}
            </text>
            <text x={COLS[2]} y={y} fontWeight={700} opacity={on ? 1 : 0}>
              {r.tp ? "TP" : "FP"}
            </text>
            <text x={COLS[3]} y={y} textAnchor="end" opacity={on ? 1 : 0}>
              {f3(r.precision)}
            </text>
            <text x={COLS[4]} y={y} textAnchor="end" opacity={on ? 1 : 0}>
              {f1(r.recall)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** The precision-recall curve of the worked example, built rank by rank, then the envelope and the AP area. */
export function PrCurveAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Building the precision-recall curve, rank by rank"
      steps={steps}
      ariaLabel={`Animation: the 8 car predictions of the worked example are judged in score order. After each one, precision and recall are computed and a point is added to the precision-recall plot, which zigzags down. Then the envelope is drawn as a staircase at precision 1, 1, 0.75 and 0.571, and the area under it is shaded: AP = ${f3(AP)}.`}
      caption="Green points are true positives, pink points false positives. Recall only moves right at a TP; precision drops at every FP."
    >
      {(s) => (
        <div>
          <svg viewBox="0 0 686 256" className="mx-auto hidden h-auto w-full max-w-4xl sm:block">
            <g transform="translate(0 8)">
              <Table s={s} />
            </g>
            <g transform="translate(330 0)">
              <Plot s={s} />
            </g>
          </svg>
          <svg viewBox="0 0 350 500" className="mx-auto block h-auto w-full max-w-sm sm:hidden">
            <Plot s={s} />
            <g transform="translate(25 266)">
              <Table s={s} />
            </g>
          </svg>
        </div>
      )}
    </AnimatedDiagram>
  );
}
