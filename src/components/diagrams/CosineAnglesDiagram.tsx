import { DiagramFrame } from "../content/Layout";

// The vector a = (1, 2) against four others: cosine similarity follows the angle, distance does not.
const A: [number, number] = [1, 2];
const others: { name: string; v: [number, number]; color: string }[] = [
  { name: "b", v: [2, 1], color: "#22d3ee" },
  { name: "c", v: [2, 4], color: "#fbbf24" },
  { name: "d", v: [-2, 1], color: "#f472b6" },
  { name: "e", v: [-1, -2], color: "#34d399" },
];
const VIOLET = "#7c5cff";

const dot = (p: number[], q: number[]) => p[0] * q[0] + p[1] * q[1];
const len = (p: number[]) => Math.hypot(p[0], p[1]);
const rows = others.map((o) => {
  const cos = dot(A, o.v) / (len(A) * len(o.v));
  const angle = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const dist = Math.hypot(A[0] - o.v[0], A[1] - o.v[1]);
  return { ...o, cos, angle, dist };
});

const U = 44;
const OX = 20 + 2.5 * U;
const OY = 20 + 4.5 * U;
const px = (x: number) => +(OX + x * U).toFixed(2);
const py = (y: number) => +(OY - y * U).toFixed(2);
const sign = (v: number) => (v < -0.0005 ? `−${(-v).toFixed(2)}` : v.toFixed(2));

function Arrow({ v, color, width = 3 }: { v: [number, number]; color: string; width?: number }) {
  const x2 = px(v[0]);
  const y2 = py(v[1]);
  const a = Math.atan2(y2 - OY, x2 - OX);
  const p = (d: number, s: number) => `${(x2 - d * Math.cos(a) - s * Math.sin(a)).toFixed(2)} ${(y2 - d * Math.sin(a) + s * Math.cos(a)).toFixed(2)}`;
  return (
    <g>
      <line x1={OX} y1={OY} x2={x2} y2={y2} stroke={color} strokeWidth={width} />
      <path d={`M${x2} ${y2} L${p(12, 6)} L${p(12, -6)} Z`} fill={color} />
    </g>
  );
}

// Arc between a and b, radius 36.
const r = 36;
const angA = Math.atan2(A[1], A[0]);
const angB = Math.atan2(1, 2);
const arc = `M${(OX + r * Math.cos(angB)).toFixed(2)} ${(OY - r * Math.sin(angB)).toFixed(2)} A${r} ${r} 0 0 0 ${(OX + r * Math.cos(angA)).toFixed(2)} ${(OY - r * Math.sin(angA)).toFixed(2)}`;

const ARIA =
  "The vector a = (1, 2) drawn from the origin with four other vectors. b = (2, 1) is 36.87 degrees away: cosine 0.80, distance 1.41. c = (2, 4) points the same way as a but is twice as long: cosine 1.00, distance 2.24. d = (−2, 1) is at a right angle: cosine 0.00. e = (−1, −2) points the opposite way: cosine −1.00. c is farther from a than b, yet has the higher cosine similarity.";

export function CosineAnglesDiagram() {
  const tX = 380;
  return (
    <DiagramFrame caption="Cosine similarity reads only the angle between two vectors. c is twice as long as a and farther away than b, but it points the same way, so its cosine is 1.">
      <svg viewBox="0 0 800 360" className="h-auto w-full" role="img" aria-label={ARIA}>
        {Array.from({ length: 7 }, (_, i) => i - 2).map((g) => (
          <g key={g} stroke="currentColor" strokeOpacity={g === 0 ? 0.45 : 0.1}>
            <line x1={px(g)} x2={px(g)} y1={py(-2.4)} y2={py(4.4)} />
            <line x1={px(-2.4)} x2={px(4.4)} y1={py(g)} y2={py(g)} />
          </g>
        ))}
        {[-2, 2, 4].map((g) => (
          <g key={g} fontSize={12} fill="currentColor" opacity={0.55}>
            <text x={px(g)} y={py(0) + 16} textAnchor="middle">
              {g < 0 ? `−${-g}` : g}
            </text>
            <text x={px(0) - 8} y={py(g) + 4} textAnchor="end">
              {g < 0 ? `−${-g}` : g}
            </text>
          </g>
        ))}
        <path d={arc} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
        <text x={OX + 50} y={OY - 52} fontSize={12} fill="currentColor" opacity={0.75}>
          36.87°
        </text>
        {rows.map((o) => (
          <Arrow key={o.name} v={o.v} color={o.color} width={o.name === "c" ? 6 : 3} />
        ))}
        <Arrow v={A} color={VIOLET} width={3.5} />
        <g fontSize={15} fontWeight={700}>
          <text x={px(1) - 22} y={py(2) + 4} fill={VIOLET}>a</text>
          <text x={px(2) + 8} y={py(1) + 5} fill="#22d3ee">b</text>
          <text x={px(2) + 10} y={py(4) + 6} fill="#fbbf24">c</text>
          <text x={px(-2) - 16} y={py(1) + 5} fill="#f472b6">d</text>
          <text x={px(-1) - 16} y={py(-2) + 5} fill="#34d399">e</text>
        </g>

        <g fill="currentColor">
          <text x={tX} y={40} fontSize={15} fontWeight={600}>
            Compared with a = (1, 2)
          </text>
          <g fontSize={13} opacity={0.65} fontWeight={600}>
            <text x={tX} y={72}>vector</text>
            <text x={tX + 130} y={72}>a · v</text>
            <text x={tX + 200} y={72}>cosine</text>
            <text x={tX + 275} y={72}>angle</text>
            <text x={tX + 345} y={72}>distance</text>
          </g>
          {rows.map((o, i) => (
            <g key={o.name} fontSize={14}>
              <rect x={tX - 8} y={86 + i * 40} width={420} height={32} rx={6} fill={o.color} fillOpacity={0.1} />
              <text x={tX} y={107 + i * 40} fontWeight={700} fill={o.color}>
                {o.name}
              </text>
              <text x={tX + 20} y={107 + i * 40}>{`(${o.v.map((x) => (x < 0 ? `−${-x}` : x)).join(", ")})`}</text>
              <text x={tX + 130} y={107 + i * 40}>{dot(A, o.v) < 0 ? `−${-dot(A, o.v)}` : dot(A, o.v)}</text>
              <text x={tX + 200} y={107 + i * 40} fontWeight={600}>
                {sign(o.cos)}
              </text>
              <text x={tX + 275} y={107 + i * 40}>{`${+o.angle.toFixed(2)}°`}</text>
              <text x={tX + 345} y={107 + i * 40}>{o.dist.toFixed(2)}</text>
            </g>
          ))}
          <text x={tX} y={268} fontSize={13} opacity={0.8}>
            <tspan x={tX}>Both lengths of a and b are √5 ≈ 2.24,</tspan>
            <tspan x={tX} dy={20}>so cos = 4 / (√5 · √5) = 4 / 5 = 0.80.</tspan>
            <tspan x={tX} dy={20}>c = 2 · a: same direction, cosine 1.00,</tspan>
            <tspan x={tX} dy={20}>even though b is closer to a.</tspan>
          </text>
        </g>
      </svg>
    </DiagramFrame>
  );
}
