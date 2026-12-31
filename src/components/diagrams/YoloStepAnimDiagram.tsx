"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

const steps: AnimStep[] = [
  { label: "One training step. The picture has one labelled object: a cat, with the box a person drew around it." },
  { label: <><b>Forward.</b> The picture goes through the network once. Every cell gives a guess. At the start, all guesses are nonsense.</> },
  { label: <><b>Assign.</b> A rule decides which cells must find the cat. Here: the four cells around its middle. The other 32 cells must say “nothing here”.</> },
  { label: <><b>Loss 1: object or not.</b> For all 36 cells. The four should say 1, the others 0.</> },
  { label: <><b>Loss 2: class.</b> Only for the four cells. They should say “cat”.</> },
  { label: <><b>Loss 3: box.</b> Only for the four cells. How well does the guessed box cover the drawn one?</> },
  { label: <><b>Backward.</b> The three losses are added. Backpropagation tells every weight in the network which way to turn, from the head down to the first filter.</> },
  { label: "All weights move a little. The guesses are a little better. Repeat this for thousands of pictures, and filters for fur, ears and legs appear by themselves." },
];
const V = "#7c5cff";
const Y = "#fbbf24";
const P = "#f472b6";
const C = "#22d3ee";
const G = "#34d399";
const N = 6;
const K = 38;
const POS = [14, 15, 20, 21];

export function YoloStepAnimDiagram() {
  return (
    <AnimatedDiagram title="One training step of a YOLO" steps={steps} phoneScroll ariaLabel="A picture goes through the network, a rule assigns four cells to the object, three losses are computed, and the gradient flows back to all weights.">
      {(s) => {
        const later = s === 7;
        const guess = later ? { x: 46, y: 62, w: 136, h: 118 } : { x: 92, y: 26, w: 112, h: 84 };
        return (
          <svg viewBox="0 0 1000 350" className="mx-auto h-auto w-full" fontSize={15}>
            <g transform="translate(16 46)">
              <rect width={228} height={228} rx={6} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.5} />
              <path d="M0 176 H228" stroke="currentColor" strokeOpacity={0.3} />
              {/* a simple cat */}
              <g fill="currentColor" fillOpacity={0.55}>
                <rect x={66} y={92} width={86} height={40} rx={18} />
                <circle cx={158} cy={82} r={20} />
                <path d="M146 66 l-6 -18 l16 10 z M168 64 l8 -16 l4 20 z" />
                <rect x={74} y={122} width={11} height={52} rx={5} />
                <rect x={94} y={122} width={11} height={52} rx={5} />
                <rect x={122} y={122} width={11} height={52} rx={5} />
                <rect x={139} y={122} width={11} height={52} rx={5} />
                <path d="M70 100 C52 96 48 80 52 66 l8 2 C58 80 62 88 74 92 z" />
              </g>
              <rect x={44} y={42} width={140} height={136} fill="none" stroke={G} strokeWidth={3.5} />
              <text x={48} y={36} fill={G} fontWeight={700}>
                cat (label)
              </text>
              {(s === 5 || later) && <rect x={guess.x} y={guess.y} width={guess.w} height={guess.h} fill={C} fillOpacity={0.12} stroke={C} strokeWidth={3} strokeDasharray="8 6" />}
              {(s === 5 || later) && (
                <text x={222} y={222} textAnchor="end" fill={C} fontWeight={700}>
                  its guess
                </text>
              )}
            </g>
            <path d="M250 160 h34 m-9 -7 l9 7 l-9 7" fill="none" stroke="currentColor" strokeWidth={2.5} opacity={s >= 1 ? 1 : 0.15} />
            <g opacity={s >= 1 ? 1 : 0.15}>
              {[
                { x: 296, h: 190, t: "edges" },
                { x: 356, h: 140, t: "parts" },
                { x: 416, h: 96, t: "objects" },
              ].map((b, i) => (
                <g key={b.t}>
                  <rect x={b.x} y={160 - b.h / 2} width={44} height={b.h} rx={8} fill={V} fillOpacity={s >= 6 ? 0.42 : 0.2} stroke={V} strokeWidth={s >= 6 ? 4 : 2} />
                  <text x={b.x + 22} y={160 + b.h / 2 + 20} textAnchor="middle" fill="currentColor" fontSize={14}>
                    {b.t}
                  </text>
                  {i < 2 && <path d={`M${b.x + 46} 160 h12`} stroke="currentColor" strokeWidth={2} />}
                </g>
              ))}
              <text x={378} y={46} textAnchor="middle" fill="currentColor" fontWeight={700}>
                the network
              </text>
              <path d="M464 160 h34 m-9 -7 l9 7 l-9 7" fill="none" stroke="currentColor" strokeWidth={2.5} />
            </g>
            <g transform="translate(510 46)" opacity={s >= 1 ? 1 : 0.15}>
              {Array.from({ length: N * N }, (_, i) => {
                const mine = POS.includes(i);
                const noise = ((i * 37) % 11) / 16;
                const v = later ? (mine ? 0.85 : 0.06) : noise;
                return <rect key={i} x={(i % N) * K} y={Math.floor(i / N) * K} width={K} height={K} fill={Y} fillOpacity={v * 0.8} stroke="currentColor" strokeOpacity={0.35} />;
              })}
              {s >= 2 && POS.map((i) => <rect key={i} x={(i % N) * K + 2} y={Math.floor(i / N) * K + 2} width={K - 4} height={K - 4} fill="none" stroke={G} strokeWidth={4} />)}
              <text x={114} y={250} textAnchor="middle" fill="currentColor">
                {s < 2 ? "36 cells, 36 guesses" : "green: must find the cat"}
              </text>
            </g>
            {[
              { t: "object or not", d: "all 36 cells", c: Y, at: 3 },
              { t: "class", d: "the 4 green cells", c: P, at: 4 },
              { t: "box", d: "the 4 green cells", c: C, at: 5 },
            ].map((l, i) => (
              <g key={l.t} transform={`translate(766 ${50 + i * 78})`} opacity={s >= l.at ? 1 : 0.15}>
                <rect width={214} height={64} rx={10} fill={l.c} fillOpacity={0.16} stroke={l.c} strokeWidth={s === l.at ? 4 : 2} />
                <text x={14} y={27} fill="currentColor" fontWeight={700}>
                  Loss {i + 1}: {l.t}
                </text>
                <text x={14} y={49} fill="currentColor">
                  {l.d}
                </text>
              </g>
            ))}
            {s === 6 && (
              <g fill="none" stroke={P} strokeWidth={5} strokeDasharray="11 7">
                <path d="M872 290 V322 H318 V276" />
                <path d="M438 322 V236 M378 322 V256" />
                <path d="M311 286 l7 -10 l7 10 M431 246 l7 -10 l7 10 M371 266 l7 -10 l7 10" strokeDasharray="none" strokeWidth={4} />
              </g>
            )}
            {s === 6 && (
              <text x={620} y={342} textAnchor="middle" fill={P} fontWeight={700}>
                the gradient, to every weight
              </text>
            )}
            {later && (
              <text x={500} y={336} textAnchor="middle" fill={G} fontWeight={700} fontSize={18}>
                ↻ the next pictures
              </text>
            )}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
