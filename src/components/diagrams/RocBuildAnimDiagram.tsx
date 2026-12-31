"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The 10 test images of lesson 15, sorted by cat score.
const ITEMS = [
  { name: "cat", score: 0.95, cat: true },
  { name: "cat", score: 0.85, cat: true },
  { name: "dog", score: 0.7, cat: false },
  { name: "cat", score: 0.6, cat: true },
  { name: "fox", score: 0.45, cat: false },
  { name: "cat", score: 0.35, cat: true },
  { name: "dog", score: 0.3, cat: false },
  { name: "rabbit", score: 0.2, cat: false },
  { name: "dog", score: 0.15, cat: false },
  { name: "fox", score: 0.05, cat: false },
];
const P = ITEMS.filter((d) => d.cat).length;
const N = ITEMS.length - P;

// Point after flagging the first k images, and the pairs won by each non-cat.
const points = Array.from({ length: ITEMS.length + 1 }, (_, k) => {
  const top = ITEMS.slice(0, k);
  return { tp: top.filter((d) => d.cat).length, fp: top.filter((d) => !d.cat).length };
});
const won = ITEMS.map((d, i) => (d.cat ? 0 : points[i].tp));
const NEG_IDX = ITEMS.map((d, i) => (d.cat ? -1 : i)).filter((i) => i >= 0);
const total = won.reduce((a, b) => a + b, 0);
const auc = total / (P * N);
const f2 = (v: number) => v.toFixed(2);

const steps: AnimStep[] = [
  { label: "Start with the threshold above every score: nothing is flagged, so the point sits at (0, 0).", ms: 2400 },
  ...ITEMS.map((d, i) => {
    const pt = points[i + 1];
    return {
      label: d.cat ? (
        <>
          Threshold below the cat at {f2(d.score)}: one more cat found, so the point moves up by 1/{P}. True-positive rate {pt.tp}/{P} = <b className="text-foreground">{f2(pt.tp / P)}</b>.
        </>
      ) : (
        <>
          Threshold below the {d.name} at {f2(d.score)}: a false alarm, so the point moves right by 1/{N}. The {d.name} scores lower than {won[i]} cat{won[i] === 1 ? "" : "s"}, so{" "}
          <b className="text-foreground">{won[i]}</b> more pair{won[i] === 1 ? "" : "s"} won.
        </>
      ),
      ms: i < 3 ? 2600 : 2000,
    };
  }),
  {
    label: (
      <>
        Everything is flagged: the point reaches (1, 1). {total} of the {P * N} cells are shaded, so AUC = {total}/{P * N} = <b className="text-foreground">{auc.toFixed(3)}</b>.
      </>
    ),
    ms: 3400,
  },
];

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const GREEN = "#34d399";

/** The ROC curve of the 10 images, built one threshold at a time; the shaded cells are the cat and non-cat pairs the model ranks correctly. */
export function RocBuildAnimDiagram() {
  const lx = 14;
  const ly = 46;
  const rowH = 26;
  const x0 = 300;
  const yb = 284;
  const cw = 300 / N;
  const ch = 240 / P;
  return (
    <AnimatedDiagram
      phoneScroll
      title="Building the ROC curve, one threshold at a time"
      size="md"
      steps={steps}
      ariaLabel={`Animation: the 10 images are flagged one at a time, from the highest cat score down. Each cat moves the ROC point up by one quarter, each other animal moves it right by one sixth. The plot is a grid of ${P} by ${N} cells, one per cat and non-cat pair. The cells under the curve are the pairs where the cat scores higher: ${total} of ${P * N}, so the AUC is ${auc.toFixed(3)}.`}
      caption={`Each cell is one cat and non-cat pair. The area under the staircase counts the pairs where the cat scores higher, which is why AUC = ${total}/${P * N}.`}
    >
      {(s) => {
        const k = Math.min(s, ITEMS.length);
        const pt = points[k];
        return (
          <svg viewBox="0 0 640 352" className="mx-auto h-auto w-full max-w-3xl">
            <g fontSize={15} fontWeight={600} fill="currentColor">
              <text x={lx} y={ly - 18}>Sorted by score</text>
              <text x={x0} y={ly - 18}>ROC curve</text>
            </g>

            {ITEMS.map((d, i) => {
              const flagged = i < k;
              const now = i === k - 1;
              return (
                <g key={i}>
                  <rect x={lx} y={ly + i * rowH} width={176} height={rowH - 3} rx={4} fill={d.cat ? GREEN : PINK} fillOpacity={flagged ? (now ? 0.4 : 0.2) : 0.05} stroke={now ? VIOLET : "currentColor"} strokeOpacity={now ? 1 : 0.2} strokeWidth={now ? 2 : 1} />
                  <text x={lx + 10} y={ly + i * rowH + 17} fontSize={14} fill="currentColor" fontWeight={d.cat ? 600 : 400}>
                    {d.name}
                  </text>
                  <text x={lx + 166} y={ly + i * rowH + 17} fontSize={14} fill="currentColor" textAnchor="end" opacity={0.8}>
                    {f2(d.score)}
                  </text>
                </g>
              );
            })}
            <line x1={lx - 4} x2={lx + 184} y1={ly - 2} y2={ly - 2} stroke={VIOLET} strokeWidth={3} style={{ transform: `translate(0px, ${k * rowH}px)` }} />

            {Array.from({ length: N }, (_, c) =>
              Array.from({ length: P }, (_, r) => {
                // Column c is the c-th non-cat; it is shaded up to the number of cats above it.
                const negIdx = NEG_IDX[c];
                const shaded = r < won[negIdx] && negIdx < k;
                return <rect key={`c${c}-${r}`} x={x0 + c * cw} y={yb - (r + 1) * ch} width={cw} height={ch} fill={CYAN} fillOpacity={shaded ? 0.3 : 0} stroke="currentColor" strokeOpacity={0.15} />;
              }),
            )}
            <line x1={x0} y1={yb} x2={x0 + 300} y2={yb - 240} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="5 5" />
            {points.slice(1).map((p, i) => {
              const a = points[i];
              return <line key={`s${i}`} x1={x0 + a.fp * cw} y1={yb - a.tp * ch} x2={x0 + p.fp * cw} y2={yb - p.tp * ch} stroke={VIOLET} strokeWidth={3.5} strokeLinecap="round" opacity={i < k ? 1 : 0} />;
            })}
            <circle cx={x0} cy={yb} r={7} fill={VIOLET} style={{ transform: `translate(${pt.fp * cw}px, ${-pt.tp * ch}px)` }} />
            <rect x={x0} y={yb - 240} width={300} height={240} fill="none" stroke="currentColor" strokeOpacity={0.5} />

            <g fontSize={13} fill="currentColor" opacity={0.8}>
              <text x={x0} y={yb + 18}>0</text>
              <text x={x0 + 300} y={yb + 18} textAnchor="end">1</text>
              <text x={x0 + 150} y={yb + 36} textAnchor="middle">false-positive rate</text>
              <text x={x0 - 8} y={yb - 236} textAnchor="end">1</text>
              <text transform={`translate(${x0 - 14}, ${yb - 120}) rotate(-90)`} textAnchor="middle">true-positive rate</text>
            </g>
            <g fontSize={14} fill="currentColor" textAnchor="end">
              <text x={x0 + 300} y={ly - 18} opacity={0.85}>{`point (${f2(pt.fp / N)}, ${f2(pt.tp / P)})`}</text>
              <text x={x0 + 300} y={yb + 60} fontWeight={600}>{`pairs won: ${won.slice(0, k).reduce((a, b) => a + b, 0)} of ${P * N}`}</text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
