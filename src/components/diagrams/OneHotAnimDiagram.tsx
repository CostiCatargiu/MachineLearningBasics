"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The neighbourhood column of the 5 houses in the lesson.
const HOODS = ["north", "centre", "south", "centre", "north"];
const CATS = ["north", "centre", "south"];
const COLORS = ["#7c5cff", "#22d3ee", "#f472b6"];

const steps: AnimStep[] = [
  { label: "Start: the neighbourhood column holds words, and a model can only compute with numbers.", ms: 2800 },
  { label: "Make one new column per category: north, centre and south. Three categories give three columns.", ms: 2800 },
  ...HOODS.map((h, i) => ({ label: `House ${i + 1} is in the ${h}: it gets a 1 in the ${h} column and 0 in the other two.` })),
  { label: "Every row has exactly one 1. The word column is dropped, and the table gains 3 numeric columns.", ms: 3000 },
  { label: "Any two different neighbourhoods now differ in exactly 2 places, so no category is \"bigger\" or \"closer\" than another.", ms: 3400 },
];

const LAST_FILL = 2 + HOODS.length - 1;
const ROW_H = 34;
const TOP = 62;
const WORD_X = 24;
const COL_X = [228, 318, 408];
const CELL_W = 76;

/** One-hot encoding of the neighbourhood column: one new column per category, a single 1 per row. */
export function OneHotAnimDiagram() {
  return (
    <AnimatedDiagram
      title="One-hot encoding, row by row"
      size="md"
      steps={steps}
      ariaLabel="Animation: the neighbourhood column of 5 houses, north, centre, south, centre, north, becomes three columns named north, centre and south. Each house gets a 1 in the column of its neighbourhood and 0 in the others: house 1 is 1 0 0, house 2 is 0 1 0, house 3 is 0 0 1, house 4 is 0 1 0, house 5 is 1 0 0."
      caption="Each category gets its own column. A row holds a single 1, in the column of its category."
    >
      {(s) => {
        const showCols = s >= 1;
        const filled = s >= 2 ? Math.min(s - 1, HOODS.length) : 0;
        const current = s >= 2 && s <= LAST_FILL ? s - 2 : -1;
        const done = s > LAST_FILL;
        const compare = s === steps.length - 1;
        return (
          <svg viewBox="0 0 500 262" className="mx-auto h-auto w-full max-w-[34rem]">
            {/* headers */}
            <text x={WORD_X} y={TOP - 18} fill="currentColor" fontSize={16} fontWeight={700} opacity={done ? 0.35 : 1}>
              neighbourhood
            </text>
            {CATS.map((c, j) => (
              <g key={c} opacity={showCols ? 1 : 0}>
                <rect x={COL_X[j]} y={TOP - 38} width={CELL_W} height={28} rx={8} fill={COLORS[j]} fillOpacity={0.22} stroke={COLORS[j]} strokeWidth={2} />
                <text x={COL_X[j] + CELL_W / 2} y={TOP - 18} textAnchor="middle" fill="currentColor" fontSize={16} fontWeight={700}>
                  {c}
                </text>
              </g>
            ))}

            {HOODS.map((h, i) => {
              const y = TOP + i * ROW_H;
              const j = CATS.indexOf(h);
              const isFilled = i < filled;
              const isNow = i === current;
              const highlight = compare && (i === 0 || i === 1);
              return (
                <g key={i}>
                  <rect x={8} y={y + 2} width={484} height={ROW_H - 4} rx={8} fill="currentColor" fillOpacity={isNow || highlight ? 0.08 : 0} />
                  <text x={WORD_X} y={y + 23} fill="currentColor" fontSize={16} opacity={0.6}>
                    {`${i + 1}`}
                  </text>
                  <text x={WORD_X + 26} y={y + 23} fill={COLORS[j]} fontSize={16} fontWeight={600} opacity={done ? 0.35 : 1}>
                    {h}
                  </text>
                  {/* the arrow from the word to its column */}
                  <line
                    x1={WORD_X + 100}
                    y1={y + 17}
                    x2={COL_X[j] - 6}
                    y2={y + 17}
                    stroke={COLORS[j]}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    opacity={isNow ? 0.9 : 0}
                  />
                  {CATS.map((c, k) => {
                    const one = k === j;
                    const diff = highlight && (k === 0 || k === 1);
                    return (
                      <g key={c} opacity={showCols ? 1 : 0}>
                        <rect
                          x={COL_X[k]}
                          y={y + 3}
                          width={CELL_W}
                          height={ROW_H - 6}
                          rx={6}
                          fill={one && isFilled ? COLORS[k] : "currentColor"}
                          fillOpacity={one && isFilled ? 0.3 : 0.04}
                          stroke={diff ? "#fbbf24" : "currentColor"}
                          strokeOpacity={diff ? 1 : 0.2}
                          strokeWidth={diff ? 2.5 : 1}
                        />
                        <text x={COL_X[k] + CELL_W / 2} y={y + 23} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={one ? 700 : 400} opacity={isFilled ? 1 : 0}>
                          {one ? "1" : "0"}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            <text x={250} y={TOP + HOODS.length * ROW_H + 22} textAnchor="middle" fill="currentColor" fontSize={15} opacity={compare ? 0.9 : 0}>
              north (1, 0, 0) and centre (0, 1, 0) differ in 2 places
            </text>
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
