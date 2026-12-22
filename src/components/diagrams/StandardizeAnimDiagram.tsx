"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The 5 houses of the lesson: area in m² and number of rooms.
const AREA = [50, 80, 120, 65, 95];
const ROOMS = [2, 3, 5, 2, 4];

const stats = (a: number[]) => {
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  const std = Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length);
  return { mean, std };
};
const SA = stats(AREA);
const SR = stats(ROOMS);

const CYAN = "#22d3ee";
const PINK = "#f472b6";
const AMBER = "#fbbf24";

// Each step shows the values on one shared axis; the axis range changes with the step.
type Stage = { range: [number, number]; ticks: number[]; centred: boolean; scaled: boolean; showMean: boolean; showStd: boolean; title: string };
const RAW: Stage = { range: [0, 130], ticks: [0, 25, 50, 75, 100, 125], centred: false, scaled: false, showMean: false, showStd: false, title: "raw values" };
const stages: Stage[] = [
  RAW,
  { ...RAW, showMean: true, title: "raw values and their means" },
  { range: [-70, 70], ticks: [-60, -30, 0, 30, 60], centred: true, scaled: false, showMean: true, showStd: false, title: "value minus the mean" },
  { range: [-70, 70], ticks: [-60, -30, 0, 30, 60], centred: true, scaled: false, showMean: true, showStd: true, title: "the spread: one standard deviation" },
  { range: [-2, 2], ticks: [-2, -1, 0, 1, 2], centred: true, scaled: true, showMean: true, showStd: true, title: "divided by the standard deviation" },
];
const TICK_SETS = [stages[0], stages[2], stages[4]];

const f2 = (v: number) => v.toFixed(2);
const ratio = SA.std / SR.std;

const steps: AnimStep[] = [
  { label: `Raw values on one scale: the areas spread from ${Math.min(...AREA)} to ${Math.max(...AREA)}, the rooms only from ${Math.min(...ROOMS)} to ${Math.max(...ROOMS)}, so the room dots pile up near 0.`, ms: 3200 },
  { label: `Find the mean of each column: ${SA.mean} m² for the area and ${SR.mean} for the rooms.`, ms: 2600 },
  { label: `Subtract the mean: both columns are now centred on 0, but the area still spreads about ${Math.round(ratio)} times wider.`, ms: 3000 },
  { label: `Measure the spread: the standard deviation is ${f2(SA.std)} for the area and ${f2(SR.std)} for the rooms.`, ms: 2800 },
  { label: `Divide by the standard deviation: both columns now have mean 0 and standard deviation 1, so one learning rate suits both weights.`, ms: 3600 },
];

const X0 = 82;
const X1 = 462;
const ROW_AREA = 92;
const ROW_ROOMS = 150;
const AXIS_Y = 192;

const toPx = (v: number, [lo, hi]: [number, number]) => X0 + ((v - lo) / (hi - lo)) * (X1 - X0);

function value(v: number, s: { mean: number; std: number }, st: Stage) {
  let out = v;
  if (st.centred) out -= s.mean;
  if (st.scaled) out /= s.std;
  return out;
}

function Row({ data, s, st, y, color, name }: { data: number[]; s: { mean: number; std: number }; st: Stage; y: number; color: string; name: string }) {
  const meanV = st.centred ? 0 : s.mean;
  const stdV = st.scaled ? 1 : s.std;
  const left = toPx(meanV - stdV, st.range);
  const width = toPx(meanV + stdV, st.range) - left;
  return (
    <g>
      <text x={8} y={y + 5} fill="currentColor" fontSize={16} fontWeight={600}>
        {name}
      </text>
      <line x1={X0} x2={X1} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.2} strokeWidth={1.5} />
      <rect
        x={0}
        y={y - 16}
        width={1}
        height={32}
        fill={AMBER}
        fillOpacity={st.showStd ? 0.25 : 0}
        style={{ transformOrigin: "0 0", transform: `translate(${left}px, 0px) scale(${Math.max(width, 0.01)}, 1)` }}
      />
      <line
        x1={0}
        x2={0}
        y1={y - 20}
        y2={y + 20}
        stroke={AMBER}
        strokeWidth={3}
        opacity={st.showMean ? 1 : 0}
        style={{ transform: `translate(${toPx(meanV, st.range)}px, 0px)` }}
      />
      {data.map((v, i) => (
        <circle
          key={i}
          cx={0}
          cy={y}
          r={7}
          fill={color}
          fillOpacity={0.4}
          stroke={color}
          strokeWidth={2}
          style={{ transform: `translate(${toPx(value(v, s, st), st.range)}px, 0px)` }}
        />
      ))}
    </g>
  );
}

/** Standardization of the 5 houses: subtract each column's mean, then divide by its standard deviation, on one shared axis. */
export function StandardizeAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Standardization, step by step"
      size="md"
      steps={steps}
      ariaLabel={`Animation of standardizing the area and rooms columns of 5 houses on one shared axis. Raw areas are ${AREA.join(", ")} and rooms ${ROOMS.join(", ")}. Subtracting the means ${SA.mean} and ${SR.mean} centres both on 0. Dividing by the standard deviations ${f2(SA.std)} and ${f2(SR.std)} gives areas ${AREA.map((v) => f2((v - SA.mean) / SA.std)).join(", ")} and rooms ${ROOMS.map((v) => f2((v - SR.mean) / SR.std)).join(", ")}.`}
      caption="Blue dots are the 5 areas, pink dots the 5 room counts, both on the same axis. The amber line is the mean, the amber band one standard deviation on each side."
    >
      {(s) => {
        const st = stages[s];
        return (
          <svg viewBox="0 0 470 222" className="mx-auto h-auto w-full max-w-[36rem]">
            <text x={8} y={30} fill="currentColor" fontSize={17} fontWeight={700}>
              {st.title}
            </text>
            <Row data={AREA} s={SA} st={st} y={ROW_AREA} color={CYAN} name="area" />
            <Row data={ROOMS} s={SR} st={st} y={ROW_ROOMS} color={PINK} name="rooms" />
            <line x1={X0} x2={X1} y1={AXIS_Y} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
            {TICK_SETS.map((t) => (
              <g key={t.title} opacity={t.range[0] === st.range[0] ? 0.75 : 0} fill="currentColor" fontSize={15} textAnchor="middle">
                {t.ticks.map((v) => (
                  <g key={v}>
                    <line x1={toPx(v, t.range)} x2={toPx(v, t.range)} y1={AXIS_Y} y2={AXIS_Y + 6} stroke="currentColor" strokeWidth={1.5} />
                    <text x={toPx(v, t.range)} y={AXIS_Y + 24}>
                      {v}
                    </text>
                  </g>
                ))}
              </g>
            ))}
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
