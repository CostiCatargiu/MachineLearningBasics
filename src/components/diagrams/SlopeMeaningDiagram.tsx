import { DiagramFrame } from "../content/Layout";

// The loss of the lesson's worked example: L(w) = (w − 3)², so L′(w) = 2(w − 3).
const L = (w: number) => (w - 3) ** 2;
const dL = (w: number) => 2 * (w - 3);
const RUN = 0.5;

const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const PINK = "#f472b6";
const GREEN = "#34d399";
const CYAN = "#22d3ee";

const r2 = (v: number) => Math.round(v * 100) / 100;
const px = (w: number) => r2(30 + (w + 0.5) * 60);
const py = (l: number) => r2(262 - l * 17);
const minus = (v: number) => String(v).replace("-", "\u2212");

const curve = `M${Array.from({ length: 101 }, (_, k) => {
  const w = -0.45 + (k / 100) * 6.9;
  return `${px(w)},${py(L(w))}`;
}).join(" L")}`;

const POINTS = [
  { w: 1, color: PINK },
  { w: 3, color: GREEN },
  { w: 5, color: CYAN },
];

/** What the slope at a point means: on L(w) = (w − 3)², the change of L for a small step to the right, at three points. */
export function SlopeMeaningDiagram() {
  return (
    <DiagramFrame caption="The slope at a point is how much the loss changes per unit step to the right. At w = 1 it is −4: along the dashed tangent, a step of 0.5 to the right goes down by 2. At w = 5 it is +4: the same step goes up by 2. At the bottom, w = 3, it is 0. The curve bends away from the tangent, so on the curve itself the change is 1.75 at w = 1 and 2.25 at w = 5.">
      <svg
        viewBox="0 0 480 342"
        className="mx-auto h-auto w-full max-w-lg"
        role="img"
        aria-label="The curve L of w equals w minus 3 squared, with tangent lines at three points. At w = 1 the tangent falls with slope minus 4: a step of 0.5 to the right goes down by about 2. At w = 3, the minimum, the tangent is flat with slope 0. At w = 5 the tangent rises with slope 4: a step of 0.5 to the right goes up by about 2."
      >
        <text x={240} y={26} textAnchor="middle" fill="currentColor" fontSize={17} fontWeight={600}>
          {"L(w) = (w − 3)², slope L′(w) = 2(w − 3)"}
        </text>

        {/* axis */}
        <line x1={24} x2={460} y1={py(0)} y2={py(0)} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} />
        {[0, 1, 2, 3, 4, 5, 6].map((w) => (
          <g key={w}>
            <line x1={px(w)} x2={px(w)} y1={py(0)} y2={py(0) + 5} stroke="currentColor" strokeOpacity={0.5} />
            <text x={px(w)} y={py(0) + 22} textAnchor="middle" fill="currentColor" fontSize={14} opacity={0.7}>
              {w}
            </text>
          </g>
        ))}
        <text x={462} y={py(0) - 8} textAnchor="end" fill="currentColor" fontSize={15} fontStyle="italic" opacity={0.8}>
          w
        </text>

        <path d={curve} fill="none" stroke={VIOLET} strokeWidth={3} />

        {POINTS.map(({ w, color }) => {
          const s = dL(w);
          const l = L(w);
          const t0 = w - 0.8;
          const t1 = w + 0.8;
          const riseY = py(l + s * RUN);
          return (
            <g key={w}>
              <line x1={px(t0)} y1={py(l + s * (t0 - w))} x2={px(t1)} y2={py(l + s * (t1 - w))} stroke={AMBER} strokeWidth={2.5} strokeDasharray="7 5" />
              {s !== 0 && (
                <g>
                  <path d={`M${px(w)} ${py(l)} H${px(w + RUN)} V${riseY}`} fill="none" stroke={color} strokeWidth={2} />
                  <text x={px(w + RUN) + 6} y={r2((py(l) + riseY) / 2 + 5)} fill="currentColor" fontSize={14} fontWeight={600}>
                    {s > 0 ? "+2" : "\u22122"}
                  </text>
                  <text x={r2((px(w) + px(w + RUN)) / 2)} y={s > 0 ? py(l) + 18 : py(l) - 8} textAnchor="middle" fill="currentColor" fontSize={13} opacity={0.8}>
                    +0.5
                  </text>
                </g>
              )}
              <circle cx={px(w)} cy={py(l)} r={6.5} fill={color} fillOpacity={0.5} stroke={color} strokeWidth={2} />
            </g>
          );
        })}

        {/* labels */}
        <g fill="currentColor" fontSize={15} textAnchor="middle">
          {[
            { w: 1, color: PINK, head: `slope ${minus(dL(1))}`, sub: "downhill: right" },
            { w: 3, color: GREEN, head: "slope 0", sub: "the bottom" },
            { w: 5, color: CYAN, head: `slope +${dL(5)}`, sub: "downhill: left" },
          ].map((d) => (
            <g key={d.w}>
              <text x={px(d.w)} y={312} fontWeight={700} fill={d.color}>
                {d.head}
              </text>
              <text x={px(d.w)} y={331}>
                {d.sub}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </DiagramFrame>
  );
}
