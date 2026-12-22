import { DiagramFrame } from "../content/Layout";

// The worked example of lesson 20: 8 predictions sorted by score, 5 real objects.
const FLAGS = [1, 1, 0, 1, 0, 0, 1, 0];
const N_GT = 5;

const ROWS = (() => {
  let tp = 0;
  return FLAGS.map((f, i) => {
    tp += f;
    return { rank: i + 1, tp: f === 1, recall: tp / N_GT, precision: tp / (i + 1) };
  });
})();
const ENV = ROWS.map((_, i) => Math.max(...ROWS.slice(i).map((r) => r.precision)));
// One rectangle per step up in recall, with the interpolated precision as its height.
const STEPS = ROWS.flatMap((r, i) => (r.tp ? [{ r0: i === 0 ? 0 : ROWS[i - 1].recall, r1: r.recall, p: ENV[i] }] : []));
const AP_ALL = STEPS.reduce((s, t) => s + (t.r1 - t.r0) * t.p, 0);
const ELEVEN = Array.from({ length: 11 }, (_, k) => {
  const r = k / 10;
  return { r, p: ROWS.reduce((m, row) => (row.recall >= r ? Math.max(m, row.precision) : m), 0) };
});
const AP_11 = ELEVEN.reduce((s, x) => s + x.p, 0) / 11;

const L = 78;
const T = 24;
const PW = 440;
const PH = 300;
const px = (v: number) => L + v * PW;
const py = (v: number) => T + PH - v * PH;

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const CYAN = "#22d3ee";

export function ApCurveDiagram() {
  let env = `M${px(0)},${py(STEPS[0].p)}`;
  STEPS.forEach((s, i) => {
    env += ` L${px(s.r1)},${py(s.p)}`;
    if (STEPS[i + 1]) env += ` L${px(s.r1)},${py(STEPS[i + 1].p)}`;
  });
  env += ` L${px(STEPS[STEPS.length - 1].r1)},${py(0)}`;
  const zig = ROWS.map((r) => `${px(r.recall)},${py(r.precision)}`).join(" ");
  const lx = L + PW + 34;

  return (
    <DiagramFrame
      caption={`The precision-recall curve of 8 ranked predictions with 5 real objects. The envelope makes precision non-increasing; the shaded area under it is the all-point AP, ${AP_ALL.toFixed(3)}. The old 11-point method averages the envelope at the 11 recall values marked in cyan: ${AP_11.toFixed(3)}.`}
    >
      <svg
        viewBox="0 0 796 384"
        className="h-auto w-full min-w-[34rem]"
        role="img"
        aria-label={`A precision-recall plot. Pink zigzag: raw precision after each of 8 predictions. Amber staircase: the interpolated envelope, the highest precision at that recall or higher. Violet shaded area under the envelope: average precision ${AP_ALL.toFixed(3)}. Cyan dots at recall 0, 0.1, up to 1: the 11 samples of the 11-point method, whose mean is ${AP_11.toFixed(3)}.`}
      >
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (
          <g key={v}>
            <line x1={px(v)} x2={px(v)} y1={T} y2={T + PH} stroke="currentColor" strokeOpacity={0.08} />
            <line x1={L} x2={L + PW} y1={py(v)} y2={py(v)} stroke="currentColor" strokeOpacity={0.08} />
            <text x={px(v)} y={T + PH + 20} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.7}>
              {v.toFixed(1)}
            </text>
            <text x={L - 10} y={py(v) + 4} textAnchor="end" fill="currentColor" fontSize={13} opacity={0.7}>
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        <rect x={L} y={T} width={PW} height={PH} fill="none" stroke="currentColor" strokeOpacity={0.35} />
        <text x={L + PW / 2} y={T + PH + 44} textAnchor="middle" fill="currentColor" fontSize={15}>
          recall
        </text>
        <text x={24} y={T + PH / 2} textAnchor="middle" fill="currentColor" fontSize={15} transform={`rotate(-90 24 ${T + PH / 2})`}>
          precision
        </text>

        {STEPS.map((s) => (
          <rect key={s.r1} x={px(s.r0)} y={py(s.p)} width={px(s.r1) - px(s.r0)} height={py(0) - py(s.p)} fill={VIOLET} fillOpacity={0.22} />
        ))}
        {ELEVEN.map((e) => (
          <line key={e.r} x1={px(e.r)} x2={px(e.r)} y1={py(0)} y2={py(e.p)} stroke={CYAN} strokeOpacity={0.6} strokeDasharray="3 3" />
        ))}
        <polyline points={zig} fill="none" stroke={PINK} strokeWidth={2} />
        <path d={env} fill="none" stroke={AMBER} strokeWidth={3.5} strokeLinejoin="round" />
        {ROWS.map((r) => (
          <g key={r.rank}>
            <circle cx={px(r.recall)} cy={py(r.precision)} r={6} fill={r.tp ? GREEN : PINK} stroke="currentColor" strokeWidth={1} />
            <text
              x={px(r.recall) + (r.tp ? -9 : 9)}
              y={py(r.precision) + (r.tp ? -9 : 17)}
              textAnchor={r.tp ? "end" : "start"}
              fill="currentColor"
              fontSize={12}
              opacity={0.85}
            >
              {r.rank}
            </text>
          </g>
        ))}
        {ELEVEN.map((e) => (
          <circle key={e.r} cx={px(e.r)} cy={py(e.p)} r={4} fill={CYAN} stroke="currentColor" strokeWidth={0.8} />
        ))}

        <g fontSize={14} fill="currentColor">
          <line x1={lx} x2={lx + 28} y1={44} y2={44} stroke={PINK} strokeWidth={2} />
          <text x={lx + 38} y={49}>raw precision after each</text>
          <text x={lx + 38} y={67}>prediction (numbered by rank)</text>
          <circle cx={lx + 6} cy={92} r={6} fill={GREEN} stroke="currentColor" strokeWidth={1} />
          <circle cx={lx + 22} cy={92} r={6} fill={PINK} stroke="currentColor" strokeWidth={1} />
          <text x={lx + 38} y={97}>TP, FP</text>
          <line x1={lx} x2={lx + 28} y1={122} y2={122} stroke={AMBER} strokeWidth={3.5} />
          <text x={lx + 38} y={127}>envelope: highest precision</text>
          <text x={lx + 38} y={145}>at this recall or higher</text>
          <rect x={lx} y={164} width={28} height={16} fill={VIOLET} fillOpacity={0.3} />
          <text x={lx + 38} y={177}>area = all-point AP</text>
          <text x={lx + 38} y={197} fontWeight={700}>
            {`AP = ${AP_ALL.toFixed(3)}`}
          </text>
          <circle cx={lx + 14} cy={226} r={4.5} fill={CYAN} stroke="currentColor" strokeWidth={0.8} />
          <text x={lx + 38} y={231}>11 samples at recall 0, 0.1, ..., 1</text>
          <text x={lx + 38} y={249}>(PASCAL VOC 2007)</text>
          <text x={lx + 38} y={269} fontWeight={700}>
            {`11-point AP = ${AP_11.toFixed(3)}`}
          </text>
          <text x={lx} y={310} opacity={0.75}>
            Recall never reaches 1: one
          </text>
          <text x={lx} y={328} opacity={0.75}>
            object is never found, so the
          </text>
          <text x={lx} y={346} opacity={0.75}>
            area beyond recall 0.8 is 0.
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
