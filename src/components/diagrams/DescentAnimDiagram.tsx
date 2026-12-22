"use client";

import { AnimatedDiagram, type AnimStep } from "./anim/AnimatedDiagram";

// The bowl from the lesson: L(w) = ½(w − 1)² + 0.2, so L′(w) = w − 1.
const L = (w: number) => 0.5 * (w - 1) ** 2 + 0.2;
const dL = (w: number) => w - 1;
const W0 = 3;
const STEPS_PER_RUN = 5;

type Point = { eta: number; w: number; loss: number; slope: number; next: number; first: boolean; last: boolean };

function run(eta: number): Point[] {
  const pts: Point[] = [];
  let w = W0;
  for (let i = 0; i < STEPS_PER_RUN; i++) {
    const next = w - eta * dL(w);
    pts.push({ eta, w, loss: L(w), slope: dL(w), next, first: i === 0, last: i === STEPS_PER_RUN - 1 });
    w = next;
  }
  return pts;
}

const SMALL = 0.5;
const LARGE = 2.1;
const points = [...run(SMALL), ...run(LARGE)];

/** A number with at most 3 decimals and a real minus sign. */
const fmt = (v: number, d = 3) => {
  const s = String(Number(v.toFixed(d)));
  return s === "-0" ? "0" : s.replace("-", "\u2212");
};
/** A number in brackets when it is negative, for "η × (−2.2)". */
const fmtP = (v: number) => (v < 0 ? `(${fmt(v)})` : fmt(v));

const steps: AnimStep[] = points.map((p) => {
  const update = `${fmt(p.w)} − ${p.eta} × ${fmtP(p.slope)} = ${fmt(p.next)}`;
  let label: string;
  if (p.eta === SMALL) {
    label = p.first
      ? `Start at w = ${fmt(p.w)} with η = ${p.eta}: the slope is ${fmt(p.slope)}, so the step is ${update}.`
      : p.last
        ? `At w = ${fmt(p.w)} the slope is only ${fmt(p.slope)}, so w moves just ${fmt(p.w - p.next, 4)} to ${fmt(p.next, 4)}: the distance to the minimum halves every step.`
        : `At w = ${fmt(p.w)} the slope is ${fmt(p.slope)} and the loss ${fmt(p.loss)}: w becomes ${update}.`;
  } else {
    label = p.first
      ? `Same start, now with η = ${p.eta}: the step ${update} jumps right over the minimum.`
      : p.last
        ? `Each jump lands higher: the loss grows from ${fmt(points[STEPS_PER_RUN].loss, 2)} to ${fmt(p.loss, 2)}, so a learning rate above 2 diverges.`
        : `At w = ${fmt(p.w)} the slope is ${fmt(p.slope)}: w becomes ${update}, even farther from 1.`;
  }
  return { label, ms: p.first || p.last ? 3200 : 2600 };
});

const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const GREEN = "#34d399";
const PINK = "#f472b6";

const X0 = 30; // pixel x of w = −2
const UX = 68;
const AXIS_Y = 300;
const UY = 46;
const px = (w: number) => X0 + (w + 2) * UX;
const py = (l: number) => AXIS_Y - l * UY;
const W_MIN = 1 - Math.sqrt(2 * (5 - 0.2));
const W_MAX = 1 + Math.sqrt(2 * (5 - 0.2));
const curve = `M${Array.from({ length: 121 }, (_, k) => {
  const w = W_MIN + (k / 120) * (W_MAX - W_MIN);
  return `${px(w).toFixed(1)},${py(L(w)).toFixed(1)}`;
}).join(" L")}`;
const TAN = 52; // half length of the tangent, in pixels

/** A ball rolling down the loss curve with the learning rate 0.5, then jumping out of the bowl with 2.1. */
export function DescentAnimDiagram() {
  return (
    <AnimatedDiagram
      title="Gradient descent, step by step"
      size="md"
      steps={steps}
      ariaLabel="Animation: on the loss curve L of w equals one half times w minus 1 squared plus 0.2, a ball starts at w = 3. With learning rate 0.5 each step moves w by minus 0.5 times the slope: 3, 2, 1.5, 1.25, 1.125, closer to the minimum at w = 1 each time. With learning rate 2.1 the same start jumps across the minimum: 3, minus 1.2, 3.42, minus 1.662, 3.928, and the loss grows each time."
      caption="Every step follows w ← w − η · L′(w). The slope shrinks near the minimum, so the steps shrink by themselves."
    >
      {(s) => {
        const p = points[s];
        const run0 = p.eta === SMALL ? 0 : STEPS_PER_RUN;
        const trail = points.slice(run0, s);
        const color = p.eta === SMALL ? GREEN : PINK;
        const angle = (Math.atan2(-p.slope * UY, UX) * 180) / Math.PI;
        const showNext = !(p.eta === LARGE && p.last);
        const arrowY = AXIS_Y - 12;
        return (
          <svg viewBox="0 0 460 330" className="mx-auto h-auto w-full max-w-[34rem]">
            <defs>
              <marker id="da-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 z" fill={color} />
              </marker>
            </defs>

            {/* readout */}
            <g fill="currentColor" fontSize={17} textAnchor="middle">
              <text x={230} y={24}>
                <tspan fontWeight={700} fill={color}>{`η = ${p.eta}`}</tspan>
                <tspan dx={18} opacity={0.85}>{`w = ${fmt(p.w)}`}</tspan>
                <tspan dx={18} opacity={0.85}>{`slope L′(w) = ${fmt(p.slope)}`}</tspan>
              </text>
              <text x={230} y={50} fontWeight={600} opacity={showNext ? 1 : 0}>
                {`w ← ${fmt(p.w)} − ${p.eta} × ${fmtP(p.slope)} = ${fmt(p.next)}`}
              </text>
              <text x={230} y={50} fontWeight={600} opacity={showNext ? 0 : 1} fill={PINK}>
                {`loss L = ${fmt(p.loss, 2)} and growing`}
              </text>
            </g>

            {/* axis */}
            <line x1={X0 - 8} x2={452} y1={AXIS_Y} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
            {[-2, -1, 0, 1, 2, 3, 4].map((w) => (
              <g key={w}>
                <line x1={px(w)} x2={px(w)} y1={AXIS_Y} y2={AXIS_Y + 5} stroke="currentColor" strokeOpacity={0.5} />
                <text x={px(w)} y={AXIS_Y + 22} textAnchor="middle" fill="currentColor" fontSize={15} opacity={w === 1 ? 0.95 : 0.65} fontWeight={w === 1 ? 700 : 400}>
                  {fmt(w)}
                </text>
              </g>
            ))}
            <text x={452} y={AXIS_Y - 8} textAnchor="end" fill="currentColor" fontSize={16} fontStyle="italic" opacity={0.8}>
              w
            </text>

            {/* the loss curve */}
            <path d={curve} fill="none" stroke={VIOLET} strokeWidth={3} />
            <text x={px(1)} y={240} textAnchor="middle" fill="currentColor" fontSize={15} opacity={0.7}>
              L(w) = ½(w − 1)² + 0.2
            </text>
            <line x1={px(1)} x2={px(1)} y1={py(L(1))} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="3 4" />

            {/* trail of earlier positions, joined in order */}
            {trail.map((t, i) => {
              const to = points[run0 + i + 1];
              return (
                <g key={`${t.eta}-${i}`}>
                  <line x1={px(t.w)} y1={py(t.loss)} x2={px(to.w)} y2={py(to.loss)} stroke={color} strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray="4 4" />
                  <circle cx={px(t.w)} cy={py(t.loss)} r={4.5} fill={color} fillOpacity={0.45} />
                </g>
              );
            })}

            {/* where the next step lands, and the step on the axis */}
            <g opacity={showNext ? 1 : 0}>
              <circle cx={0} cy={0} r={7} fill="none" stroke={color} strokeWidth={2} strokeDasharray="3 3" style={{ transform: `translate(${px(p.next)}px, ${py(L(p.next))}px)` }} />
              <line x1={px(p.w)} x2={px(p.next)} y1={arrowY} y2={arrowY} stroke={color} strokeWidth={2.5} markerEnd="url(#da-arrow)" />
              <line x1={px(p.next)} x2={px(p.next)} y1={py(L(p.next))} y2={AXIS_Y} stroke={color} strokeOpacity={0.6} strokeDasharray="2 3" />
            </g>

            {/* tangent and ball */}
            <g style={{ transformOrigin: "center", transform: `translate(${px(p.w)}px, ${py(p.loss)}px) rotate(${angle}deg)` }}>
              <line x1={-TAN} x2={TAN} y1={0} y2={0} stroke={AMBER} strokeWidth={2.5} strokeDasharray="7 5" />
            </g>
            <circle cx={0} cy={0} r={9} fill={color} stroke="currentColor" strokeWidth={1.2} style={{ transform: `translate(${px(p.w)}px, ${py(p.loss)}px)` }} />
          </svg>
        );
      }}
    </AnimatedDiagram>
  );
}
