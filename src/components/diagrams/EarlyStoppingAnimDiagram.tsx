"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The validation losses of the lesson's worked example; the training loss is a smooth falling curve.
const val = [0.9, 0.7, 0.62, 0.64, 0.61, 0.66, 0.69, 0.72];
const train = val.map((_, e) => 0.05 + 0.8 * 0.7 ** e);
const PATIENCE = 3;

// Run early stopping once and keep the state after every epoch.
const states = (() => {
  let best = Infinity;
  let bestEpoch = -1;
  let counter = 0;
  return val.map((v, e) => {
    const improved = v < best;
    const prevBest = best;
    if (improved) {
      best = v;
      bestEpoch = e;
      counter = 0;
    } else counter += 1;
    return { e, v, improved, prevBest, best, bestEpoch, counter };
  });
})();
const last = states[states.length - 1];
const f2 = (v: number) => v.toFixed(2);

const steps: AnimStep[] = [
  ...states.map((st) => ({
    label:
      st.e === 0 ? (
        <>Epoch 0: the validation loss is {f2(st.v)}. It is the best so far, and the counter starts at 0.</>
      ) : st.improved ? (
        <>
          Epoch {st.e}: {f2(st.v)} is lower than the best {f2(st.prevBest)}, so epoch {st.e} becomes the best, its weights are saved and the counter goes back to 0.
        </>
      ) : (
        <>
          Epoch {st.e}: {f2(st.v)} is not lower than the best {f2(st.best)}, so the counter becomes {st.counter}
          {st.counter === PATIENCE ? `. That is the patience of ${PATIENCE}: training stops.` : "."}
        </>
      ),
    ms: st.counter === PATIENCE ? 2800 : 2000,
  })),
  {
    label: (
      <>
        Load the weights saved at epoch {last.bestEpoch}, with validation loss {f2(last.best)}. The training loss kept falling, to {f2(train[train.length - 1])}, but the model was getting worse on new data.
      </>
    ),
    ms: 3600,
  },
];

const VIOLET = "#7c5cff";
const PINK = "#f472b6";
const GREEN = "#34d399";
const X0 = 62;
const X1 = 452;
const Y0 = 250;
const YT = 30;
const ex = (e: number) => X0 + 26 + ((X1 - X0 - 26) * e) / (val.length - 1);
const ly = (l: number) => Y0 - (Y0 - YT) * l;

/** Learning curves drawn epoch by epoch, with the best-epoch marker and the patience counter of early stopping. */
export function EarlyStoppingAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Early stopping, epoch by epoch"
      size="md"
      steps={steps}
      ariaLabel="Animation of early stopping with patience 3. The validation losses of epochs 0 to 7 are 0.90, 0.70, 0.62, 0.64, 0.61, 0.66, 0.69 and 0.72, while the training loss keeps falling. The best epoch moves to 1, 2, then 4. After epoch 4 the counter of epochs without improvement reaches 3 at epoch 7, training stops, and the weights of epoch 4 are loaded."
    >
      {(s) => {
        const st = states[Math.min(s, states.length - 1)];
        const done = s >= states.length;
        const stopped = st.counter === PATIENCE;
        return (
          <svg viewBox="0 0 720 300" className="mx-auto h-auto w-full min-w-[480px]">
            {/* axes and grid */}
            {[0, 0.25, 0.5, 0.75, 1].map((l) => (
              <g key={l}>
                <line x1={X0} y1={ly(l)} x2={X1} y2={ly(l)} stroke="currentColor" strokeOpacity={l === 0 ? 0.5 : 0.1} />
                <text x={X0 - 8} y={ly(l) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.6}>
                  {l.toFixed(2)}
                </text>
              </g>
            ))}
            {val.map((_, e) => (
              <text key={e} x={ex(e)} y={Y0 + 20} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
                {e}
              </text>
            ))}
            <text x={(X0 + X1) / 2} y={Y0 + 42} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>
              epoch
            </text>
            <text x={X0 - 8} y={YT - 14} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.8}>
              loss
            </text>

            {/* best epoch band */}
            <rect x={ex(0) - 14} y={YT} width={28} height={Y0 - YT} rx={6} fill={GREEN} fillOpacity={done ? 0.22 : 0.1} style={{ transform: `translate(${ex(st.bestEpoch) - ex(0)}px, 0px)` }} />

            {/* curves, one segment per epoch */}
            {val.slice(1).map((_, i) => (
              <g key={i} opacity={i + 1 <= s ? 1 : 0}>
                <line x1={ex(i)} y1={ly(train[i])} x2={ex(i + 1)} y2={ly(train[i + 1])} stroke={VIOLET} strokeWidth={2.5} />
                <line x1={ex(i)} y1={ly(val[i])} x2={ex(i + 1)} y2={ly(val[i + 1])} stroke={PINK} strokeWidth={2.5} />
              </g>
            ))}
            {val.map((v, e) => (
              <g key={e} opacity={e <= s ? 1 : 0}>
                <circle cx={ex(e)} cy={ly(train[e])} r={4} fill={VIOLET} />
                <circle cx={ex(e)} cy={ly(v)} r={e === st.e && !done ? 7 : 5} fill={PINK} fillOpacity={0.35} stroke={PINK} strokeWidth={2} />
                <text x={ex(e)} y={ly(v) - 13} textAnchor="middle" fontSize={12} fill="currentColor" opacity={e === st.e || e === st.bestEpoch ? 1 : 0.55}>
                  {f2(v)}
                </text>
              </g>
            ))}

            {/* legend */}
            <g fontSize={13} fill="currentColor">
              <line x1={X1 - 140} y1={YT + 8} x2={X1 - 118} y2={YT + 8} stroke={PINK} strokeWidth={2.5} />
              <text x={X1 - 112} y={YT + 12}>validation</text>
              <line x1={X1 - 140} y1={YT + 28} x2={X1 - 118} y2={YT + 28} stroke={VIOLET} strokeWidth={2.5} />
              <text x={X1 - 112} y={YT + 32}>training</text>
            </g>

            {/* side panel */}
            <line x1={486} y1={20} x2={486} y2={280} stroke="currentColor" strokeOpacity={0.15} />
            <g fill="currentColor">
              <text x={508} y={46} fontSize={14} opacity={0.7}>
                epoch
              </text>
              <text x={700} y={46} fontSize={16} fontWeight={700} textAnchor="end">
                {done ? "stopped" : st.e}
              </text>
              <text x={508} y={86} fontSize={14} opacity={0.7}>
                best so far
              </text>
              <text x={700} y={86} fontSize={16} fontWeight={700} textAnchor="end">
                {`${f2(st.best)} (epoch ${st.bestEpoch})`}
              </text>
              <text x={508} y={132} fontSize={14} opacity={0.7}>
                {`no improvement: ${st.counter} of ${PATIENCE}`}
              </text>
            </g>
            {Array.from({ length: PATIENCE }, (_, k) => (
              <rect key={k} x={508 + k * 66} y={144} width={58} height={26} rx={6} fill={PINK} fillOpacity={k < st.counter ? 0.45 : 0.05} stroke={PINK} strokeOpacity={k < st.counter ? 1 : 0.5} strokeWidth={1.5} />
            ))}
            <g opacity={stopped || done ? 1 : 0}>
              <rect x={508} y={192} width={190} height={74} rx={10} fill={GREEN} fillOpacity={0.16} stroke={GREEN} strokeWidth={1.5} />
              <text x={603} y={222} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">
                {done ? `load epoch ${last.bestEpoch}` : "patience used up"}
              </text>
              <text x={603} y={246} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.8}>
                {done ? `validation loss ${f2(last.best)}` : "stop training"}
              </text>
            </g>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
