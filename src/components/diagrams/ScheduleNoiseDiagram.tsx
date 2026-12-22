import { DiagramFrame } from "../content/Layout";

// Lesson 11: gradient descent on L(w) = (w − 3)² from w = 0 when every gradient carries random noise of standard
// deviation 2 (an example value). The curves are the average squared distance to the minimum, E[(w − 3)²], computed
// exactly from E ← (1 − 2η)² E + η² σ².
const SIGMA2 = 4;
const N = 150;
const run = (lr: (t: number) => number) => {
  const out = [9];
  for (let t = 0; t < N; t++) {
    const eta = lr(t);
    out.push((1 - 2 * eta) ** 2 * out[t] + eta * eta * SIGMA2);
  }
  return out;
};

const AMBER = "#fbbf24";
const CYAN = "#22d3ee";
const VIOLET = "#7c5cff";

const curves = [
  { name: "η = 0.1 all the time", color: AMBER, d: run(() => 0.1), dash: undefined },
  { name: "η = 0.01 all the time", color: CYAN, d: run(() => 0.01), dash: "6 5" },
  { name: "η = 0.1, then 0.01 from step 50", color: VIOLET, d: run((t) => (t < 50 ? 0.1 : 0.01)), dash: undefined },
];

const PL = 64;
const PT = 20;
const PW = 470;
const PH = 230;
const LO = Math.log10(0.005);
const HI = Math.log10(12);
const x = (t: number) => Math.round((PL + (t / N) * PW) * 100) / 100;
const y = (v: number) => Math.round((PT + PH - ((Math.log10(v) - LO) / (HI - LO)) * PH) * 100) / 100;
const path = (d: number[]) => d.map((v, t) => `${t === 0 ? "M" : "L"}${x(t)},${y(v)}`).join(" ");
const fmt = (v: number) => (v < 0.1 ? v.toFixed(3) : v.toFixed(2));

/** Constant large, constant small and decayed learning rates on a bowl with noisy gradients. */
export function ScheduleNoiseDiagram() {
  const [big, small, decay] = curves;
  return (
    <DiagramFrame caption="Average squared distance to the minimum (log scale) when every gradient is noisy, as with mini-batches. A large constant rate falls fast and then stalls at a floor of 0.11, where the noise kicks the weight around. A small rate gets lower but slowly. Dropping the rate at step 50 keeps the fast start and then sinks below the floor.">
      <svg
        viewBox="0 0 760 300"
        className="mx-auto h-auto w-full min-w-[520px] max-w-4xl"
        role="img"
        aria-label={`Plot of the average squared distance to the minimum over 150 steps, log scale. With learning rate 0.1 it falls from 9 to about ${fmt(big.d[30])} by step 30 and stays there. With 0.01 it falls slowly, to ${fmt(small.d[50])} at step 50 and ${fmt(small.d[150])} at step 150. With 0.1 dropped to 0.01 at step 50 it follows the fast curve, then falls further, to ${fmt(decay.d[100])} at step 100 and ${fmt(decay.d[150])} at step 150.`}
      >
        <g fill="currentColor">
          {[0.01, 0.1, 1, 10].map((v) => (
            <g key={v}>
              <line x1={PL} x2={PL + PW} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.1} />
              <text x={PL - 8} y={y(v)} textAnchor="end" dominantBaseline="central" fontSize={13} opacity={0.7}>
                {v}
              </text>
            </g>
          ))}
          {[0, 50, 100, 150].map((t) => (
            <text key={t} x={x(t)} y={PT + PH + 20} textAnchor="middle" fontSize={13} opacity={0.7}>
              {t}
            </text>
          ))}
          <text x={PL + PW} y={PT + PH + 40} textAnchor="end" fontSize={13} opacity={0.8}>
            step
          </text>
          <text x={PL + 8} y={PT + 14} fontSize={13} opacity={0.8}>
            E[(w − 3)²]
          </text>
        </g>
        <line x1={PL} x2={PL + PW} y1={PT + PH} y2={PT + PH} stroke="currentColor" strokeOpacity={0.45} />
        <line x1={PL} x2={PL} y1={PT} y2={PT + PH} stroke="currentColor" strokeOpacity={0.45} />
        <line x1={x(50)} x2={x(50)} y1={PT} y2={PT + PH} stroke={VIOLET} strokeOpacity={0.5} strokeDasharray="4 4" />
        <text x={x(50) + 6} y={PT + PH - 8} fontSize={12} fill="currentColor" opacity={0.75}>
          drop η
        </text>

        {[decay, big, small].map((c) => (
          <path key={c.name} d={path(c.d)} fill="none" stroke={c.color} strokeWidth={c === decay ? 5 : 2.5} strokeDasharray={c.dash} />
        ))}
        <text x={x(150) + 6} y={y(big.d[150])} dominantBaseline="central" fontSize={13} fill="currentColor">
          {fmt(big.d[150])}
        </text>
        <text x={x(150) + 6} y={y(small.d[150]) - 8} dominantBaseline="central" fontSize={13} fill="currentColor">
          {fmt(small.d[150])}
        </text>
        <text x={x(150) + 6} y={y(decay.d[150]) + 8} dominantBaseline="central" fontSize={13} fill="currentColor">
          {fmt(decay.d[150])}
        </text>

        {curves.map((c, i) => (
          <g key={`k${c.name}`}>
            <line x1={596} x2={622} y1={52 + i * 54} y2={52 + i * 54} stroke={c.color} strokeWidth={3} strokeDasharray={c.dash} />
            {c.name.split(", ").map((part, j) => (
              <text key={part} x={596} y={72 + i * 54 + j * 16} fontSize={12} fill="currentColor" opacity={0.85}>
                {part}
              </text>
            ))}
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
}
