import { DiagramFrame } from "../content/Layout";

// The bowl from the demo: L(w) = ½(w − 1)² + 0.2, so L'(w) = w − 1.
const L = (w: number) => 0.5 * (w - 1) ** 2 + 0.2;
const dL = (w: number) => w - 1;
const W_NOW = 3;
const ETA = 0.5;
const W_NEXT = W_NOW - ETA * dL(W_NOW);

const X0 = 56; // pixel x of w = -2
const UNIT_X = 70;
const AXIS_Y = 330; // pixel y of L = 0
const UNIT_Y = 58;
const px = (w: number) => X0 + (w + 2) * UNIT_X;
const py = (l: number) => AXIS_Y - l * UNIT_Y;

const PINK = "#f472b6";
const GREEN = "#34d399";
const AMBER = "#fbbf24";
const VIOLET = "#7c5cff";

function curvePath() {
  const pts: string[] = [];
  for (let k = 0; k <= 120; k++) {
    const w = -2 + (k / 120) * 6;
    pts.push(`${px(w).toFixed(1)},${py(L(w)).toFixed(1)}`);
  }
  return `M${pts.join(" L")}`;
}

export function GradientStepDiagram() {
  const slope = dL(W_NOW);
  const t0 = W_NOW - 0.8;
  const t1 = W_NOW + 0.8;
  const now = { x: px(W_NOW), y: py(L(W_NOW)) };
  const next = { x: px(W_NEXT), y: py(L(W_NEXT)) };
  return (
    <DiagramFrame caption={`One step on L(w) = ½(w − 1)² + 0.2 with learning rate η = ${ETA}: the slope at w = ${W_NOW} is ${slope}, so w moves left to ${W_NEXT}.`}>
      <svg
        viewBox="0 0 530 380"
        className="h-auto w-full min-w-[20rem]"
        role="img"
        aria-label={`A U-shaped loss curve with its minimum at w = 1. At the current point w = ${W_NOW} the tangent line has slope ${slope}, which is positive, so the step goes left. With learning rate ${ETA} the update w minus eta times the slope gives the next point w = ${W_NEXT}, lower on the curve.`}
      >
        <defs>
          <marker id="gs-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
          </marker>
          <marker id="gs-arrow-pink" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill={PINK} />
          </marker>
        </defs>

        {/* axes */}
        <line x1={X0 - 10} x2={px(4) + 24} y1={AXIS_Y} y2={AXIS_Y} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} markerEnd="url(#gs-arrow)" />
        <line x1={X0 - 10} x2={X0 - 10} y1={AXIS_Y + 4} y2={30} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} markerEnd="url(#gs-arrow)" />
        <text x={px(4) + 30} y={AXIS_Y + 5} fill="currentColor" fontSize={16} fontStyle="italic">
          w
        </text>
        <text x={X0 - 4} y={30} fill="currentColor" fontSize={16} fontStyle="italic">
          L(w)
        </text>
        {[-2, -1, 0, 1, 4].map((w) => (
          <g key={w}>
            <line x1={px(w)} x2={px(w)} y1={AXIS_Y} y2={AXIS_Y + 6} stroke="currentColor" strokeOpacity={0.6} />
            <text x={px(w)} y={AXIS_Y + 24} textAnchor="middle" fill="currentColor" fontSize={17} opacity={0.7}>
              {w < 0 ? `\u2212${-w}` : w}
            </text>
          </g>
        ))}

        {/* the loss curve */}
        <path d={curvePath()} fill="none" stroke={VIOLET} strokeWidth={3} />
        <text x={px(-0.6)} y={py(1.75)} fill="currentColor" fontSize={17} opacity={0.8}>
          L(w) = ½(w − 1)² + 0.2
        </text>
        <circle cx={px(1)} cy={py(L(1))} r={4} fill="currentColor" opacity={0.6} />
        <text x={px(1)} y={py(L(1)) - 12} textAnchor="middle" fill="currentColor" fontSize={17} opacity={0.7}>
          minimum
        </text>

        {/* tangent at the current point */}
        <line
          x1={px(t0)}
          y1={py(L(W_NOW) + slope * (t0 - W_NOW))}
          x2={px(t1)}
          y2={py(L(W_NOW) + slope * (t1 - W_NOW))}
          stroke={AMBER}
          strokeWidth={2.5}
          strokeDasharray="7 5"
        />
        <text x={px(t1) + 8} y={py(L(W_NOW) + slope * (t1 - W_NOW)) + 4} fill="currentColor" fontSize={17} opacity={0.8}>
          tangent
        </text>

        {/* drop lines and labelled ticks */}
        {[
          { w: W_NOW, p: now, color: PINK, label: `now: ${W_NOW}` },
          { w: W_NEXT, p: next, color: GREEN, label: `next: ${W_NEXT}` },
        ].map((d) => (
          <g key={d.label}>
            <line x1={d.p.x} x2={d.p.x} y1={d.p.y} y2={AXIS_Y} stroke={d.color} strokeWidth={1.5} strokeDasharray="3 4" />
            <line x1={d.p.x} x2={d.p.x} y1={AXIS_Y} y2={AXIS_Y + 6} stroke="currentColor" strokeOpacity={0.6} />
            <text x={d.p.x} y={AXIS_Y + 24} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={600}>
              {d.label}
            </text>
          </g>
        ))}

        {/* the step */}
        <path
          d={`M${now.x - 8} ${now.y - 4} Q${(now.x + next.x) / 2 - 18} ${now.y - 10} ${next.x + 2} ${next.y - 10}`}
          fill="none"
          stroke={PINK}
          strokeWidth={2.5}
          markerEnd="url(#gs-arrow-pink)"
        />
        <text x={(now.x + next.x) / 2 - 22} y={now.y - 18} textAnchor="end" fill="currentColor" fontSize={17} fontWeight={600}>
          one step
        </text>
        <circle cx={now.x} cy={now.y} r={7} fill={PINK} stroke="currentColor" strokeWidth={1} />
        <circle cx={next.x} cy={next.y} r={7} fill={GREEN} stroke="currentColor" strokeWidth={1} />

        {/* the rule */}
        <text x={124} y={60} fill="currentColor" fontSize={19} fontWeight={600}>
          {`slope L′(${W_NOW}) = ${slope} > 0 → move left`}
        </text>
        <text x={124} y={90} fill="currentColor" fontSize={19}>
          {`w ← w − η · L′(w), η = ${ETA}`}
        </text>
        <text x={124} y={118} fill="currentColor" fontSize={19}>
          {`w = ${W_NOW} − ${ETA} · ${slope} = ${W_NEXT}`}
        </text>
      </svg>
    </DiagramFrame>
  );
}
