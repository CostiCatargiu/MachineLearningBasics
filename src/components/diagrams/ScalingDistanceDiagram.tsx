import { DiagramFrame } from "../content/Layout";

// Means and standard deviations of the 5 houses of the lesson (area in m², rooms).
const AREA = [50, 80, 120, 65, 95];
const ROOMS = [2, 3, 5, 2, 4];
const stats = (a: number[]) => {
  const mean = a.reduce((s, v) => s + v, 0) / a.length;
  return { mean, std: Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length) };
};
const SA = stats(AREA);
const SR = stats(ROOMS);

// A new house and two made-up candidates for its nearest neighbour.
const NEW = { x: 70, r: 3 };
const PTS = [
  { name: "A", x: 72, r: 5, color: "#f472b6" },
  { name: "B", x: 80, r: 3, color: "#22d3ee" },
];
const AMBER = "#fbbf24";

const z = (p: { x: number; r: number }) => ({ x: (p.x - SA.mean) / SA.std, r: (p.r - SR.mean) / SR.std });
const dist = (a: { x: number; r: number }, b: { x: number; r: number }) => Math.hypot(a.x - b.x, a.r - b.r);
const RAW = PTS.map((p) => dist(p, NEW));
const STD = PTS.map((p) => dist(z(p), z(NEW)));
const nearest = (d: number[]) => (d[0] < d[1] ? 0 : 1);
const f2 = (v: number) => v.toFixed(2);
const r2 = (v: number) => Math.round(v * 100) / 100;

// Both plots use the same number of pixels per unit on both axes.
const RAW_U = 15;
const rawX = (x: number) => r2(30 + (x - 66) * RAW_U);
const rawY = (r: number) => r2(190 - (r - 1) * RAW_U);
const STD_U = 92;
const stdX = (v: number) => r2(48 + (v + 0.7) * STD_U);
const stdY = (v: number) => r2(226 - (v + 0.4) * STD_U);

function Marks({ px, py, pts, now }: { px: (v: number) => number; py: (v: number) => number; pts: { x: number; r: number }[]; now: { x: number; r: number } }) {
  return (
    <g>
      {PTS.map((p, i) => (
        <line key={p.name} x1={px(now.x)} y1={py(now.r)} x2={px(pts[i].x)} y2={py(pts[i].r)} stroke={p.color} strokeWidth={2} strokeDasharray="5 4" />
      ))}
      {PTS.map((p, i) => (
        <g key={p.name}>
          <circle cx={px(pts[i].x)} cy={py(pts[i].r)} r={7} fill={p.color} fillOpacity={0.35} stroke={p.color} strokeWidth={2} />
          <text x={px(pts[i].x) + 11} y={py(pts[i].r) + 5} fill="currentColor" fontSize={15} fontWeight={700}>
            {p.name}
          </text>
        </g>
      ))}
      <circle cx={px(now.x)} cy={py(now.r)} r={7} fill={AMBER} fillOpacity={0.5} stroke={AMBER} strokeWidth={2} />
    </g>
  );
}

/** Why distance-based models need scaling: the nearest house to a new one changes when area and rooms are standardized. */
export function ScalingDistanceDiagram() {
  const zN = z(NEW);
  const zP = PTS.map(z);
  const nRaw = nearest(RAW);
  const nStd = nearest(STD);
  return (
    <DiagramFrame
      caption={`The new house (amber) has 70 m² and 3 rooms. In raw units 1 m² counts as much as 1 room, so house A with 5 rooms looks nearest. After standardizing with the 5 houses' means and standard deviations, house B with the same 3 rooms is nearest.`}
    >
      <div
        role="img"
        aria-label={`Two plots of the same three houses, each with the same scale on both axes. Raw units: the new house at 70 square metres and 3 rooms, house A at 72 and 5, house B at 80 and 3. Distance to A is ${f2(RAW[0])}, to B ${f2(RAW[1])}, so A is nearest. Standardized: distance to A is ${f2(STD[0])}, to B ${f2(STD[1])}, so B is nearest.`}
        className="grid items-start gap-4 sm:grid-cols-2"
      >
        <svg viewBox="0 0 320 262" className="mx-auto h-auto w-full max-w-[22rem]" aria-hidden>
          <text x={10} y={22} fill="currentColor" fontSize={17} fontWeight={700}>
            Raw units
          </text>
          <text x={10} y={48} fill="currentColor" fontSize={15}>
            {`to A: √(2² + 2²) ≈ ${f2(RAW[0])}`}
          </text>
          <text x={10} y={70} fill="currentColor" fontSize={15}>
            {`to B: √(10² + 0²) = ${f2(RAW[1])}`}
          </text>
          <rect x={rawX(66)} y={rawY(7)} width={rawX(84) - rawX(66)} height={rawY(1) - rawY(7)} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
          <Marks px={rawX} py={rawY} pts={PTS} now={NEW} />
          <g fill="currentColor" fontSize={14} opacity={0.75} textAnchor="middle">
            {[70, 75, 80].map((v) => (
              <text key={v} x={rawX(v)} y={rawY(1) + 18}>
                {v}
              </text>
            ))}
            {[2, 4, 6].map((v) => (
              <text key={v} x={rawX(66) - 4} y={rawY(v) + 5} textAnchor="end">
                {v}
              </text>
            ))}
            <text x={rawX(75)} y={rawY(1) + 36}>
              area (m²); rooms upwards
            </text>
          </g>
          <text x={10} y={254} fill={PTS[nRaw].color} fontSize={15} fontWeight={700}>
            {`nearest: ${PTS[nRaw].name}, with ${PTS[nRaw].r} rooms`}
          </text>
        </svg>

        <svg viewBox="0 0 320 262" className="mx-auto h-auto w-full max-w-[22rem]" aria-hidden>
          <rect x={stdX(-0.7)} y={stdY(1.8)} width={stdX(0.1) - stdX(-0.7)} height={stdY(-0.4) - stdY(1.8)} fill="currentColor" fillOpacity={0.04} stroke="currentColor" strokeOpacity={0.3} />
          <Marks px={stdX} py={stdY} pts={zP} now={zN} />
          <g fill="currentColor" fontSize={14} opacity={0.75} textAnchor="middle">
            {[-0.5, 0].map((v) => (
              <text key={v} x={stdX(v)} y={stdY(-0.4) + 18}>
                {String(v).replace("-", "\u2212")}
              </text>
            ))}
            {[0, 1].map((v) => (
              <text key={v} x={stdX(-0.7) - 4} y={stdY(v) + 5} textAnchor="end">
                {v}
              </text>
            ))}
            <text x={stdX(-0.3)} y={stdY(-0.4) + 34}>
              z area; z rooms upwards
            </text>
          </g>
          <text x={150} y={40} fill="currentColor" fontSize={17} fontWeight={700}>
            Standardized
          </text>
          <text x={150} y={66} fill="currentColor" fontSize={15}>
            {`to A ≈ ${f2(STD[0])}`}
          </text>
          <text x={150} y={88} fill="currentColor" fontSize={15}>
            {`to B ≈ ${f2(STD[1])}`}
          </text>
          <text x={150} y={114} fill="currentColor" fontSize={14} opacity={0.75}>
            1 standard deviation
          </text>
          <text x={150} y={132} fill="currentColor" fontSize={14} opacity={0.75}>
            is 1 unit on both axes
          </text>
          <text x={150} y={168} fill={PTS[nStd].color} fontSize={15} fontWeight={700}>
            {`nearest: ${PTS[nStd].name},`}
          </text>
          <text x={150} y={188} fill={PTS[nStd].color} fontSize={15} fontWeight={700}>
            {`with ${PTS[nStd].r} rooms`}
          </text>
        </svg>
      </div>
    </DiagramFrame>
  );
}
