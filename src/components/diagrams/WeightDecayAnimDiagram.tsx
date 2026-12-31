"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";
import { CYAN, PINK, VIOLET } from "./palette";

// Lesson 10: eta = 0.1, lambda = 0.5, so the decay factor is 1 - 2 * 0.1 * 0.5 = 0.9.
// Weight A gets no gradient from the data. Weight B has the data loss (w - 3)^2, which pulls it to 3.
const N = 10;
const A = [3];
const B = [3];
for (let i = 0; i < N; i++) {
  A.push(0.9 * A[i]);
  B.push(0.9 * B[i] - 0.1 * 2 * (B[i] - 3));
}
const f = (v: number) => v.toFixed(2);

const SHOW = [0, 1, 1, 2, 3, 5, N, N];
const steps: AnimStep[] = [
  { label: "Two weights both start at 3. The data does not need the first one; it does need the second." },
  { label: <>Decay: every step first multiplies each weight by <b>0.9</b>. The first weight goes from 3 to 2.7.</> },
  { label: <>The second weight also decays, but its data gradient pushes back up. At 3 that push is still 0, so it is 2.7 too.</> },
  { label: <>Step 2: the first weight falls to {f(A[2])}. The second one gets a push and stops at {f(B[2])}.</> },
  { label: <>Step 3: {f(A[3])} and {f(B[3])}. The gap opens.</> },
  { label: <>Step 5: {f(A[5])} and {f(B[5])}. The second weight hardly moves any more.</> },
  { label: <>Step 10: the unneeded weight is down to <b>{f(A[N])}</b> and still falling. The useful one has settled at <b>{f(B[N])}</b>.</> },
  { label: <>That is the effect of L2: a weight stays large only if the data <b>keeps paying for it</b>.</> },
];

const X = (i: number) => 330 + i * 40;
const Y = (v: number) => 250 - v * 66;

export function WeightDecayAnimDiagram() {
  return (
    <AnimatedDiagram
      phoneScroll
      title="Weight decay: use it or lose it"
      steps={steps}
      ariaLabel="Two weights start at 3 and are multiplied by 0.9 at every step. The weight the data does not need falls to 1.05 after ten steps. The weight the data needs is pushed back up by its gradient and settles near 2."
      caption="η = 0.1 and λ = 0.5, so the decay factor is 1 − 2ηλ = 0.9. The useful weight has the data loss (w − 3)²."
    >
      {(s) => {
        const t = SHOW[s];
        const bar = (x: number, v: number, c: string) => (
          <g>
            <rect x={x} y={Y(3)} width={74} height={250 - Y(3)} rx={8} fill={c} fillOpacity={0.07} stroke={c} strokeOpacity={0.35} strokeDasharray="5 4" />
            <g style={{ transform: `translate(0px, ${Y(v) - Y(3)}px)` }}>
              <rect x={x} y={Y(3)} width={74} height={250 - Y(3)} rx={8} fill={c} fillOpacity={0.4} stroke={c} strokeWidth={2} />
              <text x={x + 37} y={Y(3) - 8} textAnchor="middle" fontSize={18} fontWeight={700} fill="currentColor">
                {f(v)}
              </text>
            </g>
          </g>
        );
        return (
          <svg viewBox="0 0 760 300" className="mx-auto h-auto w-full max-w-4xl">
            <defs>
              <clipPath id="wd-floor">
                <rect x={0} y={0} width={300} height={251} />
              </clipPath>
            </defs>
            <g clipPath="url(#wd-floor)">
              {bar(44, A[t], PINK)}
              {bar(176, B[t], CYAN)}
            </g>
            {[
              [81, "not needed", "only decays"],
              [213, "needed", "the data pushes back"],
            ].map(([x, name, sub]) => (
              <g key={x} textAnchor="middle" fill="currentColor">
                <text x={x} y={272} fontSize={14} fontWeight={600}>
                  {name}
                </text>
                <text x={x} y={290} fontSize={13} opacity={0.7}>
                  {sub}
                </text>
              </g>
            ))}
            <line x1={24} x2={270} y1={250} y2={250} stroke="currentColor" strokeOpacity={0.5} />
            <g stroke={PINK} strokeWidth={2.5} fill="none" opacity={s >= 1 && s <= 4 ? 1 : 0}>
              <path d="M134 80 v40 m-6 -8 l6 9 l6 -9" />
            </g>
            <g opacity={s >= 2 && s <= 6 ? 1 : 0}>
              <path d="M266 120 v-40 m-6 8 l6 -9 l6 9" stroke={VIOLET} strokeWidth={2.5} fill="none" />
            </g>

            <line x1={X(0)} x2={X(N) + 14} y1={250} y2={250} stroke="currentColor" strokeOpacity={0.4} />
            <line x1={X(0)} x2={X(0)} y1={40} y2={250} stroke="currentColor" strokeOpacity={0.4} />
            {[0, 1, 2, 3].map((v) => (
              <g key={v}>
                <line x1={X(0)} x2={X(N) + 14} y1={Y(v)} y2={Y(v)} stroke="currentColor" strokeOpacity={0.09} />
                <text x={X(0) - 9} y={Y(v) + 5} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.6}>
                  {v}
                </text>
              </g>
            ))}
            {[0, 5, 10].map((i) => (
              <text key={i} x={X(i)} y={270} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.6}>
                {i}
              </text>
            ))}
            <text x={X(5)} y={291} textAnchor="middle" fontSize={14} fill="currentColor" opacity={0.75}>
              training steps
            </text>
            {[
              { w: A, c: PINK },
              { w: B, c: CYAN },
            ].map(({ w, c }) => (
              <g key={c}>
                {w.slice(1).map((v, i) => (
                  <line key={i} x1={X(i)} y1={Y(w[i])} x2={X(i + 1)} y2={Y(v)} stroke={c} strokeWidth={3} strokeLinecap="round" opacity={i + 1 <= t ? 1 : 0} />
                ))}
                {w.map((v, i) => (
                  <circle key={i} cx={X(i)} cy={Y(v)} r={i === t ? 7 : 4} fill={c} opacity={i <= t ? 1 : 0} />
                ))}
              </g>
            ))}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
