import { DiagramFrame } from "../content/Layout";

// Lesson 8: bump(t) = ReLU(t - 18) - 2 ReLU(t - 21) + ReLU(t - 24); "comfortable" when 2 * bump - 1 > 0, that is bump > 0.5.
const relu = (z: number) => Math.max(0, z);
const bump = (t: number) => relu(t - 18) - 2 * relu(t - 21) + relu(t - 24);
const LO = 18.5;
const HI = 23.5;

const VIOLET = "#7c5cff";
const CYAN = "#22d3ee";
const PINK = "#f472b6";
const GREEN = "#34d399";

const T_MIN = 14;
const T_MAX = 28;
const P = { left: 52, w: 380 };
const px = (t: number) => Math.round(P.left + ((t - T_MIN) / (T_MAX - T_MIN)) * P.w);

// Top panel: the three pieces, y from -14 to 10.
const A = { top: 30, h: 170, lo: -14, hi: 10 };
const ay = (v: number) => Math.round(A.top + A.h - ((v - A.lo) / (A.hi - A.lo)) * A.h);
// Bottom panel: the bump, y from 0 to 3.5.
const B = { top: 262, h: 120, lo: 0, hi: 3.5 };
const by = (v: number) => Math.round(B.top + B.h - ((v - B.lo) / (B.hi - B.lo)) * B.h);

const KNOTS = [T_MIN, 18, 21, 24, T_MAX];
const pathOf = (f: (t: number) => number, y: (v: number) => number) => KNOTS.map((t, i) => `${i ? "L" : "M"}${px(t)},${y(f(t))}`).join(" ");

const pieces = [
  { f: (t: number) => relu(t - 18), color: VIOLET, label: "h₁ = ReLU(t − 18)", at: 27, dy: -8 },
  { f: (t: number) => -2 * relu(t - 21), color: PINK, label: "−2 h₂ = −2 ReLU(t − 21)", at: 27, dy: 18 },
  { f: (t: number) => relu(t - 24), color: CYAN, label: "h₃ = ReLU(t − 24)", at: 27, dy: 20 },
];

/** Three ReLU pieces add up to a bump; a threshold on the bump gives the band of comfortable temperatures. */
export function ReluBumpDiagram() {
  return (
    <DiagramFrame caption={`Top: the three hidden neurons, each a ReLU with its kink at 18, 21 or 24 °C. Bottom: their weighted sum, the bump. The output says "comfortable" where the bump is above 0.5, from ${LO} to ${HI} °C.`}>
      <svg
        viewBox="0 0 470 430"
        className="mx-auto h-auto w-full max-w-lg"
        role="img"
        aria-label={`Two plots over the temperature from 14 to 28 degrees. The top plot shows three bent lines: ReLU(t − 18) rising from 18, minus two times ReLU(t − 21) falling from 21, and ReLU(t − 24) rising from 24. The bottom plot shows their sum: zero until 18, rising to 3 at 21, falling back to 0 at 24, then flat. A dashed line at 0.5 marks the threshold; the band from ${LO} to ${HI} is shaded as comfortable.`}
      >
        <text x={P.left} y={18} fontSize={15} fontWeight={600} fill="currentColor">
          Three hidden neurons
        </text>
        <line x1={P.left} x2={P.left + P.w} y1={ay(0)} y2={ay(0)} stroke="currentColor" strokeOpacity={0.4} />
        {[18, 21, 24].map((t) => (
          <line key={t} x1={px(t)} x2={px(t)} y1={A.top} y2={A.top + A.h} stroke="currentColor" strokeOpacity={0.12} />
        ))}
        {pieces.map((p) => (
          <g key={p.label}>
            <path d={pathOf(p.f, ay)} fill="none" stroke={p.color} strokeWidth={3} />
            <text x={px(p.at)} y={ay(p.f(p.at)) + p.dy} textAnchor="end" fontSize={13} fill={p.color} fontWeight={600}>
              {p.label}
            </text>
          </g>
        ))}
        {[-12, 0, 8].map((v) => (
          <text key={v} x={P.left - 8} y={ay(v) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.6}>
            {String(v).replace("-", "\u2212")}
          </text>
        ))}

        <text x={P.left} y={B.top - 16} fontSize={15} fontWeight={600} fill="currentColor">
          Their sum: the bump
        </text>
        <rect x={px(LO)} y={B.top} width={px(HI) - px(LO)} height={B.h} fill={GREEN} fillOpacity={0.15} />
        <text x={(px(LO) + px(HI)) / 2} y={B.top + 14} textAnchor="middle" fontSize={13} fill={GREEN} fontWeight={700}>
          comfortable
        </text>
        <line x1={P.left} x2={P.left + P.w} y1={by(0)} y2={by(0)} stroke="currentColor" strokeOpacity={0.4} />
        <line x1={P.left} x2={P.left + P.w} y1={by(0.5)} y2={by(0.5)} stroke="currentColor" strokeOpacity={0.6} strokeDasharray="5 4" />
        <text x={P.left + P.w} y={by(0.5) - 6} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.8}>
          threshold 0.5
        </text>
        <path d={pathOf(bump, by)} fill="none" stroke="currentColor" strokeWidth={3} />
        {[0, 3].map((v) => (
          <text key={v} x={P.left - 8} y={by(v) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.6}>
            {v}
          </text>
        ))}

        {[14, 18, 21, 24, 28].map((t) => (
          <text key={t} x={px(t)} y={B.top + B.h + 20} textAnchor="middle" fontSize={13} fill="currentColor" opacity={0.7}>
            {t}
          </text>
        ))}
        <text x={P.left + P.w} y={B.top + B.h + 40} textAnchor="end" fontSize={13} fill="currentColor" opacity={0.8}>
          temperature t (°C)
        </text>
      </svg>
    </DiagramFrame>
  );
}
